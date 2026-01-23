import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import Stripe from "https://esm.sh/stripe@14?target=denonext";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, stripe-signature",
};

// Initialize Stripe with SubtleCrypto provider for Deno
const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: "2024-11-20.acacia",
  httpClient: Stripe.createFetchHttpClient(),
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Get Stripe signature header
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      console.warn("Missing Stripe signature header");
      return new Response(
        JSON.stringify({ error: "Missing signature" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Get webhook signing secret
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SIGNING_SECRET");
    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SIGNING_SECRET environment variable not set");
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // IMPORTANT: Use req.text() NOT req.json() - signature is computed over raw bytes
    const body = await req.text();

    // Verify webhook signature
    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        body,
        signature,
        webhookSecret,
        undefined,
        cryptoProvider
      );
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      console.error("Webhook signature verification failed:", errorMessage);
      return new Response(
        JSON.stringify({ error: "Invalid signature" }),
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

    // Handle checkout.session.completed event
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id || session.client_reference_id;

      if (!userId) {
        // Log warning but return 200 - don't want Stripe to retry
        console.warn("No user_id in session metadata for session:", session.id);
        return new Response(
          JSON.stringify({ received: true, warning: "No user_id found" }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Check if already processed (idempotency)
      const { data: existing } = await supabase
        .from("purchases")
        .select("id")
        .eq("stripe_session_id", session.id)
        .single();

      if (existing) {
        console.log("Already processed session:", session.id);
        return new Response(
          JSON.stringify({ received: true, already_processed: true }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Determine product type and grant appropriate entitlement
      const productType = session.metadata?.product_type;

      if (productType === "scholar_review") {
        // Grant scholar review credit entitlement
        const { error: entitlementError } = await supabase
          .from("user_entitlements")
          .insert({
            user_auth_id: userId,
            entitlement_id: "scholar_review_credit",
            product_id: session.metadata?.price_id || null,
            is_active: true,
            store: "STRIPE",
            environment: "PRODUCTION",
            last_event_type: "CHECKOUT_COMPLETED",
          });

        if (entitlementError) {
          console.error("Failed to grant scholar review credit:", entitlementError);
        }

        // If dream_id provided in metadata, auto-consume credit and request review
        const dreamId = session.metadata?.dream_id;
        if (dreamId) {
          const { error: consumeError } = await supabase.rpc(
            "consume_scholar_review_credit",
            {
              p_user_auth_id: userId,
              p_dream_id: dreamId,
            }
          );

          if (consumeError) {
            console.error("Failed to auto-consume scholar review credit:", consumeError);
          } else {
            console.log(`Auto-consumed scholar review credit for dream ${dreamId}`);
          }
        }
      } else {
        // Default: Grant interpretation credit entitlement
        const { error: entitlementError } = await supabase
          .from("user_entitlements")
          .insert({
            user_auth_id: userId,
            entitlement_id: "interpretation_credit",
            product_id: session.metadata?.price_id || null,
            is_active: true,
            store: "STRIPE",
            environment: "PRODUCTION",
            last_event_type: "CHECKOUT_COMPLETED",
          });

        if (entitlementError) {
          // Log error but continue to record purchase
          console.error("Failed to grant entitlement:", entitlementError);
        }
      }

      // Record purchase for receipt history
      const { error: purchaseError } = await supabase.from("purchases").insert({
        user_auth_id: userId,
        stripe_session_id: session.id,
        amount: session.amount_total || 0,
        currency: session.currency || "usd",
        product_type: session.metadata?.product_type || "interpretation_credit",
        status: "completed",
        store: "STRIPE",
        receipt_url: null, // Stripe Checkout doesn't provide receipt URL directly
      });

      if (purchaseError) {
        console.error("Failed to record purchase:", purchaseError);
        // Don't fail the webhook - Stripe shouldn't retry for our DB issues
      }

      console.log(
        `Processed checkout.session.completed for user ${userId}, session ${session.id}`
      );

      return new Response(
        JSON.stringify({
          received: true,
          event_type: event.type,
          user_id: userId,
          session_id: session.id,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Handle charge.refunded event
    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId = charge.payment_intent as string | null;

      if (paymentIntentId) {
        // Update purchase status to refunded
        const { error: updateError } = await supabase
          .from("purchases")
          .update({ status: "refunded" })
          .eq("stripe_payment_intent_id", paymentIntentId);

        if (updateError) {
          console.error("Failed to update purchase for refund:", updateError);
        }

        // Note: We don't automatically deactivate credits on refund
        // This should be handled manually or via a separate process
        console.log(`Processed charge.refunded for payment intent ${paymentIntentId}`);
      }

      return new Response(
        JSON.stringify({
          received: true,
          event_type: event.type,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // For other events, acknowledge receipt
    console.log(`Received unhandled event type: ${event.type}`);
    return new Response(
      JSON.stringify({
        received: true,
        event_type: event.type,
        handled: false,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    console.error("Stripe webhook error:", error);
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
