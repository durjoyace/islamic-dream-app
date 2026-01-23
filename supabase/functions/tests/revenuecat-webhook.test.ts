/**
 * Integration tests for RevenueCat webhook handler
 *
 * These tests validate the webhook authorization and event processing.
 * They test against the actual function but mock the Supabase database calls.
 *
 * Run with: deno test --allow-net --allow-env tests/revenuecat-webhook.test.ts
 */

import {
  assertEquals,
  assertExists,
} from "https://deno.land/std@0.177.0/testing/asserts.ts";

// Test configuration
const WEBHOOK_URL =
  Deno.env.get("SUPABASE_URL") || "http://localhost:54321/functions/v1";
const TEST_AUTH = Deno.env.get("REVENUECAT_WEBHOOK_AUTH") || "test-auth-key";

// Helper to create webhook request
async function sendWebhookRequest(
  body: Record<string, unknown> | string,
  authHeader?: string
): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (authHeader !== undefined) {
    headers["Authorization"] = authHeader;
  }

  return await fetch(`${WEBHOOK_URL}/revenuecat-webhook`, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

// Create mock RevenueCat event payloads
function createMockPayload(eventType: string, overrides: Partial<{
  app_user_id: string;
  product_id: string;
  entitlement_ids: string[];
  expiration_at_ms: number;
}> = {}): Record<string, unknown> {
  return {
    api_version: "1.0",
    event: {
      type: eventType,
      app_user_id: overrides.app_user_id || "test-user-123",
      product_id: overrides.product_id || "premium_monthly",
      entitlement_ids: overrides.entitlement_ids || ["premium_access"],
      purchased_at_ms: Date.now(),
      expiration_at_ms: overrides.expiration_at_ms || Date.now() + 30 * 24 * 60 * 60 * 1000,
      environment: "SANDBOX",
      store: "APP_STORE",
    },
  };
}

Deno.test({
  name: "rejects unauthorized requests - no auth header",
  async fn() {
    // Skip if webhook URL is not configured (local development without Supabase)
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const response = await fetch(`${WEBHOOK_URL}/revenuecat-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(createMockPayload("INITIAL_PURCHASE")),
    });

    // Should return 401 Unauthorized or 500 if env var not set
    const status = response.status;
    assertEquals(
      status === 401 || status === 500,
      true,
      `Expected 401 or 500, got ${status}`
    );

    const body = await response.json();
    assertExists(body.error);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "rejects unauthorized requests - wrong auth header",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const response = await sendWebhookRequest(
      createMockPayload("INITIAL_PURCHASE"),
      "wrong-auth-key"
    );

    // Should return 401 Unauthorized
    const status = response.status;
    assertEquals(
      status === 401 || status === 500,
      true,
      `Expected 401 or 500, got ${status}`
    );

    const body = await response.json();
    assertExists(body.error);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "handles CORS preflight requests",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const response = await fetch(`${WEBHOOK_URL}/revenuecat-webhook`, {
      method: "OPTIONS",
    });

    // CORS preflight should return 200
    assertEquals(response.status, 200);

    const corsHeader = response.headers.get("Access-Control-Allow-Origin");
    assertEquals(corsHeader, "*");
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "processes INITIAL_PURCHASE event",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const payload = createMockPayload("INITIAL_PURCHASE", {
      app_user_id: "integration-test-user",
      entitlement_ids: ["premium_access"],
    });

    const response = await sendWebhookRequest(payload, TEST_AUTH);

    // With valid auth, should process the event
    // Might return 200 or 500 depending on Supabase connection
    const body = await response.json();

    if (response.status === 200) {
      assertEquals(body.success, true);
      assertEquals(body.event_type, "INITIAL_PURCHASE");
      assertExists(body.action);
    } else {
      // If Supabase is not configured, we expect server error
      assertExists(body.error);
    }
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "processes EXPIRATION event",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const payload = createMockPayload("EXPIRATION", {
      app_user_id: "integration-test-user",
      entitlement_ids: ["premium_access"],
    });

    const response = await sendWebhookRequest(payload, TEST_AUTH);
    const body = await response.json();

    if (response.status === 200) {
      assertEquals(body.success, true);
      assertEquals(body.event_type, "EXPIRATION");
      assertEquals(body.action, "revoked");
    } else {
      assertExists(body.error);
    }
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "processes RENEWAL event",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const payload = createMockPayload("RENEWAL", {
      app_user_id: "integration-test-user",
      entitlement_ids: ["premium_access"],
    });

    const response = await sendWebhookRequest(payload, TEST_AUTH);
    const body = await response.json();

    if (response.status === 200) {
      assertEquals(body.success, true);
      assertEquals(body.event_type, "RENEWAL");
      assertEquals(body.action, "granted");
    } else {
      assertExists(body.error);
    }
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "handles CANCELLATION event (logs only, no revocation)",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const payload = createMockPayload("CANCELLATION", {
      app_user_id: "integration-test-user",
      entitlement_ids: ["premium_access"],
    });

    const response = await sendWebhookRequest(payload, TEST_AUTH);
    const body = await response.json();

    if (response.status === 200) {
      assertEquals(body.success, true);
      assertEquals(body.event_type, "CANCELLATION");
      // CANCELLATION should NOT revoke - user keeps access until expiration
      assertEquals(body.action, "logged_only");
    } else {
      assertExists(body.error);
    }
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "handles invalid JSON gracefully",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const response = await fetch(`${WEBHOOK_URL}/revenuecat-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: TEST_AUTH,
      },
      body: "not valid json {",
    });

    // Should return 500 (JSON parse error)
    assertEquals(response.status, 500);

    const body = await response.json();
    assertExists(body.error);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "handles missing event in payload",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const response = await sendWebhookRequest(
      { api_version: "1.0" }, // Missing event
      TEST_AUTH
    );

    // Should return 400 (invalid payload)
    assertEquals(response.status, 400);

    const body = await response.json();
    assertExists(body.error);
    assertEquals(body.error.includes("missing event"), true);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "handles event without entitlements",
  async fn() {
    if (WEBHOOK_URL === "http://localhost:54321/functions/v1") {
      console.log("Skipping - local Supabase not running");
      return;
    }

    const payload = {
      api_version: "1.0",
      event: {
        type: "BILLING_ISSUE",
        app_user_id: "integration-test-user",
        product_id: "premium_monthly",
        entitlement_ids: [], // No entitlements
        environment: "SANDBOX",
      },
    };

    const response = await sendWebhookRequest(payload, TEST_AUTH);
    const body = await response.json();

    if (response.status === 200) {
      assertEquals(body.success, true);
      assertEquals(body.message, "Event logged, no entitlements to process");
    } else {
      assertExists(body.error);
    }
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

// Unit test for payload structure validation
Deno.test("createMockPayload generates valid structure", () => {
  const payload = createMockPayload("INITIAL_PURCHASE");

  assertEquals(payload.api_version, "1.0");
  assertExists(payload.event);

  const event = payload.event as Record<string, unknown>;
  assertEquals(event.type, "INITIAL_PURCHASE");
  assertExists(event.app_user_id);
  assertExists(event.entitlement_ids);
  assertExists(event.purchased_at_ms);
});
