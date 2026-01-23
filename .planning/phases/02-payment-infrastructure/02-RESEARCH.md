# Phase 2: Payment Infrastructure - Research

**Researched:** 2026-01-23
**Domain:** RevenueCat SDK, Supabase Edge Functions, Entitlements Database, Payment Testing
**Confidence:** HIGH

## Summary

This phase establishes the backend infrastructure for payment flows: RevenueCat SDK integration for React Native/Expo, webhook handlers in Supabase Edge Functions, and a user entitlements table that serves as the source of truth for subscription status. The project uses a pay-per-interpretation model (not subscriptions), but RevenueCat still provides cross-platform entitlement tracking.

The architecture follows RevenueCat's recommended "hub-and-spoke" pattern: RevenueCat validates purchases from iOS/Android/Web, sends webhook events to Supabase Edge Functions, which then update the `user_entitlements` table. The app queries this table (not RevenueCat) for fast entitlement checks. This avoids external API calls on every request.

**Primary recommendation:** Use RevenueCat's react-native-purchases SDK with Expo development builds, implement a single webhook handler Edge Function that updates entitlements, and create comprehensive mocks for testing since real IAP testing requires physical devices.

## Standard Stack

The established libraries/tools for this domain:

### Core (To Add)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-native-purchases | ^9.5.4+ | RevenueCat SDK for React Native | Official SDK, handles StoreKit/Play Billing |
| react-native-purchases-ui | Latest | RevenueCat paywall UI components | Pre-built paywalls, reduces custom UI work |

### Supporting (Already in Project)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @supabase/supabase-js | ^2.39.0 | Database client | Already used for Edge Functions |
| @tanstack/react-query | ^5.17.0 | Client-side caching | Already used for data fetching |
| expo | ~50.0.0 | React Native framework | Existing mobile app |

### Testing (To Add)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | ^2.0.0 | Test runner | Edge Function unit tests (Deno compatible) |
| @testing-library/react | ^16.0.0 | React component testing | Hook testing |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| RevenueCat | Stripe + StoreKit direct | More control but much more work; RevenueCat handles cross-platform complexity |
| Supabase Edge Functions | Vercel Edge/Cloudflare Workers | Edge Functions integrate with Supabase auth and database seamlessly |
| Custom entitlements table | RevenueCat API calls | Local table is faster; no external dependency per request |

**Installation (Mobile):**
```bash
# From apps/mobile directory
npx expo install react-native-purchases react-native-purchases-ui
```

**Installation (Testing):**
```bash
# From project root
pnpm add -D vitest @testing-library/react @testing-library/react-hooks
```

## Architecture Patterns

### Recommended Project Structure
```
supabase/
├── functions/
│   ├── revenuecat-webhook/     # NEW - webhook handler
│   │   └── index.ts
│   └── tests/
│       └── revenuecat-webhook-test.ts  # NEW
├── migrations/
│   └── 008_entitlements.sql    # NEW - entitlements table
│
apps/mobile/
├── src/
│   ├── providers/
│   │   └── purchases-provider.tsx  # NEW - RevenueCat initialization
│   ├── hooks/
│   │   └── useEntitlements.ts      # NEW - entitlement checking
│   └── __mocks__/
│       └── react-native-purchases.ts  # NEW - Jest mock
│
packages/api-client/
├── src/
│   ├── hooks/
│   │   └── useEntitlements.ts      # NEW - shared entitlement hook
│   └── __tests__/
│       └── useEntitlements.test.ts # NEW
```

### Pattern 1: RevenueCat SDK Initialization (React Native/Expo)
**What:** Configure RevenueCat SDK early in app lifecycle
**When to use:** App startup, before any purchase flows
**Example:**
```typescript
// Source: https://www.revenuecat.com/docs/getting-started/installation/expo

// apps/mobile/src/providers/purchases-provider.tsx
import { useEffect } from 'react';
import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';

const REVENUECAT_API_KEYS = {
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY!,
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY!,
};

export function PurchasesProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    async function initPurchases() {
      if (__DEV__) {
        Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
      }

      const apiKey = Platform.OS === 'ios'
        ? REVENUECAT_API_KEYS.ios
        : REVENUECAT_API_KEYS.android;

      await Purchases.configure({ apiKey });
    }

    initPurchases();
  }, []);

  return <>{children}</>;
}
```

