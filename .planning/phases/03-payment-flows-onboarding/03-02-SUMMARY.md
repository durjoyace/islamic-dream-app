---
phase: 03-payment-flows-onboarding
plan: 02
subsystem: payments
tags: [stripe, checkout, nextjs, api-routes]

# Dependency graph
requires:
  - phase: 03-01
    provides: Stripe webhook handling and purchases table
provides:
  - Stripe checkout session creation API
  - Purchase confirmation page with pricing
  - Success page with entitlement refresh
  - Cancel page with retry flow
affects: [03-05-purchase-history, future-pricing-updates]

# Tech tracking
tech-stack:
  added: [stripe@20.2.0]
  patterns: [lazy-stripe-init, checkout-redirect-flow]

key-files:
  created:
    - apps/web/app/api/stripe/create-checkout/route.ts
    - apps/web/app/(dashboard)/purchase/page.tsx
    - apps/web/app/(dashboard)/purchase/success/page.tsx
    - apps/web/app/(dashboard)/purchase/cancel/page.tsx
  modified: []

key-decisions:
  - "Lazy Stripe client initialization to handle missing env vars at build time"
  - "Stripe API version 2025-12-15.clover as required by SDK v20"

patterns-established:
  - "Checkout flow: purchase page -> Stripe hosted -> success/cancel"
  - "Error display: red-50 bg with dismiss button (consistent with app pattern)"

# Metrics
duration: 6min
completed: 2026-01-23
---

# Phase 3 Plan 2: Web Purchase Flow Summary

**Stripe Checkout integration with purchase confirmation, success, and cancel pages for web credit purchases**

## Performance

- **Duration:** 6 min
- **Started:** 2026-01-23T21:26:16Z
- **Completed:** 2026-01-23T21:32:04Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments

- POST /api/stripe/create-checkout endpoint creating Stripe Checkout sessions
- Purchase page showing price ($4.99), features, and confirmation before checkout
- Success page invalidating entitlements cache to reflect new credit
- Cancel page offering retry option with reassuring messaging

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Stripe checkout API route** - `c295a7b` (feat)
2. **Task 2: Create purchase page with confirmation** - `e4c8ccc` (feat)
3. **Task 3: Create success and cancel pages** - `0fdffcd` (feat)

## Files Created/Modified

- `apps/web/app/api/stripe/create-checkout/route.ts` - Creates Stripe Checkout session for interpretation credit
- `apps/web/app/(dashboard)/purchase/page.tsx` - Purchase confirmation with pricing and feature list
- `apps/web/app/(dashboard)/purchase/success/page.tsx` - Post-payment success with next actions
- `apps/web/app/(dashboard)/purchase/cancel/page.tsx` - Payment canceled with retry option
- `apps/web/package.json` - Added Stripe SDK dependency

## Decisions Made

- **Lazy Stripe initialization:** Stripe client created at request time (not module load) to avoid build failures when STRIPE_SECRET_KEY not set in CI/build environment
- **API version upgrade:** Plan specified 2024-11-20.acacia but SDK v20 requires 2025-12-15.clover - updated accordingly
- **Removed unused sessionId:** Success page doesn't display session ID, so removed the unused variable to satisfy TypeScript

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Updated Stripe API version**
- **Found during:** Task 1 (Stripe checkout API route)
- **Issue:** Plan specified apiVersion "2024-11-20.acacia" but installed Stripe SDK v20.2.0 requires "2025-12-15.clover"
- **Fix:** Updated API version string to match SDK requirement
- **Files modified:** apps/web/app/api/stripe/create-checkout/route.ts
- **Verification:** Build passes
- **Committed in:** c295a7b (Task 1 commit)

**2. [Rule 3 - Blocking] Lazy Stripe client initialization**
- **Found during:** Task 1 (Stripe checkout API route)
- **Issue:** Module-level Stripe initialization fails at build time when STRIPE_SECRET_KEY env var not set
- **Fix:** Created getStripeClient() function for lazy initialization at request time
- **Files modified:** apps/web/app/api/stripe/create-checkout/route.ts
- **Verification:** Build passes without STRIPE_SECRET_KEY set
- **Committed in:** c295a7b (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (2 blocking)
**Impact on plan:** Both fixes necessary for successful compilation. No scope creep.

## Issues Encountered

None beyond the blocking issues auto-fixed above.

## User Setup Required

**Environment variables required for Stripe checkout:**
- `STRIPE_SECRET_KEY` - Stripe secret API key (from Stripe Dashboard)
- `STRIPE_INTERPRETATION_PRICE_ID` - Price ID for interpretation credit product
- `NEXT_PUBLIC_APP_URL` - Full URL for success/cancel redirects (e.g., http://localhost:3000)

These were already documented in 03-01-SUMMARY.md for webhook setup.

## Next Phase Readiness

- Web purchase flow complete: PAY-01 (web payments) satisfied
- PAY-04 (confirmation before purchase) satisfied via purchase page
- Ready for: 03-05 purchase history page (already partially implemented)
- Integration test: Full flow requires Stripe Dashboard product creation and API keys

---
*Phase: 03-payment-flows-onboarding*
*Completed: 2026-01-23*
