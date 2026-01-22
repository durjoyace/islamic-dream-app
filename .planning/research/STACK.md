# Technology Stack: Payments & Premium Features

**Project:** Islamic Dream Interpretation Platform (Premium Milestone)
**Researched:** 2026-01-22
**Focus:** Payments, subscriptions, premium feature gating, referral systems
**Overall Confidence:** HIGH

---

## Executive Summary

For a Calm/Headspace-quality Islamic dream interpretation app with pay-per-interpretation and premium scholar review, the optimal 2026 stack combines:

- **RevenueCat** for mobile IAP (iOS/Android) with unified entitlement management
- **Stripe** for web payments and one-time purchases (Apple Pay web)
- **RevenueCat Web Billing** to unify web+mobile subscriptions
- **Supabase** (existing) for entitlement storage and feature gating

This stack minimizes platform fees (2.9% vs 30%), provides cross-platform entitlement sync, and leverages your existing Supabase infrastructure.

---

## Recommended Stack

### Payment Processing

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| **RevenueCat SDK** | 9.7.1+ | Mobile IAP (iOS/Android subscriptions, consumables) | HIGH |
| **RevenueCat Web Billing** | Latest | Web subscriptions unified with mobile | HIGH |
| **Stripe** | API 2025-12 | Web one-time payments, Apple Pay on web | HIGH |
| **@stripe/stripe-react-native** | 0.57.3 | Stripe integration for specific mobile flows | MEDIUM |

### Why This Combination