### Pattern 2: User Identification with RevenueCat
**What:** Link RevenueCat user to Supabase auth user
**When to use:** After user authentication
**Example:**
```typescript
// Source: https://www.revenuecat.com/docs/getting-started/configuring-sdk

import Purchases from 'react-native-purchases';
import { useAuth } from '@islamic-dream/api-client';

export function useRevenueCatIdentify() {
  const { user } = useAuth();

  useEffect(() => {
    async function identifyUser() {
      if (user?.id) {
        // Use Supabase auth_id as RevenueCat app_user_id
        await Purchases.logIn(user.id);
      } else {
        // Anonymous user - RevenueCat generates ID
        await Purchases.logOut();
      }
    }

    identifyUser();
  }, [user?.id]);
}
```

### Pattern 3: Webhook Handler Edge Function
**What:** Receive RevenueCat events and update entitlements
**When to use:** All subscription lifecycle events
**Example:**
```typescript
// Source: https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields

// supabase/functions/revenuecat-webhook/index.ts
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RevenueCatWebhookEvent {
  api_version: string;
  event: {
    type: string;
    app_user_id: string;
    entitlement_ids?: string[];
    product_id: string;
    purchased_at_ms: number;
    expiration_at_ms?: number;
    environment: 'PRODUCTION' | 'SANDBOX';
    store: string;
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify authorization header
    const authHeader = req.headers.get("authorization");
    const expectedAuth = Deno.env.get("REVENUECAT_WEBHOOK_AUTH");

    if (authHeader !== expectedAuth) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const payload = (await req.json()) as RevenueCatWebhookEvent;
    const { event } = payload;

    // Skip sandbox events in production (optional)
    // if (event.environment === 'SANDBOX' && Deno.env.get('ENV') === 'production') {
    //   return new Response(JSON.stringify({ skipped: true }), { status: 200, headers: corsHeaders });
    // }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Map event type to entitlement action
    const grantingEvents = ['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'SUBSCRIPTION_EXTENDED'];
    const revokingEvents = ['EXPIRATION'];

    if (grantingEvents.includes(event.type)) {
      await upsertEntitlement(supabase, event, true);
    } else if (revokingEvents.includes(event.type)) {
      await upsertEntitlement(supabase, event, false);
    }
    // CANCELLATION doesn't revoke until EXPIRATION fires

    return new Response(
      JSON.stringify({ success: true, event_type: event.type }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function upsertEntitlement(supabase: any, event: any, isActive: boolean) {
  const { error } = await supabase
    .from("user_entitlements")
    .upsert({
      user_auth_id: event.app_user_id,
      entitlement_id: event.entitlement_ids?.[0] || 'premium_access',
      product_id: event.product_id,
      is_active: isActive,
      expires_at: event.expiration_at_ms
        ? new Date(event.expiration_at_ms).toISOString()
        : null,
      store: event.store,
      environment: event.environment,
      last_event_type: event.type,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_auth_id,entitlement_id',
    });

  if (error) throw error;
}
```

### Pattern 4: Entitlements Database Schema
**What:** Store user entitlements for fast local queries
**When to use:** Source of truth for access control
**Example:**
```sql
-- Source: Best practices from SaaS entitlements modeling

-- supabase/migrations/008_entitlements.sql
CREATE TABLE user_entitlements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_auth_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entitlement_id VARCHAR(100) NOT NULL,  -- e.g., 'premium_access', 'interpretation_credit'
  product_id VARCHAR(255),                -- RevenueCat product ID
  is_active BOOLEAN DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  store VARCHAR(50),                      -- 'PLAY_STORE', 'APP_STORE', 'STRIPE'
  environment VARCHAR(20) DEFAULT 'PRODUCTION',
  last_event_type VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_user_entitlement UNIQUE (user_auth_id, entitlement_id)
);

-- Indexes for common queries
CREATE INDEX idx_user_entitlements_user_id ON user_entitlements(user_auth_id);
CREATE INDEX idx_user_entitlements_active ON user_entitlements(is_active) WHERE is_active = TRUE;

-- RLS policies
ALTER TABLE user_entitlements ENABLE ROW LEVEL SECURITY;

-- Users can read their own entitlements
CREATE POLICY "Users can read own entitlements"
  ON user_entitlements FOR SELECT
  USING (user_auth_id = auth.uid());

-- Service role can manage all (for webhook)
CREATE POLICY "Service role can manage entitlements"
  ON user_entitlements FOR ALL
  USING (auth.role() = 'service_role');
```

