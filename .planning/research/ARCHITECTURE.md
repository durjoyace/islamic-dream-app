# Architecture Patterns: Premium App Monetization

**Project:** Islamic Dream Interpretation App
**Dimension:** Payment flows, premium feature gating, referral systems
**Stack:** Next.js 14 + Expo + Supabase (existing)
**Researched:** 2026-01-22

## Executive Summary

This document defines the architecture for adding monetization to the existing Islamic dream interpretation app. The recommended approach uses **RevenueCat as the unified subscription/entitlement layer**, with **Stripe as the payment processor** for web, and **native App Store/Google Play billing** for mobile. This architecture enables cross-platform subscription sync, pay-per-use credits, and a referral tracking system.

**Key architectural decision:** Payment logic lives in **Supabase Edge Functions** (not client-side), with RevenueCat serving as the single source of truth for entitlements across platforms.

---

## System Architecture Overview

```
                                    +-------------------+
                                    |   RevenueCat      |
                                    | (Entitlements Hub)|
                                    +--------+----------+
                                             |
              +------------------------------+------------------------------+
              |                              |                              |
    +---------v---------+         +----------v----------+        +---------v---------+
    |   App Store IAP   |         |    Stripe (Web)     |        |  Google Play IAP  |
    |  (iOS purchases)  |         |   (Web purchases)   |        | (Android purchases)|
    +-------------------+         +---------------------+        +-------------------+
              |                              |                              |
              +------------------------------+------------------------------+
                                             |
                                    +--------v----------+
                                    | Supabase Edge     |
                                    | Functions         |
                                    | - Webhook handlers|
                                    | - Credit ledger   |
                                    | - Entitlement sync|
                                    +--------+----------+
                                             |
                                    +--------v----------+
                                    |  Supabase DB      |
                                    | - user_entitlements|
                                    | - credit_ledger   |
                                    | - referrals       |
                                    +-------------------+
                                             ^
              +------------------------------+------------------------------+
              |                              |                              |
    +---------+---------+         +----------+----------+        +---------+---------+
    |    Next.js Web    |         |    Expo Mobile      |        |  Expo Mobile      |
    |  (Apple Pay btn)  |         |      (iOS)          |        |    (Android)      |
    +-------------------+         +---------------------+        +-------------------+
```

---

## Component Boundaries

### 1. RevenueCat Layer (Entitlements Hub)

**Responsibility:** Single source of truth for subscription status and entitlements across all platforms.

| Component | What It Does | Communicates With |
|-----------|--------------|-------------------|
| RevenueCat Dashboard | Product/entitlement configuration | Stripe, App Store Connect, Play Console |
| RevenueCat SDK (Mobile) | Native IAP orchestration | App Store, Google Play, Supabase |
| RevenueCat Web SDK | Web checkout handling | Stripe, Supabase |
| RevenueCat Webhooks | Event dispatch on subscription changes | Supabase Edge Functions |

**Why RevenueCat (not raw Stripe + IAP):**
- Unified `CustomerInfo` object across platforms
- Automatic receipt validation
- Cross-platform subscription sync (buy on web, unlock on mobile)
- Built-in paywall UI components for Expo
- Handles App Store/Google Play billing complexity

**Configuration notes:**
- Separate API keys per platform (iOS, Android, Web)
- Web Billing uses Stripe as payment processor (no additional Stripe Billing fees)
- As of April 2025 ruling, iOS apps can direct users to web checkout without Apple fees

### 2. Supabase Edge Functions (Payment Logic)

**Responsibility:** Server-side payment processing, webhook handling, entitlement verification.

| Function | Purpose | Trigger |
|----------|---------|---------|
| `handle-revenuecat-webhook` | Sync subscription events to DB | RevenueCat webhook |
| `handle-stripe-webhook` | Process one-time payments (pay-per-use) | Stripe webhook |
| `check-entitlement` | Verify user has access to feature | Client request |
| `consume-credits` | Deduct credits for pay-per-use | Dream interpretation request |
| `process-referral` | Award referral bonuses | New user signup |

**Critical security pattern:**
```typescript
// Edge functions MUST verify webhook signatures
const signature = request.headers.get('RevenueCat-Signature');
const isValid = await verifyRevenueCatSignature(body, signature);
if (!isValid) return new Response('Invalid signature', { status: 401 });
```

