---
phase: 04-scholar-review
verified: 2026-01-24T12:00:00Z
status: gaps_found
score: 2/3 must-haves verified
gaps:
  - truth: "User can purchase scholar review as add-on during or after interpretation"
    status: failed
    reason: "Purchase flow infrastructure exists but is NOT wired to UI. The checkout API endpoint exists, credits are tracked, but the dream detail page's 'Request Review' button does NOT check for credits or redirect to purchase."
    artifacts:
      - path: "apps/web/app/(dashboard)/dreams/[id]/page.tsx"
        issue: "Button calls useRequestScholarReview directly without checking credits or initiating purchase flow"
      - path: "apps/web/app/api/stripe/create-scholar-review-checkout/route.ts"
        issue: "API exists but is never called from UI"
      - path: "packages/api-client/src/hooks/useEntitlements.ts"
        issue: "useCanRequestScholarReview hook exists but is not imported or used anywhere in the app"
    missing:
      - "Dream detail page must check if user has scholar_review_credits via useCanRequestScholarReview"
      - "If no credits: Show 'Purchase Scholar Review' button that calls create-scholar-review-checkout API"
      - "If credits available: Show 'Request Review' button that consumes credit via consume_scholar_review_credit RPC"
      - "Current handleRequestReview should be gated by credit check"
---

# Phase 4: Scholar Review Verification Report

**Phase Goal:** Premium users can request and receive verified scholar reviews of their interpretations
**Verified:** 2026-01-24T12:00:00Z
**Status:** gaps_found
**Re-verification:** No - initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can purchase scholar review as add-on during or after interpretation | FAILED | Checkout API exists but is NOT called from any UI. Button goes directly to request without payment. |
| 2 | Scholar-reviewed interpretations display verified badge | VERIFIED | ScholarVerifiedBadge imported and rendered in dream detail page at line 169 |
| 3 | User receives notification when scholar review is complete | VERIFIED | Database trigger notify_review_complete exists, useNotifications hook with realtime subscription exists |

**Score:** 2/3 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `supabase/migrations/011_scholar_review_credits.sql` | Credit consumption function | EXISTS + SUBSTANTIVE | 56 lines, consume_scholar_review_credit function with FOR UPDATE locking |
| `supabase/migrations/012_review_notification_trigger.sql` | Notification trigger | EXISTS + SUBSTANTIVE | 79 lines, notify_review_complete trigger on scholar_reviews |
| `supabase/functions/stripe-webhook/index.ts` | scholar_review product handler | EXISTS + SUBSTANTIVE + WIRED | Line 119-153 handles scholar_review product type |
| `apps/web/app/api/stripe/create-scholar-review-checkout/route.ts` | Checkout session creation | EXISTS + SUBSTANTIVE + **ORPHANED** | 79 lines, creates Stripe session, but NOT called from any UI |
| `packages/api-client/src/hooks/useEntitlements.ts` | Scholar review credit tracking | EXISTS + SUBSTANTIVE + WIRED | scholar_review_credits tracked at line 80-87 |
| `packages/api-client/src/hooks/useNotifications.ts` | Realtime notifications | EXISTS + SUBSTANTIVE + WIRED | 134 lines, postgres_changes subscription at line 36-51 |
| `packages/ui/src/composed/ScholarVerifiedBadge/index.tsx` | Verified badge component | EXISTS + SUBSTANTIVE + WIRED | 92 lines, exported from index.tsx, imported in dream detail page |
| `apps/web/app/(dashboard)/dreams/[id]/page.tsx` | Badge integration | EXISTS + SUBSTANTIVE + PARTIAL | Badge integrated (line 169), but purchase flow NOT wired |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| create-scholar-review-checkout/route.ts | Stripe checkout | stripe.checkout.sessions.create | WIRED | Line 51-68, creates session with product_type: scholar_review |
| stripe-webhook/index.ts | user_entitlements | INSERT scholar_review_credit | WIRED | Line 121-131 on checkout.session.completed |
| stripe-webhook/index.ts | consume_scholar_review_credit RPC | supabase.rpc call | WIRED | Line 140-152, auto-consumes if dream_id in metadata |
| notify_review_complete trigger | notifications table | INSERT trigger | WIRED | Migration 012 lines 47-59 |
| useNotifications hook | Supabase Realtime | postgres_changes subscription | WIRED | Lines 36-51, subscribes to notifications INSERT |
| dream detail page | ScholarVerifiedBadge | import and render | WIRED | Lines 16, 168-172 |
| dream detail page | create-scholar-review-checkout API | fetch call | **NOT WIRED** | No fetch/redirect to checkout API exists |
| dream detail page | useCanRequestScholarReview hook | import and use | **NOT WIRED** | Hook not imported or used |

### Requirements Coverage

| Requirement | Status | Blocking Issue |
|-------------|--------|----------------|
| PREM-01: Scholar review available as paid add-on | BLOCKED | Purchase flow not wired to UI |
| PREM-02: Scholar-reviewed interpretations show verified badge | SATISFIED | ScholarVerifiedBadge displays for approved/revised |
| PREM-03: User notified when scholar review complete | SATISFIED | Database trigger + realtime hook + notification query |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None found | - | - | - | - |

### Human Verification Required

#### 1. Visual Badge Appearance
**Test:** View a dream with review_status = 'approved' or 'revised'
**Expected:** Green checkmark badge reading "Scholar Verified" or "Scholar Revised" next to FidelityBadge
**Why human:** Visual appearance and positioning needs human assessment

#### 2. Realtime Notification Delivery
**Test:** Manually update a scholar_reviews row status to 'approved', observe notifications
**Expected:** Notification appears in real-time without page refresh
**Why human:** Requires database manipulation and observing realtime behavior

### Gaps Summary

**Critical Gap: Purchase Flow Not Wired**

The backend infrastructure for scholar review purchases is complete:
- Checkout API endpoint creates Stripe sessions with correct metadata
- Webhook grants scholar_review_credit entitlement on purchase
- Webhook auto-consumes credit if dream_id provided in metadata
- useCanRequestScholarReview hook checks credit availability
- consume_scholar_review_credit RPC atomically consumes credit

However, the frontend does NOT use this infrastructure:
- The "Request Review" button on the dream detail page directly calls `useRequestScholarReview`
- This mutation simply sets `review_requested = true` on the dream
- It does NOT:
  - Check if user has scholar_review_credits
  - Redirect to Stripe checkout if no credits
  - Consume a credit before requesting

**To close this gap, the dream detail page needs:**
1. Import and use `useCanRequestScholarReview` hook
2. Show "Purchase Scholar Review" button that redirects to `/api/stripe/create-scholar-review-checkout`
3. OR show "Request Review" button if credits > 0, which consumes credit via RPC then sets review_requested

The notification and badge features are fully wired and should work once scholars complete reviews.

---

*Verified: 2026-01-24T12:00:00Z*
*Verifier: Claude (gsd-verifier)*
