# Phase 3: Payment Flows & Onboarding - Research

**Researched:** 2026-01-23
**Domain:** Payment integration (Stripe, RevenueCat, StoreKit, Google Play Billing) + User onboarding flows
**Confidence:** HIGH

## Summary

This phase requires integrating three payment channels (Stripe web, iOS StoreKit, Android Play Billing) while building a compelling onboarding experience with a free interpretation trial. The project already has RevenueCat webhook infrastructure in place from Phase 2, making RevenueCat the natural choice for mobile payments to maintain unified entitlement management.

For web payments, two paths exist: (1) Stripe Checkout directly with a separate webhook handler, or (2) RevenueCat Web Billing which uses Stripe as processor but routes events through the existing RevenueCat webhook. Option 2 provides unified cross-platform entitlement sync but is newer. Option 1 is more mature but requires duplicate entitlement logic.

The onboarding flow already has a partial implementation (`apps/web/app/(auth)/onboarding/page.tsx`) that handles school of thought selection. This needs enhancement with a welcome flow and the free interpretation credit system.

**Primary recommendation:** Use RevenueCat for all payment channels (mobile native + web billing) to maintain single entitlement source of truth. Implement consumable credits via your own database tracking with RevenueCat webhooks as triggers.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-native-purchases | 9.7.1+ | RevenueCat SDK for mobile | Already specified in context, handles StoreKit/Play Billing |
| @stripe/stripe-js | ^2.4.0 | Stripe.js for web checkout | Required for Stripe Payment Element |
| @stripe/react-stripe-js | ^2.4.0 | React bindings for Stripe Elements | Client component integration |
| stripe | ^14.0.0 | Stripe Node.js SDK (server) | Webhook verification, session creation |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-native-purchases-ui | latest | RevenueCat paywall UI (optional) | Pre-built mobile paywalls |
| expo-dev-client | latest | Required for native module testing | RevenueCat development builds |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| RevenueCat Web Billing | Direct Stripe Checkout | Stripe-only = more mature, but requires separate webhook/entitlement sync |
| RevenueCat mobile | react-native-iap | RN-IAP gives more control but no backend, must build entitlement system |
| Expo Go testing | Development builds | Expo Go mocks purchases; real testing requires dev builds |

**Installation:**
```bash
# Mobile (in apps/mobile)
npx expo install expo-dev-client react-native-purchases react-native-purchases-ui

# Web (in apps/web)
pnpm add @stripe/stripe-js @stripe/react-stripe-js

# Edge function deps (Deno imports)
# stripe via https://esm.sh/stripe@14?target=denonext
```

## Architecture Patterns

### Recommended Project Structure
```
apps/
  web/
    app/
      (auth)/
        onboarding/           # Enhanced welcome + school selection
          page.tsx
      (dashboard)/
        purchase/             # NEW: Stripe checkout page
          page.tsx
        purchases/            # NEW: Purchase history
          page.tsx
      api/
        stripe/
          create-checkout/    # NEW: Create Stripe session
            route.ts
          webhook/            # NEW: Stripe webhook handler
            route.ts
  mobile/
    app/
      (auth)/
        onboarding/           # NEW: Mobile onboarding screens
          index.tsx
          school.tsx
          welcome.tsx
      purchase/               # NEW: RevenueCat purchase flow
        index.tsx
    lib/
      revenuecat.ts           # NEW: RevenueCat initialization

packages/
  api-client/
    src/
      hooks/
        useEntitlements.ts    # EXISTS - extend for credits
        usePurchases.ts       # NEW: Purchase history queries
        useOnboarding.ts      # NEW: Onboarding state management

supabase/
  functions/
    revenuecat-webhook/       # EXISTS - handles mobile + web billing events
      index.ts
    stripe-webhook/           # NEW: Direct Stripe webhook (if not using RC Web Billing)
      index.ts
  migrations/
    009_purchases.sql         # NEW: Purchase history table
```