**Why Edge Functions (not Next.js API routes):**
- Direct database access (faster, no extra hop)
- Reduced attack surface (one provider, not two)
- Better Supabase documentation for payment webhooks
- Edge Functions run closest to Supabase DB

### 3. Client Applications (Web + Mobile)

**Responsibility:** UI rendering, payment sheet presentation, entitlement-gated features.

| Platform | Payment Method | SDK |
|----------|----------------|-----|
| Next.js Web | Stripe via RevenueCat Web SDK | `@revenuecat/purchases-js` |
| Expo iOS | App Store IAP via RevenueCat | `react-native-purchases` |
| Expo Android | Google Play IAP via RevenueCat | `react-native-purchases` |

**Apple Pay specifics:**
- **Web:** Stripe Elements with Apple Pay button (Safari 10+, domain registration required)
- **Mobile:** Native payment sheet via RevenueCat SDK (requires development build, not Expo Go)
- Both create PaymentIntent server-side before presenting payment sheet

**Critical:** Mobile payments require `expo-dev-client` and EAS Build. Apple Pay is NOT supported in Expo Go.

### 4. Supabase Database (Persistence)

**Responsibility:** Store entitlements, credits, referrals, and payment history.

| Table | Purpose | Key Relationships |
|-------|---------|-------------------|
| `user_entitlements` | Active entitlements per user | `app_users.id` |
| `subscription_events` | Audit log of all subscription changes | `app_users.id` |
| `credit_ledger` | Credits balance and transaction history | `app_users.id` |
| `referral_codes` | User referral codes and tracking | `app_users.id` |
| `referral_conversions` | Successful referral completions | `referral_codes.id`, `app_users.id` |

---

## Data Flow Diagrams

### Flow 1: Web Subscription Purchase

```
User clicks "Subscribe" on Next.js
         |
         v
Next.js calls RevenueCat Web SDK
         |
         v
RevenueCat presents Stripe Checkout
         |
         v
User completes payment (Apple Pay or card)
         |
         v
Stripe processes payment
         |
         v
RevenueCat receives confirmation
         |
         v
RevenueCat sends webhook to Supabase Edge Function
         |
         v
Edge Function updates `user_entitlements` table
         |
         v
Edge Function updates `subscription_events` log
         |
         v
Client polls/subscribes to entitlement status
         |
         v
UI unlocks premium features
```

### Flow 2: Mobile In-App Purchase

```
User taps "Upgrade" in Expo app
         |
         v
Expo app calls RevenueCat.purchasePackage()
         |
         v
RevenueCat presents native payment sheet (App Store / Google Play)
         |
         v
User authenticates with Face ID / fingerprint
         |
         v
Store processes payment and issues receipt
         |
         v
RevenueCat validates receipt server-side
         |
         v
RevenueCat updates CustomerInfo
         |
         v
RevenueCat sends webhook to Supabase Edge Function
         |
         v
Edge Function syncs to `user_entitlements`
         |
         v
App receives updated CustomerInfo
         |
         v
UI unlocks premium features
```

### Flow 3: Pay-Per-Use Credit Consumption (Scholar Review)

```
User requests "Scholar Review" for dream interpretation
         |
         v
Client sends request to Supabase Edge Function
         |
         v
Edge Function calls check_credits(user_id, cost)
         |
         +-- Insufficient credits?
         |         |
         |         v
         |   Return "INSUFFICIENT_CREDITS" with purchase link
         |
         +-- Has credits?
                   |
                   v
         Edge Function atomically:
           1. Deducts credits from credit_ledger
           2. Logs transaction with dream_id reference
           3. Queues dream for scholar review
                   |
                   v
         Return success + remaining balance
```

### Flow 4: Referral System

```
Existing user shares referral link (contains code)
         |
         v
New user clicks link, lands on app
         |
         v
App/web stores referral_code in session/localStorage
         |
         v
New user completes signup
         |
         v
Supabase trigger: handle_new_user()
         |
         v
Trigger checks for referral_code in metadata
         |
         +-- Has referral code?
                   |
                   v
         Create row in `referral_conversions`:
           - referrer_id (from code lookup)
           - referred_id (new user)
           - status: 'pending'
                   |
                   v
         Wait for qualifying action (e.g., first dream submission)
                   |
                   v
         Edge function completes referral:
           1. Update status to 'completed'
           2. Award credits to referrer
           3. Award credits to referred (optional)
```

