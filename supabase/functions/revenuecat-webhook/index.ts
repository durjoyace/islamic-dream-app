import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// RevenueCat webhook event types
// Granting events - activate entitlements
const GRANTING_EVENTS = [
  "INITIAL_PURCHASE",
  "RENEWAL",
  "UNCANCELLATION",
  "SUBSCRIPTION_EXTENDED",
];

// Revoking events - deactivate entitlements
const REVOKING_EVENTS = ["EXPIRATION"];

// Note: CANCELLATION does NOT revoke - it just means auto-renew is off
// The user keeps access until the period ends

// RevenueCat webhook payload types
interface RevenueCatEvent {
  type: string;
  app_user_id: string;
  product_id?: string;
  entitlement_ids?: string[];
  purchased_at_ms?: number;
  expiration_at_ms?: number;
  environment?: string;
  store?: string;
  original_app_user_id?: string;
}

interface RevenueCatWebhookPayload {
  api_version: string;
  event: RevenueCatEvent;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Authorization check
    const authHeader = req.headers.get("Authorization");
    const expectedAuth = Deno.env.get("REVENUECAT_WEBHOOK_AUTH");

    if (!expectedAuth) {
      console.error("REVENUECAT_WEBHOOK_AUTH environment variable not set");
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!authHeader || authHeader !== expectedAuth) {
      console.warn("Unauthorized webhook request");
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Parse webhook payload
    const payload = (await req.json()) as RevenueCatWebhookPayload;
    const event = payload.event;

    if (!event || !event.type) {
      return new Response(
        JSON.stringify({ error: "Invalid payload: missing event or event.type" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Log ALL events to subscription_events table (audit trail)
    const { error: logError } = await supabase.from("subscription_events").insert({
      user_auth_id: event.app_user_id,
      event_type: event.type,
      product_id: event.product_id || null,
      entitlement_ids: event.entitlement_ids || [],
      store: event.store || null,
      environment: event.environment || "PRODUCTION",
      event_timestamp: event.purchased_at_ms
        ? new Date(event.purchased_at_ms).toISOString()
        : new Date().toISOString(),
      raw_payload: payload,
    });

    if (logError) {
      // Log error but continue - don't fail the webhook for audit log issues
      console.error("Failed to log subscription event:", logError);
    }

    // Process entitlement changes
    const entitlementIds = event.entitlement_ids || [];

    if (entitlementIds.length === 0) {
      // No entitlements to process, but event was logged
      return new Response(
        JSON.stringify({
          success: true,
          message: "Event logged, no entitlements to process",
          event_type: event.type,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Determine if this is a granting or revoking event
    const isGranting = GRANTING_EVENTS.includes(event.type);
    const isRevoking = REVOKING_EVENTS.includes(event.type);

    if (isGranting || isRevoking) {
      // Process each entitlement
      for (const entitlementId of entitlementIds) {
        const entitlementData = {
          user_auth_id: event.app_user_id,
          entitlement_id: entitlementId,
          product_id: event.product_id || null,
          is_active: isGranting, // true for granting, false for revoking
          expires_at: event.expiration_at_ms
            ? new Date(event.expiration_at_ms).toISOString()
            : null,
          store: event.store || null,
          environment: event.environment || "PRODUCTION",
          last_event_type: event.type,
          updated_at: new Date().toISOString(),
        };

        // Upsert entitlement (idempotent)
        const { error: upsertError } = await supabase
          .from("user_entitlements")
          .upsert(entitlementData, {
            onConflict: "user_auth_id,entitlement_id",
          });

        if (upsertError) {
          // If user doesn't exist, log and continue
          // This can happen for anonymous/non-authenticated purchases
          console.error(
            `Failed to upsert entitlement for user ${event.app_user_id}:`,
            upsertError
          );
        }
      }

      console.log(
        `Processed ${event.type} for user ${event.app_user_id}: ${entitlementIds.join(", ")}`
      );
    } else {
      // Non-granting/revoking event (e.g., CANCELLATION, BILLING_ISSUE)
      // Event was logged above, no entitlement changes needed
      console.log(`Logged ${event.type} for user ${event.app_user_id} (no entitlement change)`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        event_type: event.type,
        entitlements_processed: entitlementIds.length,
        action: isGranting ? "granted" : isRevoking ? "revoked" : "logged_only",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    console.error("RevenueCat webhook error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
