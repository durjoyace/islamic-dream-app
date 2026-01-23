---
phase: 03-payment-flows-onboarding
plan: 06
subsystem: payments
tags: [navigation, paywall, entitlements, credits, redirect]

# Dependency graph
requires:
  - phase: 02-entitlements
    provides: useCanInterpret hook for credit checking
  - phase: 03-01
    provides: Stripe webhook for credit purchases
  - phase: 03-02
    provides: Web purchase page
  - phase: 03-03
    provides: Mobile purchase screen
provides:
  - Navigation links to purchase pages from main navigation
  - Credit enforcement on dream submission (paywall)
  - Redirect to purchase when no credits
affects: [user-flow, paywall-enforcement, monetization]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Credit check with redirect on protected pages"
    - "useCanInterpret hook for entitlement checking"

key-files:
  created:
    - apps/mobile/app/(tabs)/credits.tsx
  modified:
    - apps/web/app/(dashboard)/layout.tsx
    - apps/web/app/(dashboard)/dreams/submit/page.tsx
    - apps/mobile/app/(tabs)/_layout.tsx
    - apps/mobile/app/(tabs)/submit.tsx

key-decisions:
  - "Navigation link positioned before Settings in nav array"
  - "Mobile uses redirect tab component rather than href option"
  - "Credit check happens in useEffect with redirect on false"

patterns-established:
  - "Paywall pattern: check canInterpret in useEffect, redirect if false"
  - "Credit warning for last credit scenario"

# Metrics
duration: 4 min
completed: 2026-01-23
---

# Phase 3 Plan 6: Wire Payment Flows Summary

**Navigation links to purchase pages added to web/mobile, with credit enforcement redirecting users without credits to purchase screen**

## Performance

- **Duration:** 4 min
- **Started:** 2026-01-23T22:27:13Z
- **Completed:** 2026-01-23T22:31:08Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Added "Get Credits" navigation link to web dashboard (desktop + mobile nav)
- Added "Get Credits" tab to mobile app tab bar
- Implemented credit enforcement on web dream submission page
- Implemented credit enforcement on mobile dream submission screen
- Added "last credit" warning on both platforms

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire web navigation and credit enforcement** - `18e59cc` (feat)
2. **Task 2: Wire mobile navigation and credit enforcement** - `4006bd9` (feat)

**Plan metadata:** pending (docs: complete plan)

## Files Created/Modified
- `apps/web/app/(dashboard)/layout.tsx` - Added "Get Credits" navigation link
- `apps/web/app/(dashboard)/dreams/submit/page.tsx` - Added useCanInterpret hook, redirect logic, and credit warning
- `apps/mobile/app/(tabs)/_layout.tsx` - Added "Get Credits" tab to tab bar
- `apps/mobile/app/(tabs)/credits.tsx` - New redirect component for credits tab
- `apps/mobile/app/(tabs)/submit.tsx` - Added useCanInterpret hook, redirect logic, and credit warning

## Decisions Made
- Positioned "Get Credits" link before Settings in navigation (consistent UX priority)
- Used redirect tab component on mobile instead of href option (simpler, works reliably with expo-router)
- Credit check uses useEffect with redirect pattern (non-blocking, clean UX)
- Used `as any` type cast for expo-router navigation to avoid typed-routes conflicts with existing codebase patterns

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Pre-existing TypeScript errors in mobile app for expo-router typed routes (not related to this plan's changes)
- Used `as any` cast to match existing codebase patterns for router navigation

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All gaps from Phase 3 VERIFICATION.md now closed
- Navigation to purchase pages works on both platforms
- Paywall enforcement active on dream submission
- Phase 3 complete, ready for Phase 4

---
*Phase: 03-payment-flows-onboarding*
*Completed: 2026-01-23*