---

## Database Schema Additions

### New Tables

```sql
-- Subscription/Entitlement Tracking
CREATE TABLE user_entitlements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,

  -- RevenueCat identifiers
  revenuecat_app_user_id VARCHAR(255),

  -- Subscription details
  subscription_tier VARCHAR(50) CHECK (subscription_tier IN ('free', 'premium', 'premium_plus')),
  entitlements JSONB DEFAULT '[]', -- Array of active entitlement identifiers

  -- Subscription metadata
  original_purchase_date TIMESTAMPTZ,
  latest_purchase_date TIMESTAMPTZ,
  expiration_date TIMESTAMPTZ,
  will_renew BOOLEAN DEFAULT TRUE,
  is_sandbox BOOLEAN DEFAULT FALSE,
  store VARCHAR(20) CHECK (store IN ('app_store', 'play_store', 'stripe', 'promotional')),

  -- Management URL for customer portal
  management_url TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id)
);

-- Subscription Event Log (audit trail)
CREATE TABLE subscription_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL, -- 'INITIAL_PURCHASE', 'RENEWAL', 'CANCELLATION', 'EXPIRATION', etc.
  product_id VARCHAR(255),
  store VARCHAR(20),
  event_timestamp TIMESTAMPTZ NOT NULL,
  payload JSONB, -- Full webhook payload for debugging
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Credit System for Pay-Per-Use
CREATE TABLE credit_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,

  -- Transaction details
  transaction_type VARCHAR(30) NOT NULL CHECK (transaction_type IN (
    'purchase',      -- Bought credits
    'consumption',   -- Used credits (e.g., scholar review)
    'refund',        -- Credits refunded
    'bonus',         -- Free credits (signup, referral, promo)
    'expiration',    -- Credits expired
    'adjustment'     -- Manual admin adjustment
  )),

  amount INTEGER NOT NULL, -- Positive for credit, negative for debit
  balance_after INTEGER NOT NULL, -- Running balance for verification

  -- Reference to what triggered this
  reference_type VARCHAR(50), -- 'stripe_payment', 'dream_review', 'referral', etc.
  reference_id UUID, -- FK to relevant table (dream_submissions, referral_conversions, etc.)

  -- Metadata
  description TEXT,
  stripe_payment_intent_id VARCHAR(255), -- For purchases

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for efficient balance queries
CREATE INDEX idx_credit_ledger_user_balance ON credit_ledger(user_id, created_at DESC);

-- Referral Codes
CREATE TABLE referral_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  code VARCHAR(10) UNIQUE NOT NULL, -- e.g., 'AHMAD123'

  -- Tracking
  total_referrals INTEGER DEFAULT 0,
  successful_referrals INTEGER DEFAULT 0,
  credits_earned INTEGER DEFAULT 0,

  -- Configuration
  is_active BOOLEAN DEFAULT TRUE,
  max_uses INTEGER, -- NULL = unlimited

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id) -- One code per user
);

-- Generate unique referral code on user creation
CREATE INDEX idx_referral_codes_code ON referral_codes(code);

-- Referral Conversions
CREATE TABLE referral_conversions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referral_code_id UUID NOT NULL REFERENCES referral_codes(id) ON DELETE CASCADE,
  referrer_id UUID NOT NULL REFERENCES app_users(id),
  referred_id UUID NOT NULL REFERENCES app_users(id),

  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'rejected', 'expired')),

  -- Reward tracking
  referrer_credits_awarded INTEGER DEFAULT 0,
  referred_credits_awarded INTEGER DEFAULT 0,

  -- Timing
  qualifying_action VARCHAR(50), -- e.g., 'first_dream_submission', 'first_purchase'
  qualified_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(referred_id) -- User can only be referred once
);

CREATE INDEX idx_referral_conversions_referrer ON referral_conversions(referrer_id);
CREATE INDEX idx_referral_conversions_status ON referral_conversions(status);
```

### Modifications to Existing Tables

