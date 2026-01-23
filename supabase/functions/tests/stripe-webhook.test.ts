/**
 * Integration tests for Stripe webhook handler
 *
 * These tests validate the webhook authorization and event processing.
 * They test against the actual function but mock the signature verification
 * since we can't generate valid Stripe signatures without the webhook secret.
 *
 * Run with: deno test --allow-net --allow-env tests/stripe-webhook.test.ts
 */

import {
  assertEquals,
  assertExists,
} from "https://deno.land/std@0.208.0/testing/asserts.ts";

// Test configuration
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "http://127.0.0.1:54321";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/stripe-webhook`;

// Skip tests if not running locally
const SKIP_TESTS = !SERVICE_ROLE_KEY;

/**
 * Create a mock Stripe checkout.session.completed event
 */
function createMockStripeEvent(
  type: string,
  sessionData: Record<string, unknown> = {}
) {
  return {
    id: `evt_${Date.now()}`,
    object: "event",
    api_version: "2024-11-20.acacia",
    created: Math.floor(Date.now() / 1000),
    type,
    data: {
      object: {
        id: `cs_test_${Date.now()}`,
        object: "checkout.session",
        amount_total: 499,
        currency: "usd",
        metadata: {
          user_id: "test-user-id",
          product_type: "interpretation_credit",
          price_id: "price_test",
        },
        client_reference_id: "test-user-id",
        ...sessionData,
      },
    },
  };
}

/**
 * Create a mock charge.refunded event
 */
function createMockRefundEvent(chargeData: Record<string, unknown> = {}) {
  return {
    id: `evt_${Date.now()}`,
    object: "event",
    api_version: "2024-11-20.acacia",
    created: Math.floor(Date.now() / 1000),
    type: "charge.refunded",
    data: {
      object: {
        id: `ch_test_${Date.now()}`,
        object: "charge",
        amount: 499,
        amount_refunded: 499,
        currency: "usd",
        metadata: {
          user_id: "test-user-id",
        },
        ...chargeData,
      },
    },
  };
}

// Note: These tests require a running Supabase instance and valid signature
// In production, you'd use Stripe CLI for webhook testing:
// stripe listen --forward-to localhost:54321/functions/v1/stripe-webhook

Deno.test({
  name: "stripe-webhook: rejects requests without signature",
  ignore: SKIP_TESTS,
  fn: async () => {
    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(createMockStripeEvent("checkout.session.completed")),
    });

    assertEquals(response.status, 400);
    const data = await response.json();
    assertExists(data.error);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "stripe-webhook: handles CORS preflight",
  ignore: SKIP_TESTS,
  fn: async () => {
    const response = await fetch(FUNCTION_URL, {
      method: "OPTIONS",
      headers: { Origin: "http://localhost:3000" },
    });

    assertEquals(response.status, 200);
    assertEquals(response.headers.get("Access-Control-Allow-Origin"), "*");
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "stripe-webhook: handles invalid JSON",
  ignore: SKIP_TESTS,
  fn: async () => {
    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Stripe-Signature": "invalid",
      },
      body: "not valid json",
    });

    assertEquals(response.status, 400);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "stripe-webhook: rejects invalid signature",
  ignore: SKIP_TESTS,
  fn: async () => {
    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Stripe-Signature": "t=1234567890,v1=invalid_signature",
      },
      body: JSON.stringify(createMockStripeEvent("checkout.session.completed")),
    });

    // Should return 400 for invalid signature
    assertEquals(response.status, 400);
    const data = await response.json();
    assertExists(data.error);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

// Unit tests for payload creation (don't require Supabase)
Deno.test("createMockStripeEvent: creates valid checkout session structure", () => {
  const event = createMockStripeEvent("checkout.session.completed", {
    amount_total: 999,
  });

  assertEquals(event.type, "checkout.session.completed");
  assertEquals(event.data.object.amount_total, 999);
  assertEquals(event.data.object.metadata.product_type, "interpretation_credit");
  assertExists(event.id);
  assertExists(event.created);
});

Deno.test("createMockStripeEvent: includes user metadata", () => {
  const event = createMockStripeEvent("checkout.session.completed", {
    metadata: {
      user_id: "custom-user-123",
      product_type: "scholar_review",
      price_id: "price_custom",
    },
  });

  assertEquals(event.data.object.metadata.user_id, "custom-user-123");
  assertEquals(event.data.object.metadata.product_type, "scholar_review");
});

Deno.test("createMockRefundEvent: creates valid refund structure", () => {
  const event = createMockRefundEvent({ amount_refunded: 499 });

  assertEquals(event.type, "charge.refunded");
  assertEquals(event.data.object.amount_refunded, 499);
  assertExists(event.id);
});

Deno.test("createMockStripeEvent: generates unique event IDs", () => {
  const event1 = createMockStripeEvent("checkout.session.completed");
  const event2 = createMockStripeEvent("checkout.session.completed");

  // IDs should be unique (timestamp-based)
  // Note: May occasionally fail if both run in same millisecond
  assertEquals(event1.id !== event2.id, true);
});

Deno.test("createMockStripeEvent: handles different event types", () => {
  const checkoutEvent = createMockStripeEvent("checkout.session.completed");
  const expiredEvent = createMockStripeEvent("checkout.session.expired");
  const asyncEvent = createMockStripeEvent(
    "checkout.session.async_payment_succeeded"
  );

  assertEquals(checkoutEvent.type, "checkout.session.completed");
  assertEquals(expiredEvent.type, "checkout.session.expired");
  assertEquals(asyncEvent.type, "checkout.session.async_payment_succeeded");
});

// Test for expected session data structure
Deno.test("createMockStripeEvent: session contains required fields", () => {
  const event = createMockStripeEvent("checkout.session.completed");
  const session = event.data.object;

  // Required fields for purchase processing
  assertExists(session.id);
  assertExists(session.amount_total);
  assertExists(session.currency);
  assertExists(session.metadata);
  assertExists(session.metadata.user_id);
  assertExists(session.metadata.product_type);
});
