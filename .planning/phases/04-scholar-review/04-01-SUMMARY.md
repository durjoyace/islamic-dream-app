---
phase: 04-scholar-review
plan: 01
subsystem: payments
tags: [stripe, supabase, entitlements, checkout, webhook]

# Dependency graph
requires:
  - phase: 03-payment-flows
    provides: Stripe webhook infrastructure, user_entitlements table, checkout patterns
  - phase: 02-payment-integration
    provides: Entitlements system and hooks architecture
provides:
  - scholar_review_credit entitlement type
  - Scholar review checkout API route
  - Atomic credit consumption database function
  - useCanRequestScholarReview hook
affects:
  - 04-02 (scholar review UI will use checkout route and hooks)
  - 04-03 (notification system will use entitlement patterns)
  - Mobile app scholar review (same entitlement_id patterns)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Product type conditional in webhook (scholar_review vs interpretation_credit)
    - Auto-consumption via dream_id metadata
    - SELECT FOR UPDATE for race-condition-safe credit consumption

key-files:
  created:
    - supabase/migrations/011_scholar_review_credits.sql
    - apps/web/app/api/stripe/create-scholar-review-checkout/route.ts
  modified:
    - supabase/functions/stripe-webhook/index.ts
    - packages/api-client/src/hooks/useEntitlements.ts
    - .env.example

key-decisions:
  - "Migration numbered 011 (plan said 010 but that exists)"
  - "Auto-consume credit when dream_id provided in checkout metadata"
  - "Webhook returns 200 even if auto-consumption fails (idempotent)"

patterns-established:
  - "Product type branching in webhook for different entitlement types"
  - "Atomic credit consumption via database function with FOR UPDATE locking"
  - "Conditional success/cancel URLs based on context (dreamId presence)"

# Metrics
duration: 6min
completed: 2026-01-24
---

# Phase 4 Plan 01: Scholar Review Purchase Flow Summary

**Stripe checkout and webhook extended for scholar_review_credit entitlements with atomic database consumption function**

## Performance

- **Duration:** 6 min
- **Started:** 2026-01-23T23:08:51Z
- **Completed:** 2026-01-23T23:14:42Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments
- Database function for atomic credit consumption with race condition prevention
- Extended Stripe webhook to handle scholar_review product type and auto-consume credits
- New checkout API route for scholar review purchases with optional dream targeting
- Updated useEntitlements hook with scholar_review_credits tracking
- Added useCanRequestScholarReview convenience hook

## Task Commits

Each task was committed atomically:

1. **Task 1: Create database migration for scholar review credits** - `5b72f53` (feat)
2. **Task 2: Extend Stripe webhook for scholar review purchases** - `c14fb95` (feat)
3. **Task 3: Create scholar review checkout API route and update entitlements hook** - `653322f` (feat)

## Files Created/Modified
- `supabase/migrations/011_scholar_review_credits.sql` - Atomic credit consumption function with FOR UPDATE locking
- `supabase/functions/stripe-webhook/index.ts` - Extended to handle scholar_review product type
- `apps/web/app/api/stripe/create-scholar-review-checkout/route.ts` - Checkout session creation for scholar reviews
- `packages/api-client/src/hooks/useEntitlements.ts` - Added scholar_review_credits and useCanRequestScholarReview
- `.env.example` - Added STRIPE_SCHOLAR_REVIEW_PRICE_ID

## Decisions Made
- **Migration numbered 011 instead of 010:** Plan specified 010 but that migration already exists. Changed to 011 to avoid conflict (Rule 3 blocking fix).
- **Auto-consume credit via webhook:** When dream_id is provided in checkout metadata, the webhook automatically consumes the credit and marks the dream for review - enables one-click purchase-and-request flow.
- **Webhook continues on consumption error:** If auto-consumption fails, webhook logs error but returns 200 to prevent Stripe retries. Credit is still granted, user can manually request review later.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Changed migration number from 010 to 011**
- **Found during:** Task 1 (database migration creation)
- **Issue:** Plan specified 010_scholar_review_credits.sql but 010_welcome_credit.sql already exists
- **Fix:** Created migration as 011_scholar_review_credits.sql instead
- **Files modified:** supabase/migrations/011_scholar_review_credits.sql
- **Verification:** Migration file created with correct numbering sequence
- **Committed in:** 5b72f53 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Minor naming adjustment to prevent migration collision. No scope creep.

## Issues Encountered
None - all tasks executed successfully.

## User Setup Required

External services require configuration:
- **STRIPE_SCHOLAR_REVIEW_PRICE_ID:** Create a product and price in Stripe Dashboard for scholar reviews, add the price ID to environment variables

See existing Stripe setup in previous phases - scholar review follows same pattern.

## Next Phase Readiness
- Scholar review purchase flow complete on backend
- Ready for 04-02: UI components to trigger checkout and display credits
- Entitlement tracking in place for UI to check credit availability

---
*Phase: 04-scholar-review*
*Completed: 2026-01-24*