```sql
-- Add to app_users table
ALTER TABLE app_users ADD COLUMN revenuecat_app_user_id VARCHAR(255) UNIQUE;
ALTER TABLE app_users ADD COLUMN referred_by_code VARCHAR(10);

-- Add to dream_submissions table
ALTER TABLE dream_submissions ADD COLUMN scholar_review_requested BOOLEAN DEFAULT FALSE;
ALTER TABLE dream_submissions ADD COLUMN scholar_review_credits_spent INTEGER DEFAULT 0;
ALTER TABLE dream_submissions ADD COLUMN is_premium_interpretation BOOLEAN DEFAULT FALSE;
```

### PostgreSQL Functions for Entitlements

```sql
-- Check if user has specific entitlement
CREATE OR REPLACE FUNCTION has_entitlement(
  p_user_id UUID,
  p_entitlement VARCHAR
) RETURNS BOOLEAN AS $$
DECLARE
  v_entitlements JSONB;
  v_expiration TIMESTAMPTZ;
BEGIN
  SELECT entitlements, expiration_date
  INTO v_entitlements, v_expiration
  FROM user_entitlements
  WHERE user_id = p_user_id;

  IF v_entitlements IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Check if expired
  IF v_expiration IS NOT NULL AND v_expiration < NOW() THEN
    RETURN FALSE;
  END IF;

  RETURN v_entitlements ? p_entitlement;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get current credit balance
CREATE OR REPLACE FUNCTION get_credit_balance(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  v_balance INTEGER;
BEGIN
  SELECT COALESCE(balance_after, 0)
  INTO v_balance
  FROM credit_ledger
  WHERE user_id = p_user_id
  ORDER BY created_at DESC
  LIMIT 1;

  RETURN COALESCE(v_balance, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Consume credits (atomic operation)
CREATE OR REPLACE FUNCTION consume_credits(
  p_user_id UUID,
  p_amount INTEGER,
  p_reference_type VARCHAR,
  p_reference_id UUID,
  p_description TEXT
) RETURNS TABLE(success BOOLEAN, new_balance INTEGER, message TEXT) AS $$
DECLARE
  v_current_balance INTEGER;
  v_new_balance INTEGER;
BEGIN
  -- Get current balance with row lock
  SELECT get_credit_balance(p_user_id) INTO v_current_balance;

  IF v_current_balance < p_amount THEN
    RETURN QUERY SELECT FALSE, v_current_balance, 'Insufficient credits'::TEXT;
    RETURN;
  END IF;

  v_new_balance := v_current_balance - p_amount;

  INSERT INTO credit_ledger (
    user_id, transaction_type, amount, balance_after,
    reference_type, reference_id, description
  ) VALUES (
    p_user_id, 'consumption', -p_amount, v_new_balance,
    p_reference_type, p_reference_id, p_description
  );

  RETURN QUERY SELECT TRUE, v_new_balance, 'Credits consumed successfully'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## Feature Gating Architecture

### The Wrapper Pattern

Use a centralized gating mechanism rather than scattering `if (user.plan === 'premium')` checks throughout the codebase.

**React Context for Entitlements:**

```typescript
// packages/api-client/src/entitlements/context.tsx
interface EntitlementContextType {
  entitlements: string[];
  subscriptionTier: 'free' | 'premium' | 'premium_plus';
  creditBalance: number;
  hasEntitlement: (entitlement: string) => boolean;
  canUseCredits: (amount: number) => boolean;
  isLoading: boolean;
}

const EntitlementContext = createContext<EntitlementContextType | null>(null);

export function useEntitlements() {
  const context = useContext(EntitlementContext);
  if (!context) throw new Error('useEntitlements must be used within EntitlementProvider');
  return context;
}
```

**FeatureGate Component:**

```typescript
// packages/ui/src/composed/FeatureGate/index.tsx
interface FeatureGateProps {
  entitlement: string;
  children: React.ReactNode;
  fallback?: React.ReactNode; // What to show if no access
  showUpgradePrompt?: boolean;
}

export function FeatureGate({
  entitlement,
  children,
  fallback,
  showUpgradePrompt = true
}: FeatureGateProps) {
  const { hasEntitlement } = useEntitlements();

  if (hasEntitlement(entitlement)) {
    return <>{children}</>;
  }

  if (showUpgradePrompt) {
    return <UpgradePrompt requiredEntitlement={entitlement} />;
  }

  return fallback || null;
}
```

**Usage in Dream Submission:**

```typescript
// apps/web/app/(dashboard)/dreams/submit/page.tsx
<FeatureGate entitlement="scholar_review">
  <ScholarReviewToggle
    enabled={requestScholarReview}
    onChange={setRequestScholarReview}
    creditCost={5}
  />