### Pattern 5: Subscription Event Table (Audit Log)
**What:** Log all webhook events for debugging and analytics
**When to use:** Every webhook event
**Example:**
```sql
-- supabase/migrations/008_entitlements.sql (continued)

CREATE TABLE subscription_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  product_id VARCHAR(255),
  entitlement_ids JSONB,
  store VARCHAR(50),
  environment VARCHAR(20),
  event_timestamp TIMESTAMPTZ NOT NULL,
  raw_payload JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subscription_events_user ON subscription_events(user_auth_id);
CREATE INDEX idx_subscription_events_type ON subscription_events(event_type);

-- Only service role can write (webhook)
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage events"
  ON subscription_events FOR ALL
  USING (auth.role() = 'service_role');
```

### Anti-Patterns to Avoid
- **Calling RevenueCat API on every request:** Cache entitlements in database, update via webhooks
- **Not verifying webhook auth header:** Always validate authorization before processing
- **Granting access on CANCELLATION:** CANCELLATION means future billing cancelled, not immediate revocation
- **Ignoring EXPIRATION events:** This is when you actually revoke access
- **Testing IAP in Expo Go:** Requires development build with native code

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| StoreKit/Play Billing integration | Native IAP handling | react-native-purchases | Cross-platform, receipt validation, entitlement sync |
| Webhook signature verification | Custom HMAC validation | RevenueCat auth header | RevenueCat uses simple auth header (no signing yet) |
| Entitlement expiration checking | Cron job polling | Webhook-driven updates | Real-time, no polling overhead |
| Cross-platform purchase sync | Custom sync logic | RevenueCat entitlements | Handles restore purchases, family sharing |
| Sandbox vs production handling | Environment detection | RevenueCat environment field | Webhook includes environment automatically |

**Key insight:** RevenueCat handles the complex receipt validation and store-specific APIs. Your backend only needs to react to webhook events and update a simple entitlements table.

## Common Pitfalls

### Pitfall 1: Missing StoreKit Transaction Listener
**What goes wrong:** Purchase completes in App Store but app doesn't recognize it
**Why it happens:** SDK not configured before StoreKit sends transaction
**How to avoid:**
1. Initialize RevenueCat SDK in app startup (PurchasesProvider)
2. Call `Purchases.configure()` in useEffect with empty dependency array
3. Don't lazy-load the purchases module
**Warning signs:** Users report "payment taken but no access"

### Pitfall 2: Incorrect app_user_id Extraction in Webhook
**What goes wrong:** Webhook returns 400 "user_id not found"
**Why it happens:** Accessing `body.app_user_id` instead of `body.event.app_user_id`
**How to avoid:** Extract from `payload.event.app_user_id`, not top-level
**Warning signs:** All webhook calls fail despite valid payload

### Pitfall 3: Granting Access on Wrong Event Type
**What goes wrong:** User gets access then loses it unexpectedly
**Why it happens:** Granting on CANCELLATION (which just stops auto-renew)
**How to avoid:**
- Grant access on: INITIAL_PURCHASE, RENEWAL, UNCANCELLATION
- Revoke access on: EXPIRATION only
- Ignore for access: CANCELLATION, BILLING_ISSUE (informational)
**Warning signs:** Users lose access before subscription period ends

### Pitfall 4: Testing IAP in Expo Go
**What goes wrong:** `NativeEventEmitter requires non-null argument` error
**Why it happens:** Expo Go doesn't include native IAP modules
**How to avoid:**
1. Use EAS Build for development builds: `eas build --profile development`
2. Test on physical devices with sandbox accounts
3. Use RevenueCat's Test Store for early development
**Warning signs:** Crashes on app launch when purchases code runs