**RevenueCat handles the hard parts:**
- Receipt validation (you don't build this yourself)
- Cross-platform entitlement sync (user subscribes on web, unlocks on mobile)
- Subscription analytics and churn prevention
- Handles Apple/Google IAP complexity automatically

**Stripe handles web-specific needs:**
- Apple Pay on web (RevenueCat Web Billing uses Stripe underneath)
- One-time scholar review payments (consumables)
- Lower fees: 2.9% + 30c vs. 15-30% app store fees

**Key 2025/2026 Policy Change:**
As of May 2025, iOS apps can link to external web checkout for US users without Apple's 30% cut. RevenueCat Web Billing enables this pattern. For non-US users, you must still use native IAP.

### Feature Gating & Entitlements

| Technology | Version | Purpose | Confidence |
|------------|---------|---------|------------|
| **Supabase** | Existing | Entitlement storage, user tiers, feature flags | HIGH |
| **Supabase Edge Functions** | Existing | Stripe/RevenueCat webhook handling | HIGH |
| **Supabase RLS** | Existing | Row-level security for premium content | HIGH |

**Pattern:** RevenueCat/Stripe webhooks -> Supabase Edge Functions -> Update `entitlements` table -> RLS policies enforce access

### Animation & Premium UI

| Library | Version | Purpose | Confidence |
|---------|---------|---------|------------|
| **React Native Reanimated** | 3.x | High-performance animations (runs on native thread) | HIGH |
| **Lottie for React Native** | 6.x | Premium animations for loading, success states | HIGH |
| **Moti** | 0.29+ | Simplified animation API built on Reanimated | MEDIUM |

---

## Payment Architecture

### Payment Types for Dream Interpretation App

| Payment Type | Implementation | Platform | Notes |
|--------------|----------------|----------|-------|
| **Monthly Subscription** | RevenueCat | iOS/Android/Web | Unlimited basic interpretations |
| **Annual Subscription** | RevenueCat | iOS/Android/Web | Discounted rate |
| **Pay-per-interpretation** | RevenueCat Consumables (mobile), Stripe (web) | All | Single interpretation credits |
| **Scholar Review Add-on** | RevenueCat Consumables (mobile), Stripe (web) | All | One-time purchase per dream |

### Mobile Implementation (RevenueCat)

```typescript
// react-native-purchases integration
import Purchases from 'react-native-purchases';

// Initialize (once at app startup)
Purchases.configure({ apiKey: 'your_revenuecat_api_key' });

// Check entitlements
const customerInfo = await Purchases.getCustomerInfo();
const hasPremium = customerInfo.entitlements.active['premium'];

// Purchase subscription
const offerings = await Purchases.getOfferings();
await Purchases.purchasePackage(offerings.current.annual);

// Purchase consumable (scholar review)
await Purchases.purchasePackage(offerings.current.scholarReview);
```

### Web Implementation (RevenueCat Web Billing + Stripe)

```typescript
// RevenueCat Web SDK for subscriptions
import { Purchases } from '@revenuecat/purchases-js';

const purchases = Purchases.configure('your_api_key', 'user_id');
const offerings = await purchases.getOfferings();
await purchases.purchase(offerings.current.annual);

// Stripe for one-time Apple Pay (web)
// Use Stripe Payment Element or Checkout for scholar review
```

---

## Entitlement Schema (Supabase)

```sql
-- User entitlements table
CREATE TABLE entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  entitlement_type TEXT NOT NULL, -- 'premium', 'interpretation_credits', 'scholar_review'
  is_active BOOLEAN DEFAULT true,
  quantity INTEGER DEFAULT 0, -- for credits/consumables
  source TEXT NOT NULL, -- 'revenuecat', 'stripe', 'referral'
  external_id TEXT, -- RevenueCat/Stripe subscription ID
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS policy: users can only see their own entitlements
CREATE POLICY "Users can view own entitlements"
  ON entitlements FOR SELECT
  USING (auth.uid() = user_id);

-- Feature gating function
CREATE OR REPLACE FUNCTION check_entitlement(
  p_user_id UUID,
  p_entitlement_type TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM entitlements
    WHERE user_id = p_user_id
    AND entitlement_type = p_entitlement_type
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## Referral System

### Recommended Approach

Build custom referral system in Supabase (not external service) because:
1. Your entitlement logic is already in Supabase
2. Referral rewards = entitlement grants (same system)
3. Lower complexity than integrating another service
4. Full control over referral rules

### Referral Schema

```sql
-- Referral codes
CREATE TABLE referral_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  code TEXT UNIQUE NOT NULL,
  uses_count INTEGER DEFAULT 0,
  max_uses INTEGER DEFAULT 10,
  reward_type TEXT DEFAULT 'credits', -- 'credits', 'premium_days'
  reward_amount INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Referral redemptions
CREATE TABLE referral_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID REFERENCES auth.users(id) NOT NULL,
  referred_id UUID REFERENCES auth.users(id) NOT NULL,
  referral_code_id UUID REFERENCES referral_codes(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(referred_id) -- User can only be referred once
);

-- Function to process referral (grants rewards to both parties)
CREATE OR REPLACE FUNCTION process_referral(
  p_referral_code TEXT,
  p_referred_user_id UUID
) RETURNS BOOLEAN AS $$
-- Implementation grants entitlements to both users
$$ LANGUAGE plpgsql;
```

### Best Practices (2025 Research)

- **Double-sided rewards**: Reward both referrer AND referred (more effective)
- **Tiered rewards**: Escalating rewards for more referrals
- **Prominent placement**: "Invite Friends" button visible, not buried in settings
- **Simple structure**: User can explain it without thinking

---

## Webhook Architecture

### RevenueCat Webhooks -> Supabase

```typescript
// Supabase Edge Function: handle-revenuecat-webhook
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from '@supabase/supabase-js';

serve(async (req) => {
  const payload = await req.json();
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  switch (payload.event.type) {
    case 'INITIAL_PURCHASE':
    case 'RENEWAL':
      await supabase.from('entitlements').upsert({
        user_id: payload.event.app_user_id,
        entitlement_type: 'premium',
        is_active: true,
        source: 'revenuecat',
        external_id: payload.event.transaction_id,
        expires_at: payload.event.expiration_at_ms
          ? new Date(payload.event.expiration_at_ms)
          : null
      });
      break;
    case 'CANCELLATION':
    case 'EXPIRATION':
      await supabase.from('entitlements')
        .update({ is_active: false })
        .eq('external_id', payload.event.transaction_id);
      break;
  }

  return new Response('OK', { status: 200 });
});
```

---

## Installation

### Mobile (Expo/React Native)

```bash
# RevenueCat for IAP
npx expo install react-native-purchases

# Stripe for specific payment flows (optional)
npx expo install @stripe/stripe-react-native

# Animation libraries for premium UI
npx expo install react-native-reanimated
npx expo install lottie-react-native
npm install moti
```

### Web (Next.js)

```bash
# RevenueCat Web SDK
npm install @revenuecat/purchases-js

# Stripe for web payments
npm install @stripe/stripe-js @stripe/react-stripe-js
```

### Configuration

```typescript
// expo config plugin for RevenueCat
// app.json or app.config.js
{
  "expo": {
    "plugins": [
      ["react-native-purchases", {
        "ios": { "usesStoreKit2": true }
      }]
    ]
  }
}
```

---

## Alternatives Considered

| Recommended | Alternative | Why Not Alternative |
|-------------|-------------|---------------------|
| **RevenueCat** | react-native-iap | react-native-iap requires building your own receipt validation backend, subscription management, and analytics. RevenueCat handles all of this. Saves 100+ hours of development. |
| **RevenueCat** | expo-in-app-purchases | **DEPRECATED** as of August 2023. Will be removed in future SDK. Do not use. |
| **RevenueCat Web Billing** | Stripe-only web | RevenueCat Web Billing provides unified entitlements across platforms. Pure Stripe requires building cross-platform sync yourself. |
| **Supabase entitlements** | LaunchDarkly | Overkill for this use case. LaunchDarkly is for feature flags/experiments, not subscription entitlements. Supabase already handles your data. |
| **Custom referral** | Viral Loops/ReferralCandy | External services add complexity and cost. Your referral logic is simple (grant credits). Build in Supabase. |
| **Stripe Checkout** | Stripe Elements | For web subscriptions via RevenueCat, you don't need either. For one-time scholar reviews, Checkout is simpler than Elements unless you need deep customization. |

---

## What NOT to Use

### DO NOT USE: expo-in-app-purchases
**Status:** Deprecated August 2023, will be removed
**Why:** Development paused in June 2022. Use RevenueCat instead.

### DO NOT USE: react-native-iap without backend
**Why:** No receipt validation = users can get free subscriptions via modified receipts. You MUST validate purchases server-side. RevenueCat does this for you.

### DO NOT USE: Direct Apple/Google IAP APIs
**Why:** Massive complexity. StoreKit 2 and Google Play Billing have different APIs, edge cases, and subscription states. RevenueCat abstracts this.

### DO NOT USE: Stripe for mobile subscriptions (iOS non-US)
**Why:** Apple still requires IAP for digital goods outside US. Using Stripe for non-US mobile subscriptions violates App Store rules and risks rejection.

### AVOID: Building your own receipt validation
**Why:** Receipt validation is notoriously complex. Apple's receipts require server-side validation, handling 21007 errors, and managing sandbox vs production. Google's requires verifying purchase tokens against their API. RevenueCat handles all edge cases.

---

## Fee Comparison

| Payment Method | Platform Fee | Processing Fee | Total |
|----------------|--------------|----------------|-------|
| Apple IAP (Year 1) | 30% | Included | 30% |
| Apple IAP (Year 2+) | 15% | Included | 15% |
| Google Play (first $1M) | 15% | Included | 15% |
| RevenueCat Web Billing | 0% | 2.9% + 30c (Stripe) | ~3% |
| Direct Stripe (web) | 0% | 2.9% + 30c | ~3% |

**Recommendation:** For US users, promote web subscription option (via Web Billing) for significant fee savings. For non-US users, use native IAP.

---

## RevenueCat Pricing (2026)

| Tier | MTR | RevenueCat Fee |
|------|-----|----------------|
| Free | < $2,500/month | $0 |
| Starter | < $10,000/month | $0 |
| Grow | < $25,000/month | 1% |
| Pro | > $25,000/month | Custom |

**For early-stage app:** Free until $25K MTR. Very reasonable.

---

## Sources

### Payment Infrastructure
- [RevenueCat React Native SDK (GitHub)](https://github.com/RevenueCat/react-native-purchases) - Version 9.7.1 (January 2026)
- [Stripe React Native SDK (GitHub)](https://github.com/stripe/stripe-react-native/releases) - Version 0.57.3 (January 2026)
- [RevenueCat Web Billing Documentation](https://www.revenuecat.com/docs/web/web-billing/overview)
- [RevenueCat Stripe Integration](https://www.revenuecat.com/docs/web/integrations/stripe)
- [Stripe Payment Element Best Practices](https://docs.stripe.com/payments/payment-element/best-practices)

### Policy Changes
- [Adapty: Stripe for In-App Purchases in 2026](https://adapty.io/blog/can-you-use-stripe-for-in-app-purchases/) - May 2025 Apple policy update
- [Stripe: Building for App Monetization](https://stripe.com/blog/building-for-the-next-wave-of-app-monetization)

### Feature Gating
- [Orb: Feature Gating (2025)](https://www.withorb.com/blog/feature-gating)
- [MakerKit: Subscription Entitlements with Supabase](https://makerkit.dev/docs/next-supabase-turbo/recipes/subscription-entitlements)

### Referral Systems
- [RevenueCat: How to Build a Referral Program](https://www.revenuecat.com/blog/growth/how-to-build-a-referral-program-for-mobile-apps/)
- [Viral Loops: Referral Program in Mobile Apps](https://viral-loops.com/blog/referral-program-in-a-mobile-app/)

### Animation & UI
- [F22 Labs: React Native Animation Libraries 2025](https://www.f22labs.com/blogs/9-best-react-native-animation-libraries/)
- [LogRocket: React Native UI Libraries 2026](https://blog.logrocket.com/best-react-native-ui-component-libraries/)

### Supabase Integration
- [Supabase: Stripe Webhooks with Edge Functions](https://supabase.com/docs/guides/functions/examples/stripe-webhooks)
- [Supabase: stripe-sync-engine (GitHub)](https://github.com/supabase/stripe-sync-engine)

### Deprecated Technology
- [Expo: In-App Purchases Guide](https://docs.expo.dev/guides/in-app-purchases/) - Confirms expo-in-app-purchases deprecation