### Pattern 1: RevenueCat Mobile Initialization
**What:** Configure RevenueCat SDK at app startup
**When to use:** Mobile app root layout
**Example:**
```typescript
// Source: https://www.revenuecat.com/docs/getting-started/configuring-sdk
import { useEffect } from 'react';
import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';

export function useRevenueCatInit() {
  useEffect(() => {
    const init = async () => {
      Purchases.setLogLevel(LOG_LEVEL.VERBOSE); // DEBUG only

      if (Platform.OS === 'ios') {
        await Purchases.configure({ apiKey: process.env.EXPO_PUBLIC_RC_IOS_KEY! });
      } else if (Platform.OS === 'android') {
        await Purchases.configure({ apiKey: process.env.EXPO_PUBLIC_RC_ANDROID_KEY! });
      }
    };
    init();
  }, []);
}
```

### Pattern 2: Stripe Checkout Session (Server)
**What:** Create Stripe Checkout Session for one-time purchase
**When to use:** Web payment initiation
**Example:**
```typescript
// Source: https://docs.stripe.com/payments/checkout/how-checkout-works
// apps/web/app/api/stripe/create-checkout/route.ts
import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createServerClient } from '@supabase/ssr';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  const supabase = createServerClient(/* ... */);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{
      price: process.env.STRIPE_INTERPRETATION_PRICE_ID,
      quantity: 1,
    }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/purchase/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/purchase/cancel`,
    metadata: {
      user_id: user.id, // Critical: ties purchase to user
      product_type: 'interpretation_credit',
    },
    client_reference_id: user.id,
  });

  return NextResponse.json({ sessionId: session.id, url: session.url });
}
```

### Pattern 3: Stripe Webhook Handler (Supabase Edge Function)
**What:** Process Stripe checkout.session.completed events
**When to use:** Grant credits after successful payment
**Example:**
```typescript
// Source: https://supabase.com/docs/guides/functions/examples/stripe-webhooks
// supabase/functions/stripe-webhook/index.ts
import Stripe from 'https://esm.sh/stripe@14?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2024-11-20',
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();

serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature')!;
  const body = await req.text(); // Must use .text() for verification

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!,
      undefined,
      cryptoProvider
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.user_id;

    if (userId && session.metadata?.product_type === 'interpretation_credit') {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );

      // Upsert credit entitlement
      await supabase.from('user_entitlements').upsert({
        user_auth_id: userId,
        entitlement_id: 'interpretation_credit',
        product_id: session.metadata?.price_id,
        is_active: true,
        store: 'STRIPE',
        last_event_type: 'CHECKOUT_COMPLETED',
      }, { onConflict: 'user_auth_id,entitlement_id' });

      // Log purchase for history
      await supabase.from('purchases').insert({
        user_auth_id: userId,
        stripe_session_id: session.id,
        amount: session.amount_total,
        currency: session.currency,
        product_type: 'interpretation_credit',
        status: 'completed',
      });
    }
  }

  return new Response(JSON.stringify({ received: true }), { status: 200 });
});
```

### Pattern 4: Expo Router Protected Routes (Onboarding)
**What:** Guard routes based on onboarding completion
**When to use:** Require onboarding before app access
**Example:**
```typescript
// Source: https://docs.expo.dev/router/advanced/protected/
// apps/mobile/app/_layout.tsx
import { Stack } from 'expo-router';
import { useAuth, useCurrentUser } from '@islamic-dream/api-client';