### Pitfall 5: Not Handling Webhook Retries
**What goes wrong:** Duplicate entitlements or data corruption
**Why it happens:** RevenueCat retries failed webhooks (5 times)
**How to avoid:**
1. Use UPSERT with `onConflict` clause for idempotency
2. Return 200 immediately, process async if needed
3. Log event IDs to detect duplicates
**Warning signs:** Multiple rows for same user/entitlement

### Pitfall 6: Webhook Timeout
**What goes wrong:** RevenueCat marks webhook as failed, retries
**Why it happens:** Heavy processing before responding
**How to avoid:**
1. Return 200 immediately
2. Process database updates asynchronously if complex
3. Keep webhook handler under 60 seconds
**Warning signs:** Webhook failures in RevenueCat dashboard

## Code Examples

Verified patterns from official sources:

### Entitlements Hook (Client-Side)
```typescript
// Source: Existing useAuth pattern in project

// packages/api-client/src/hooks/useEntitlements.ts
import { useQuery } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

const DEMO_ENTITLEMENTS = {
  has_premium: false,
  interpretation_credits: 1, // Free interpretation
};

export interface UserEntitlements {
  has_premium: boolean;
  interpretation_credits: number;
  expires_at?: string | null;
}

export function useEntitlements() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["entitlements", user?.id],
    queryFn: async (): Promise<UserEntitlements> => {
      if (!user) return DEMO_ENTITLEMENTS;
      if (isDemoMode || !supabase) return DEMO_ENTITLEMENTS;

      const { data, error } = await supabase
        .from("user_entitlements")
        .select("*")
        .eq("user_auth_id", user.id)
        .eq("is_active", true);

      if (error) throw error;

      const hasPremium = data?.some(e => e.entitlement_id === 'premium_access') ?? false;
      const credits = data?.find(e => e.entitlement_id === 'interpretation_credit');

      return {
        has_premium: hasPremium,
        interpretation_credits: credits ? 1 : 0,
        expires_at: data?.[0]?.expires_at,
      };
    },
    enabled: !!user,
    staleTime: 1000 * 60, // 1 minute
    initialData: isDemoMode ? DEMO_ENTITLEMENTS : undefined,
  });
}

export function useCanInterpret() {
  const { data: entitlements, isLoading } = useEntitlements();

  return {
    canInterpret: entitlements?.has_premium || (entitlements?.interpretation_credits ?? 0) > 0,
    isLoading,
  };
}
```

### RevenueCat Mock for Jest Testing
```typescript
// Source: Jest mocking patterns for React Native

// apps/mobile/src/__mocks__/react-native-purchases.ts
const mockCustomerInfo = {
  entitlements: {
    active: {},
    all: {},
  },
  activeSubscriptions: [],
  allPurchasedProductIdentifiers: [],
  latestExpirationDate: null,
  firstSeen: new Date().toISOString(),
  originalAppUserId: 'mock-user-id',
  requestDate: new Date().toISOString(),
  originalPurchaseDate: null,
  managementURL: null,
};

const mockOfferings = {
  current: {
    identifier: 'default',
    serverDescription: 'Default offering',
    availablePackages: [
      {
        identifier: 'single_interpretation',
        packageType: 'CUSTOM',
        product: {
          identifier: 'interpretation_single',
          description: 'Single Dream Interpretation',
          title: 'Interpretation',
          price: 2.99,
          priceString: '$2.99',
          currencyCode: 'USD',
        },
      },
    ],
  },
  all: {},
};

export default {
  configure: jest.fn().mockResolvedValue(undefined),
  getOfferings: jest.fn().mockResolvedValue(mockOfferings),
  purchasePackage: jest.fn().mockResolvedValue({ customerInfo: mockCustomerInfo }),
  getCustomerInfo: jest.fn().mockResolvedValue(mockCustomerInfo),
  logIn: jest.fn().mockResolvedValue({ customerInfo: mockCustomerInfo, created: true }),
  logOut: jest.fn().mockResolvedValue(mockCustomerInfo),
  setLogLevel: jest.fn(),
  addCustomerInfoUpdateListener: jest.fn().mockReturnValue(() => {}),
};

export const LOG_LEVEL = {
  VERBOSE: 'VERBOSE',
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
};
```