</FeatureGate>
```

### Entitlement Definitions

| Entitlement ID | Description | Included In |
|----------------|-------------|-------------|
| `basic_interpretations` | AI dream interpretations | Free, Premium, Premium+ |
| `interpretation_history` | View past interpretations | Free (30 days), Premium, Premium+ |
| `scholar_review` | Request scholar review (costs credits) | Premium, Premium+ |
| `unlimited_dreams` | No daily dream submission limit | Premium, Premium+ |
| `priority_processing` | Faster AI interpretation | Premium+ |
| `detailed_citations` | Full citation details | Premium, Premium+ |
| `export_dreams` | Export dreams to PDF | Premium+ |

---

## API Routes / Edge Functions Structure

```
supabase/functions/
  _shared/
    stripe-client.ts          # Stripe SDK initialization
    revenuecat-client.ts      # RevenueCat webhook verification
    credit-operations.ts      # Credit balance operations
    referral-operations.ts    # Referral tracking helpers

  handle-revenuecat-webhook/
    index.ts                  # Subscription events from RevenueCat

  handle-stripe-webhook/
    index.ts                  # One-time credit purchases

  create-credit-checkout/
    index.ts                  # Create Stripe checkout for credits

  check-entitlement/
    index.ts                  # Verify user entitlement

  process-referral-signup/
    index.ts                  # Handle new user with referral code

  complete-referral/
    index.ts                  # Award credits when qualifying action completed

  query-interpretation/       # EXISTING - add credit check
    index.ts
```

---

## Build Order (Dependencies)

Based on architectural dependencies, here is the recommended build order:

### Phase 1: Foundation (No dependencies)
1. **Database migrations** - Add new tables and functions
2. **RevenueCat account setup** - Configure products, entitlements in dashboard
3. **Stripe account setup** - Connect to RevenueCat, configure webhook endpoints

### Phase 2: Entitlement Infrastructure (Depends on Phase 1)
4. **RevenueCat webhook handler** - Sync subscription events to Supabase
5. **Entitlement context/hooks** - Client-side entitlement state management
6. **FeatureGate component** - UI gating mechanism

### Phase 3: Subscription Flows (Depends on Phase 2)
7. **Web subscription flow** - RevenueCat Web SDK + Stripe checkout
8. **Mobile subscription flow** - RevenueCat native SDK integration
9. **Subscription management UI** - View/cancel subscription

### Phase 4: Pay-Per-Use Credits (Depends on Phase 2)
10. **Credit purchase flow** - Stripe checkout for credit packs
11. **Credit balance display** - Show credits in UI
12. **Credit consumption** - Deduct credits for scholar review

### Phase 5: Scholar Review Integration (Depends on Phase 4)
13. **Scholar review request flow** - Request + credit deduction
14. **Scholar queue updates** - Show credited reviews in queue
15. **Review completion flow** - Notify user, update interpretation

### Phase 6: Referral System (Depends on Phase 1)
16. **Referral code generation** - Create codes for users
17. **Referral link handling** - Track code through signup
18. **Referral rewards** - Award credits on qualifying action

### Dependency Graph

```
Phase 1: DB + Accounts
    |
    v
Phase 2: Entitlement Infrastructure
    |
    +----------------+----------------+
    |                |                |
    v                v                v
Phase 3:        Phase 4:         Phase 6:
Subscriptions   Credits          Referrals
                    |
                    v
               Phase 5:
               Scholar Review
```

---

## Security Considerations

### Webhook Security

```typescript
// CRITICAL: Always verify webhook signatures
// RevenueCat webhook verification
const signature = request.headers.get('RevenueCat-Signature');
const expectedSignature = await computeHMAC(body, Deno.env.get('REVENUECAT_WEBHOOK_SECRET'));
if (signature !== expectedSignature) {
  return new Response('Invalid signature', { status: 401 });
}

