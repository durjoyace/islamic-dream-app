---
phase: 04-scholar-review
plan: 03
type: gap-closure
subsystem: payments
tags: [stripe, credits, scholar-review, ui-wiring]

dependency-graph:
  requires: [04-01, 04-02]
  provides:
    - Payment-gated scholar review UI
    - Atomic credit consumption on review request
  affects: []

tech-stack:
  added: []
  patterns:
    - RPC for atomic multi-table operations
    - Credit check before action pattern
    - Stripe redirect flow from detail page

key-files:
  created: []
  modified:
    - packages/api-client/src/hooks/useDreams.ts
    - apps/web/app/(dashboard)/dreams/[id]/page.tsx

decisions:
  - id: rpc-over-direct-update
    choice: Use consume_scholar_review_credit RPC instead of direct update
    reason: Atomic credit consumption and dream marking prevents race conditions

metrics:
  duration: 2m
  completed: 2026-01-25
---

# Phase 04 Plan 03: Wire Purchase Flow to Dream Detail UI Summary

**One-liner:** Connect scholar review purchase infrastructure to dream detail page with credit check gating

## What Was Built

This gap closure plan wired the existing payment infrastructure (created in 04-01) to the dream detail page UI, ensuring scholar reviews require payment.

### Task 1: useRequestScholarReview Mutation Update

Modified the mutation to use the atomic `consume_scholar_review_credit` RPC function:

```typescript
// Before: Direct update (bypassed payment)
const { error } = await supabase
  .from("dream_submissions")
  .update({ review_requested: true, review_status: "pending" })
  .eq("id", dreamId);

// After: Atomic RPC that consumes credit AND marks dream
const { data: consumed, error } = await supabase.rpc(
  "consume_scholar_review_credit",
  {
    p_user_auth_id: (await supabase.auth.getUser()).data.user?.id,
    p_dream_id: dreamId,
  }
);
```

Key behaviors:
- Returns error if no credits available
- Consumes exactly one credit per request
- Marks dream for review in same transaction
- Invalidates entitlements cache on success

### Task 2: Dream Detail Page Payment Gating

Updated the dream detail page to check credits and show appropriate UI:

**New user flow:**
1. User views dream with AI interpretation
2. System checks `useCanRequestScholarReview` for credit count
3. If credits > 0: Show "Request Review (N credits)" button
4. If credits = 0: Show "Purchase Scholar Review" button

**Purchase flow:**
```typescript
const handlePurchaseScholarReview = async () => {
  const response = await fetch("/api/stripe/create-scholar-review-checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dreamId }),
  });
  const { url } = await response.json();
  window.location.href = url;
};
```

## Key Links Verified

| From | To | Pattern |
|------|-----|---------|
| useDreams.ts | consume_scholar_review_credit RPC | supabase.rpc() call |
| page.tsx | useCanRequestScholarReview | import and hook usage |
| page.tsx | create-scholar-review-checkout API | fetch() on purchase click |
| create-scholar-review-checkout | Stripe | stripe.checkout.sessions.create |
| Stripe webhook | user_entitlements | INSERT scholar_review_credit |

## Decisions Made

| Decision | Rationale |
|----------|-----------|
| RPC over direct update | Atomic operation prevents partial failures where credit consumed but dream not marked |
| Show credit count in button | Users see exactly how many credits they have before using one |
| Clear error on purchase attempt | Reset error state when trying either request or purchase |

## Deviations from Plan

None - plan executed exactly as written.

## Requirements Satisfied

| Requirement | Status | Evidence |
|-------------|--------|----------|
| PREM-01: Scholar review available as paid add-on | SATISFIED | Purchase flow now gated by credit check |
| Credit consumption before review | SATISFIED | RPC atomically consumes credit |
| Error on no credits | SATISFIED | Throws "No scholar review credits available" |

## Verification Results

All verification checks passed:
1. TypeScript compiles in both packages/api-client and apps/web
2. useRequestScholarReview calls consume_scholar_review_credit RPC
3. Dream detail page imports useCanRequestScholarReview
4. Dream detail page calls /api/stripe/create-scholar-review-checkout when no credits

## Commits

| Hash | Message |
|------|---------|
| 9ac67bc | feat(04-03): update useRequestScholarReview to consume credit atomically |
| ab04fc9 | feat(04-03): wire purchase flow to dream detail page |

## Next Phase Readiness

Phase 4 gap closure complete. The scholar review system is now fully wired:
- Checkout API creates Stripe sessions
- Webhook grants credits on purchase
- UI checks credits and shows appropriate button
- Request consumes credit atomically
- Notifications and badges work for completed reviews

Ready for 04-04 (if exists) or Phase 4 verification.