export default function RootLayout() {
  const { session, isLoading: authLoading } = useAuth();
  const { data: user, isLoading: userLoading } = useCurrentUser();

  const isOnboarded = user?.onboarding_completed ?? false;
  const isAuthenticated = !!session;

  if (authLoading || userLoading) {
    return <SplashScreen />;
  }

  return (
    <Stack>
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="login" />
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated && !isOnboarded}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>

      <Stack.Protected guard={isAuthenticated && isOnboarded}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  );
}
```

### Pattern 5: Free Credit on First Sign-up
**What:** Grant one free interpretation credit to new users
**When to use:** Database trigger on user creation
**Example:**
```sql
-- In migration: grants free credit when app_users row is created
CREATE OR REPLACE FUNCTION grant_welcome_credit()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_entitlements (
    user_auth_id,
    entitlement_id,
    is_active,
    store,
    environment,
    last_event_type
  ) VALUES (
    NEW.auth_id,
    'interpretation_credit',
    TRUE,
    'WELCOME_BONUS',
    'PRODUCTION',
    'WELCOME_GRANT'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_user_created_grant_credit
  AFTER INSERT ON app_users
  FOR EACH ROW
  EXECUTE FUNCTION grant_welcome_credit();
```

### Anti-Patterns to Avoid
- **Building custom receipt validation:** StoreKit and Play Billing receipt validation is complex. Use RevenueCat.
- **Storing payment details in your DB:** Never store card numbers. Stripe handles PCI compliance.
- **Granting entitlements client-side:** Always verify purchases server-side via webhooks.
- **Testing purchases in Expo Go:** Expo Go uses mock APIs. Real testing needs development builds.
- **Multiple sources of truth for entitlements:** Use single system (RevenueCat or Stripe webhooks) to avoid sync issues.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Receipt validation | Custom StoreKit/Play Billing validation | RevenueCat SDK | Platform differences, certificate pinning, server verification |
| Subscription lifecycle | Custom renewal tracking | RevenueCat webhooks | Handles grace periods, billing retry, platform quirks |
| Payment UI | Custom card input form | Stripe Payment Element | PCI compliance, fraud detection, 100+ payment methods |
| Purchase restoration | Manual receipt lookup | `Purchases.restorePurchases()` | Apple requires restore mechanism |
| Webhook signature verification | Manual HMAC checking | `stripe.webhooks.constructEventAsync()` | Timing-safe comparison, replay protection |

**Key insight:** Payment systems have legal (PCI), security (fraud), and platform compliance (Apple/Google) requirements that make custom implementations risky and expensive to maintain.

## Common Pitfalls

### Pitfall 1: Consumable Credit Tracking Outside RevenueCat
**What goes wrong:** RevenueCat tracks that a consumable was *purchased* but cannot track if you've *granted* the credits or if they've been *used*.
**Why it happens:** RevenueCat's entitlement model is designed for subscriptions, not consumable inventory.
**How to avoid:**
- Track credits in your own `user_entitlements` table (already exists)
- Use `NON_RENEWING_PURCHASE` webhook to increment credits
- Decrement credits in your interpretation flow
- Treat RevenueCat as "payment notification" not "credit balance"
**Warning signs:** Users claim they paid but have no credits; credits appear multiple times.

### Pitfall 2: Expo Go vs Development Builds
**What goes wrong:** Purchases work in Expo Go (mock mode) but fail in production.
**Why it happens:** RevenueCat SDK detects Expo Go and enables mock mode automatically.
**How to avoid:**
- Use `npx expo install expo-dev-client`
- Create development build: `eas build --profile development`
- Test on real device with development build
**Warning signs:** All purchases succeed locally; real users get "invalid product" errors.

### Pitfall 3: Stripe Webhook Raw Body Parsing
**What goes wrong:** Webhook signature verification fails with "Invalid signature" error.
**Why it happens:** Next.js or framework parses JSON body before verification; signature is computed over raw bytes.
**How to avoid:**
```typescript
// Next.js App Router
export const config = { api: { bodyParser: false } }; // Disable for Pages Router

// For App Router, use request.text() not request.json()
const body = await request.text();
const event = stripe.webhooks.constructEvent(body, signature, secret);
```
**Warning signs:** Webhooks work with Stripe CLI but fail in production.

### Pitfall 4: User ID Not Passed to Checkout Session
**What goes wrong:** Payment succeeds but credits aren't granted because webhook can't identify user.
**Why it happens:** Forgot to include `metadata.user_id` or `client_reference_id` in checkout session creation.
**How to avoid:**
- Always pass authenticated user ID in `metadata` and `client_reference_id`
- Validate webhook handler extracts these fields
- Add logging to webhook to track user resolution
**Warning signs:** Successful payments in Stripe dashboard but no entitlements in database.

### Pitfall 5: Onboarding Redirect Loop
**What goes wrong:** User completes onboarding but keeps being redirected back to it.
**Why it happens:** `onboarding_completed` flag not updated, or client cache shows stale value.
**How to avoid:**
- Invalidate/refetch user query after onboarding completion
- Use optimistic update on completion mutation
- Ensure database trigger doesn't race with client query
**Warning signs:** Users stuck on onboarding; works after force-refresh.

### Pitfall 6: Apple US-Only External Payment Links
**What goes wrong:** App rejected because it shows external payment links to non-US users.
**Why it happens:** Epic v. Apple ruling only applies to US App Store.
**How to avoid:**
- Check user's store region before showing web payment options
- Only show RevenueCat Web Purchase Button to US users
- Non-US users must use native IAP only
**Warning signs:** App Store rejection citing payment policy violation.

## Code Examples

Verified patterns from official sources:

### RevenueCat Mobile Purchase Flow
```typescript
// Source: https://www.revenuecat.com/docs/getting-started/quickstart
import Purchases, { PurchasesOffering } from 'react-native-purchases';

async function purchaseInterpretation() {
  try {
    const offerings = await Purchases.getOfferings();
    const interpretationPackage = offerings.current?.availablePackages.find(
      pkg => pkg.identifier === '$rc_interpretation'
    );

    if (!interpretationPackage) {
      throw new Error('Product not found');
    }

    const { customerInfo } = await Purchases.purchasePackage(interpretationPackage);

    // Check entitlements
    if (customerInfo.entitlements.active['interpretation_credit']) {
      // Credit granted - webhook will also fire
      return true;
    }
  } catch (e) {
    if (e.userCancelled) {
      // User cancelled, not an error
      return false;
    }
    throw e;
  }
}
```

### Stripe Payment Element (Client Component)
```typescript
// Source: https://docs.stripe.com/sdks/stripejs-react
'use client';

import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

function CheckoutForm({ clientSecret }: { clientSecret: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/purchase/success`,
      },
    });

    if (error) {
      setError(error.message ?? 'Payment failed');
      setProcessing(false);
    }
    // On success, user is redirected to return_url
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <button disabled={!stripe || processing}>
        {processing ? 'Processing...' : 'Pay Now'}
      </button>
      {error && <div className="error">{error}</div>}
    </form>
  );
}

export function PurchasePage({ clientSecret }: { clientSecret: string }) {
  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CheckoutForm clientSecret={clientSecret} />
    </Elements>
  );
}
```

### Credit Consumption Check
```typescript
// packages/api-client/src/hooks/useEntitlements.ts - Extension
export function useConsumeCredit() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async () => {
      if (!user || !supabase) throw new Error('Not authenticated');

      // Find oldest unused credit
      const { data: credit, error: findError } = await supabase
        .from('user_entitlements')
        .select('id')
        .eq('user_auth_id', user.id)
        .eq('entitlement_id', 'interpretation_credit')
        .eq('is_active', true)
        .order('created_at', { ascending: true })
        .limit(1)
        .single();

      if (findError || !credit) {
        throw new Error('No credits available');
      }

      // Mark as consumed
      const { error: consumeError } = await supabase
        .from('user_entitlements')
        .update({ is_active: false, last_event_type: 'CONSUMED' })
        .eq('id', credit.id);

      if (consumeError) throw consumeError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entitlements'] });
    },
  });
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Payment Intents API only | Checkout Sessions API with Payment Element | 2024 | Single integration for payments, subscriptions, tax |
| Manual StoreKit/Play Billing | RevenueCat unified SDK | Ongoing | Cross-platform entitlements, receipt validation |
| Apple IAP required | US external payment links allowed | April 2025 | Can link to web checkout in US App Store apps |
| `expo-in-app-purchases` | `react-native-purchases` (RevenueCat) | 2024 | expo-iap deprecated, Google Play Billing v4 outdated |
| Expo Router redirects | Stack.Protected guard | SDK 53 (2025) | Declarative route protection, cleaner auth flows |

**Deprecated/outdated:**
- `expo-in-app-purchases`: Uses Play Billing v4, Google requires v5+. Not actively maintained.
- Payment Intents without Checkout Sessions: Still works but misses tax, shipping, discount features.
- `react-native-iap` without backend: Works but you must build entire entitlement system.

## Open Questions

Things that couldn't be fully resolved:

1. **RevenueCat Web Billing vs Direct Stripe**
   - What we know: RevenueCat Web Billing routes through existing webhook, provides unified entitlements
   - What's unclear: Maturity level, whether it handles one-time purchases well (designed for subscriptions)
   - Recommendation: Start with direct Stripe for web (more control), consider RC Web Billing for future unification

2. **Credits as Multiple Rows vs Single Counter**
   - What we know: Current schema uses `(user_auth_id, entitlement_id)` UNIQUE constraint - supports one credit at a time
   - What's unclear: Do we need multiple credits? How to handle bulk purchases?
   - Recommendation: Modify to allow multiple credits per user (remove UNIQUE, add consumed_at nullable column)

3. **Paywall Timing in Onboarding**
   - What we know: 80% of conversions happen on first paywall; free trial reduces friction
   - What's unclear: Should paywall appear immediately after school selection, or after using free credit?
   - Recommendation: Show paywall after free credit is used (value-first), not during onboarding

4. **Expo SDK 53 Requirement for Stack.Protected**
   - What we know: Project uses Expo SDK 50; Stack.Protected requires SDK 53+
   - What's unclear: Whether to upgrade or use redirect-based authentication pattern
   - Recommendation: Use redirect pattern (existing code style) unless SDK upgrade is planned

## Sources

### Primary (HIGH confidence)
- [RevenueCat Expo Installation](https://www.revenuecat.com/docs/getting-started/installation/expo) - Development build requirements, configuration
- [RevenueCat Non-Subscription Purchases](https://www.revenuecat.com/docs/platform-resources/non-subscriptions) - Consumable tracking limitations
- [Stripe Checkout Sessions API](https://docs.stripe.com/payments/quickstart-checkout-sessions) - Implementation patterns
- [Stripe React SDK](https://docs.stripe.com/sdks/stripejs-react) - Payment Element integration
- [Stripe Metadata](https://docs.stripe.com/metadata) - User ID tracking in webhooks
- [Supabase Edge Functions Stripe Webhooks](https://supabase.com/docs/guides/functions/examples/stripe-webhooks) - Webhook handler pattern
- [Expo Router Protected Routes](https://docs.expo.dev/router/advanced/protected/) - Guard-based routing (SDK 53+)

### Secondary (MEDIUM confidence)
- [RevenueCat Web Billing Overview](https://www.revenuecat.com/docs/web/web-billing/overview) - Unified web/mobile entitlements
- [Stripe Payment Element Next.js Integration](https://blog.stackademic.com/integrating-stripe-payment-elements-with-next-js-14-app-router-webhooks-typescript-4d6eb7710c40) - App Router patterns
- [Mobile Paywall Best Practices](https://www.revenuecat.com/blog/growth/guide-to-mobile-paywalls-subscription-apps/) - Conversion optimization

### Tertiary (LOW confidence)
- Epic v. Apple external payment ruling (April 2025) - US-only, subject to change
- Expo SDK 53 Stack.Protected availability - Based on docs, not verified against SDK 50

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official documentation, established libraries
- Architecture: MEDIUM - Patterns adapted from docs, not project-specific verified
- Pitfalls: HIGH - Common issues documented across multiple sources
- Consumable credits: MEDIUM - RevenueCat docs confirm limitation, solution is custom

**Research date:** 2026-01-23
**Valid until:** 2026-02-23 (30 days - payment APIs relatively stable)