### Edge Function Unit Test
```typescript
// Source: https://supabase.com/docs/guides/functions/unit-test

// supabase/functions/tests/revenuecat-webhook-test.ts
import { assertEquals, assertExists } from "jsr:@std/assert@1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "http://localhost:54321";
const WEBHOOK_AUTH = Deno.env.get("REVENUECAT_WEBHOOK_AUTH") ?? "test-auth-key";

const mockInitialPurchaseEvent = {
  api_version: "1.0",
  event: {
    type: "INITIAL_PURCHASE",
    app_user_id: "test-user-id",
    entitlement_ids: ["premium_access"],
    product_id: "interpretation_single",
    purchased_at_ms: Date.now(),
    expiration_at_ms: Date.now() + 86400000, // 24 hours
    environment: "SANDBOX",
    store: "APP_STORE",
  },
};

Deno.test("Webhook: rejects unauthorized requests", async () => {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/revenuecat-webhook`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mockInitialPurchaseEvent),
    }
  );

  assertEquals(response.status, 401);
});

Deno.test("Webhook: processes INITIAL_PURCHASE event", async () => {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/revenuecat-webhook`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": WEBHOOK_AUTH,
      },
      body: JSON.stringify(mockInitialPurchaseEvent),
    }
  );

  assertEquals(response.status, 200);

  const data = await response.json();
  assertExists(data.success);
  assertEquals(data.event_type, "INITIAL_PURCHASE");
});

Deno.test("Webhook: handles EXPIRATION event", async () => {
  const expirationEvent = {
    ...mockInitialPurchaseEvent,
    event: {
      ...mockInitialPurchaseEvent.event,
      type: "EXPIRATION",
      expiration_reason: "UNSUBSCRIBE",
    },
  };

  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/revenuecat-webhook`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": WEBHOOK_AUTH,
      },
      body: JSON.stringify(expirationEvent),
    }
  );

  assertEquals(response.status, 200);
});
```

### Authentication Flow Test (Vitest)
```typescript
// Source: Testing Supabase auth patterns

// packages/api-client/src/__tests__/useAuth.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';

// Mock Supabase client
vi.mock('../supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { user: { id: 'test-user', email: 'test@example.com' } } },
        error: null,
      }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  },
  isDemoMode: false,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns user after session load', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeDefined();
    expect(result.current.user?.email).toBe('test@example.com');
  });

  it('signs out and clears user', async () => {
    const { supabase } = await import('../supabase');
    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null });

    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await result.current.signOut();

    expect(supabase.auth.signOut).toHaveBeenCalled();
  });
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| StoreKit 1 only | StoreKit 2 native in RevenueCat SDK 5+ | 2024 | Better reliability, fewer edge cases |
| Polling RevenueCat API | Webhook-driven updates | Always recommended | Real-time, no API rate limits |
| Single API key | Platform-specific keys | Current | Required for proper store attribution |
| expo-in-app-purchases | react-native-purchases | Current | RevenueCat recommended, better maintained |
| Manual receipt validation | RevenueCat validation | Standard | Handles all stores, fraud detection |

**Deprecated/outdated:**
- `expo-in-app-purchases`: Use react-native-purchases instead
- Storing purchase receipts locally: RevenueCat handles this
- Calling RevenueCat API for entitlement checks: Use webhook + local database

## Open Questions

Things that couldn't be fully resolved:

1. **RevenueCat Web Billing vs Stripe Direct**
   - What we know: RevenueCat now supports web subscriptions
   - What's unclear: Whether it supports single purchase (non-subscription) on web
   - Recommendation: For Phase 3 (payment implementation), investigate if Stripe direct is needed for web single purchases

2. **Sandbox Testing in iOS Simulator**
   - What we know: Some reports of issues with simulator testing
   - What's unclear: Current state of iOS 17+ simulator sandbox support
   - Recommendation: Plan for physical device testing; simulator may work but have fallback

3. **Grace Period Handling**
   - What we know: RevenueCat supports billing grace periods
   - What's unclear: Exact behavior for pay-per-use vs subscription
   - Recommendation: May not apply to single purchases; verify during implementation

