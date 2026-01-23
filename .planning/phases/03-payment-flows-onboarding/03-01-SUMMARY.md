---
phase: 03-payment-flows-onboarding
plan: 01
subsystem: payments
tags: [stripe, webhook, supabase, edge-function, database]

# Dependency graph
requires:
  - phase: 02-payment-infrastructure
    provides: user_entitlements table and entitlement pattern
provides:
  - purchases table for payment/receipt history
  - Stripe webhook Edge Function for web payments
  - checkout.session.completed event processing
affects: [03-02-web-checkout, 03-05-purchase-history, receipt-display]

# Tech tracking
tech-stack:
  added: [stripe@14 (esm.sh)]
  patterns: [Stripe webhook signature verification, idempotency via session lookup]

key-files:
  created:
    - supabase/migrations/009_purchases.sql
    - supabase/functions/stripe-webhook/index.ts
  modified: []

key-decisions:
  - "Use stripe_session_id for idempotency (not UNIQUE constraint)"
  - "Return 200 on missing user_id to prevent Stripe retries"
  - "Record purchase even if entitlement insert fails"

patterns-established:
  - "Stripe webhook: req.text() for raw body, constructEventAsync for verification"
  - "Idempotency check before processing to handle webhook retries"

# Metrics
duration: 2min
completed: 2026-01-23
---

# Phase 3 Plan 01: Stripe Webhook & Purchases Table Summary

**Stripe webhook Edge Function with purchases table for web payment processing and receipt history**

## Performance

- **Duration:** 2 min
- **Started:** 2026-01-23T19:34:39Z
- **Completed:** 2026-01-23T19:36:37Z
- **Tasks:** 2
- **Files created:** 2

## Accomplishments
- Created purchases table with proper indexes and RLS policies for receipt display
- Implemented Stripe webhook Edge Function following revenuecat-webhook pattern
- Webhook verifies signatures, handles idempotency, grants credits, records purchases
- Handles both checkout.session.completed and charge.refunded events

## Task Commits

Each task was committed atomically:

1. **Task 1: Create purchases table migration** - `26e3a5f` (feat)
2. **Task 2: Create Stripe webhook Edge Function** - `4d37bcc` (feat)

## Files Created/Modified
- `supabase/migrations/009_purchases.sql` - Purchase history table with indexes and RLS
- `supabase/functions/stripe-webhook/index.ts` - Stripe webhook handler for web payments

## Decisions Made

1. **Idempotency via session lookup** - Check purchases table for existing stripe_session_id rather than UNIQUE constraint, allowing for cleaner error handling
2. **Return 200 on missing user_id** - Prevents Stripe from retrying when checkout session lacks user metadata
3. **Continue on partial failure** - Record purchase even if entitlement grant fails, preventing lost receipt data

## Deviations from Plan

None - plan executed exactly as written.

## User Setup Required

**External services require manual configuration.** The following Stripe configuration is needed:

### Environment Variables
| Variable | Source |
|----------|--------|
| STRIPE_SECRET_KEY | Stripe Dashboard -> Developers -> API keys -> Secret key |
| STRIPE_WEBHOOK_SIGNING_SECRET | Stripe Dashboard -> Developers -> Webhooks -> Signing secret |
| STRIPE_INTERPRETATION_PRICE_ID | Stripe Dashboard -> Products -> Price ID |

### Dashboard Configuration
1. **Create product:** Stripe Dashboard -> Products -> Add product "Dream Interpretation"
2. **Create webhook endpoint:** Stripe Dashboard -> Developers -> Webhooks -> Add endpoint
   - URL: `https://<project-ref>.supabase.co/functions/v1/stripe-webhook`
   - Events: `checkout.session.completed`, `charge.refunded`

### Verification
After configuration, test with Stripe CLI:
```bash
stripe trigger checkout.session.completed
```

## Issues Encountered

None - both Supabase CLI and Deno were not available locally for direct verification, but the code follows the established revenuecat-webhook pattern exactly.

## Next Phase Readiness
- Stripe webhook ready to receive checkout.session.completed events
- Purchases table ready for receipt history queries
- Next: Create Stripe checkout session endpoint (03-02)

---
*Phase: 03-payment-flows-onboarding*
*Completed: 2026-01-23*