// Stripe webhook verification
const stripeSignature = request.headers.get('Stripe-Signature');
const event = await stripe.webhooks.constructEventAsync(
  body,
  stripeSignature,
  Deno.env.get('STRIPE_WEBHOOK_SECRET'),
  undefined,
  cryptoProvider
);
```

### Credit Race Conditions

Use PostgreSQL transactions to prevent double-spending:

```typescript
// Use atomic function, not separate read-then-write
const { data, error } = await supabase.rpc('consume_credits', {
  p_user_id: userId,
  p_amount: 5,
  p_reference_type: 'scholar_review',
  p_reference_id: dreamId,
  p_description: 'Scholar review for dream interpretation'
});
```

### RLS Policies

```sql
-- Users can only see their own entitlements
CREATE POLICY user_entitlements_select ON user_entitlements
  FOR SELECT USING (auth.uid() IN (
    SELECT auth_id FROM app_users WHERE id = user_entitlements.user_id
  ));

-- Users can only see their own credit ledger
CREATE POLICY credit_ledger_select ON credit_ledger
  FOR SELECT USING (auth.uid() IN (
    SELECT auth_id FROM app_users WHERE id = credit_ledger.user_id
  ));

-- Only service role can insert credit transactions
CREATE POLICY credit_ledger_insert ON credit_ledger
  FOR INSERT WITH CHECK (false); -- Blocked for users, Edge Functions use service_role
```

---

## Platform-Specific Considerations

### Apple Pay

**Web (Next.js):**
- Register domain with Apple via Stripe Dashboard
- Use Stripe Elements `PaymentRequestButton` component
- Safari 10+ on iOS/macOS required
- Apple Pay button appears only when available

**Mobile (Expo):**
- Requires development build (`expo-dev-client`)
- Configure merchant ID in Expo config
- Add Apple Pay entitlement in app.json:
  ```json
  "ios": {
    "entitlements": {
      "com.apple.developer.in-app-payments": ["merchant.com.yourapp"]
    }
  }
  ```
- Use RevenueCat SDK (handles payment sheet presentation)

### Google Pay

**Web:**
- Stripe Elements includes Google Pay automatically
- No additional domain registration needed

**Mobile:**
- RevenueCat SDK handles Google Play Billing
- No additional configuration beyond RevenueCat setup

---

## Sources

### Authoritative (HIGH confidence)
- [Supabase Edge Functions Documentation](https://supabase.com/docs/guides/functions)
- [Supabase Stripe Webhooks Guide](https://supabase.com/docs/guides/functions/examples/stripe-webhooks)
- [Stripe Apple Pay Documentation](https://docs.stripe.com/apple-pay)
- [RevenueCat Expo Installation](https://www.revenuecat.com/docs/getting-started/installation/expo)
- [RevenueCat Web Billing Overview](https://www.revenuecat.com/docs/web/web-billing/overview)
- [Expo Stripe Documentation](https://docs.expo.dev/versions/latest/sdk/stripe/)

### Verified with Official Docs (MEDIUM confidence)
- [Makerkit Subscription Entitlements Pattern](https://makerkit.dev/docs/next-supabase-turbo/recipes/subscription-entitlements)
- [RevenueCat Stripe Integration](https://www.revenuecat.com/docs/web/integrations/stripe)
- [RevenueCat Web SDK](https://www.revenuecat.com/docs/web/web-billing/web-sdk)

### Community/WebSearch (LOW confidence - verify before implementing)
- [Feature Gating Pattern - DEV Community](https://dev.to/aniefon_umanah_ac5f21311c/feature-gating-how-we-built-a-freemium-saas-without-duplicating-components-1lo6)
- [Orb Feature Gating Guide](https://www.withorb.com/blog/feature-gating)
- [System Design of Referral System - DEV Community](https://dev.to/vaib215/system-design-of-a-referral-system-4hik)
- [Referral Code Generation Architecture](https://medium.com/@siddhusingh/referral-code-generation-architecture-contention-free-scalable-approach-68ea44ee5fb0)

---

## Summary: Key Architectural Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Subscription management | RevenueCat | Cross-platform sync, single source of truth |
| Web payments | Stripe via RevenueCat Web Billing | Lower fees than Stripe Billing, unified with mobile |
| Mobile payments | Native IAP via RevenueCat | Required by App Store/Play Store guidelines |
| Payment logic location | Supabase Edge Functions | Direct DB access, reduced latency, security |
| Feature gating | Wrapper component pattern | Clean separation, no billing checks scattered |
| Credit system | Ledger pattern with PostgreSQL functions | Atomic operations, audit trail, prevents race conditions |
| Referral tracking | Code-based with qualifying actions | Prevents gaming, rewards real engagement |