4. **Webhook Signature Verification**
   - What we know: RevenueCat uses Authorization header, not payload signing
   - What's unclear: Whether they plan to add HMAC signatures
   - Recommendation: Use Authorization header; treat as security-sensitive secret

## Sources

### Primary (HIGH confidence)
- [RevenueCat Expo Installation](https://www.revenuecat.com/docs/getting-started/installation/expo) - SDK setup
- [RevenueCat SDK Configuration](https://www.revenuecat.com/docs/getting-started/configuring-sdk) - User identification
- [RevenueCat Webhooks](https://www.revenuecat.com/docs/integrations/webhooks) - Webhook setup and security
- [RevenueCat Event Types](https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields) - Event definitions
- [RevenueCat Common Architecture](https://www.revenuecat.com/docs/guides/common-architecture) - Backend integration pattern
- [Supabase Edge Functions Unit Testing](https://supabase.com/docs/guides/functions/unit-test) - Test structure
- [RevenueCat Sandbox Testing](https://www.revenuecat.com/docs/test-and-launch/sandbox) - Testing environments

### Secondary (MEDIUM confidence)
- [RevenueCat Community: Supabase Webhook](https://community.revenuecat.com/third-party-integrations-53/error-extracting-app-user-id-from-webhook-in-supabase-400-user-id-not-found-6557) - Payload extraction
- [SaaS Entitlements Data Modeling](https://garrettdimon.com/journal/posts/data-modeling-saas-entitlements-and-pricing) - Schema design patterns
- [Jest Mocking for React Native](https://jestjs.io/docs/tutorial-react-native) - Mock patterns
- [Testing Supabase with Vitest](https://index.garden/supabase-vitest/) - Auth mocking patterns

### Tertiary (LOW confidence - verify before using)
- Community discussions on StoreKit simulator issues - may be outdated
- Blog posts on RevenueCat + Firebase patterns - similar but not Supabase-specific

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Using official RevenueCat packages, documented patterns
- Architecture: HIGH - Following RevenueCat's recommended webhook architecture
- Database schema: HIGH - Based on established SaaS entitlements patterns
- Testing: MEDIUM - Mocking patterns are standard but RevenueCat-specific mocks need validation
- Pitfalls: HIGH - Based on official docs and community issues

**Research date:** 2026-01-23
**Valid until:** 2026-02-23 (30 days - RevenueCat SDK is stable)

---

## Implementation Notes for Planner

### Required RevenueCat Dashboard Configuration
1. Create project with iOS and Android apps
2. Configure App Store Connect / Google Play Console connections
3. Create products: `interpretation_single` (consumable)
4. Create entitlement: `premium_access` (optional) or `interpretation_credit`
5. Create offering with single interpretation package
6. Set up webhook URL: `https://[project-ref].supabase.co/functions/v1/revenuecat-webhook`
7. Configure webhook authorization header

### Required Supabase Configuration
1. Create `revenuecat-webhook` Edge Function
2. Set secrets: `REVENUECAT_WEBHOOK_AUTH`
3. Run migration for `user_entitlements` and `subscription_events` tables

### Environment Variables to Add
```bash
# apps/mobile/.env
EXPO_PUBLIC_REVENUECAT_IOS_KEY=appl_xxxxxx
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=goog_xxxxxx

# supabase/.env (or dashboard secrets)
REVENUECAT_WEBHOOK_AUTH=your-secure-webhook-auth-string
```

### Testing Strategy
1. **Unit tests:** Mock RevenueCat SDK and Supabase client
2. **Edge Function tests:** Use Deno test runner against local Supabase
3. **Integration tests:** RevenueCat Test Store + local Supabase
4. **E2E tests:** EAS development build + sandbox accounts on physical device

### Migration Dependencies
- New migration `008_entitlements.sql` depends on `auth.users` existing
- Must run after existing migrations

### File Creation Order
1. Database migration (008_entitlements.sql)
2. Edge Function (revenuecat-webhook/index.ts)
3. Edge Function tests
4. SDK provider (purchases-provider.tsx)
5. Entitlements hook (useEntitlements.ts)
6. Jest mocks for mobile
7. Hook tests
