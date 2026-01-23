---
phase: 01-foundation-stability
plan: 02
subsystem: ui
tags: [next.js, legal-pages, footer, seo, metadata]

# Dependency graph
requires: []
provides:
  - Privacy Policy page at /privacy
  - Terms of Service page at /terms
  - About page with mission and CTA at /about
  - Contact/Support page with FAQ at /contact
  - (legal) route group layout with consistent nav/footer
  - Home page footer with all 4 legal links
affects: [phase-5-monetization, app-store-submission]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Route groups for shared layouts (e.g., (legal) for legal pages)
    - Metadata exports for SEO (title, description)
    - Dynamic copyright year with new Date().getFullYear()

key-files:
  created:
    - apps/web/app/(legal)/layout.tsx
    - apps/web/app/(legal)/privacy/page.tsx
    - apps/web/app/(legal)/terms/page.tsx
    - apps/web/app/(legal)/about/page.tsx
    - apps/web/app/(legal)/contact/page.tsx
  modified:
    - apps/web/app/page.tsx

key-decisions:
  - "Used (legal) route group to share layout across all legal/info pages"
  - "All pages use prose styling for readable content"
  - "Contact page has department-specific emails for routing"

patterns-established:
  - "Legal pages pattern: route group with shared nav/footer layout"
  - "Info page pattern: article tag with prose styling for content"

# Metrics
duration: 9min
completed: 2026-01-23
---

# Phase 1 Plan 2: Legal Pages Summary

**Privacy, Terms, About, Contact pages with shared legal layout and updated home page footer links**

## Performance

- **Duration:** 9 min
- **Started:** 2026-01-23T17:58:40Z
- **Completed:** 2026-01-23T18:07:50Z
- **Tasks:** 3
- **Files modified:** 6 (plus 11 pre-existing TypeScript fixes)

## Accomplishments
- Created 4 professional legal/info pages ready for App Store submission
- Established (legal) route group pattern for shared layout
- Fixed 404 footer links (FIX-03) - all links now work
- Fixed pre-existing TypeScript errors that were blocking builds

## Task Commits

Each task was committed atomically:

1. **Task 1: Create legal pages layout and Privacy Policy** - `2fbd86e` (feat)
2. **Task 2: Create Terms of Service and About pages** - `808dc93` (feat)
3. **Task 3: Create Contact page and update footer** - `b703a6d` (feat)
4. **[Blocking fix] TypeScript errors** - `1e72bd6` (fix)

## Files Created/Modified

**Created:**
- `apps/web/app/(legal)/layout.tsx` - Shared layout with nav, footer, all 4 legal links
- `apps/web/app/(legal)/privacy/page.tsx` - Privacy Policy (183 lines, comprehensive)
- `apps/web/app/(legal)/terms/page.tsx` - Terms of Service (177 lines, 16 sections)
- `apps/web/app/(legal)/about/page.tsx` - About with mission, How It Works cards, CTA
- `apps/web/app/(legal)/contact/page.tsx` - Contact with 4 department emails and FAQ

**Modified:**
- `apps/web/app/page.tsx` - Footer now has Privacy, Terms, About, Contact links

## Decisions Made

1. **Route group pattern:** Used (legal) route group to share consistent navigation and footer across all legal/info pages without affecting URL structure.

2. **Content structure:** Used article/prose styling for Privacy and Terms for readable legal content; used cards for About's "How It Works" and Contact's department emails.

3. **Email routing:** Created department-specific emails for proper routing:
   - support@islamicdreamapp.com - General
   - tech@islamicdreamapp.com - Technical
   - billing@islamicdreamapp.com - Payments
   - partnerships@islamicdreamapp.com - Business
   - scholars@islamicdreamapp.com - Scholar applications

4. **Dynamic year:** Changed copyright from hardcoded "2024" to dynamic `{new Date().getFullYear()}` for automatic updates.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Multiple pre-existing TypeScript errors**
- **Found during:** Build verification
- **Issue:** 10+ type errors preventing `pnpm build` from completing
- **Fix:** Fixed all errors across 11 files:
  - Removed unused Badge import from admin/interpretations
  - Fixed InfiniteQuery data access (.pages.flatMap) in admin pages
  - Added type cast for Supabase query in callback/route.ts
  - Removed unused skipSchool state in onboarding
  - Added InterpretationWithJoins type annotations
  - Removed unused useCallback import
  - Handle nullable school_id parameter
  - Fixed unused dreamId variable
  - Removed unused pathname in scholar layout
  - Added citations field to demo dream submission
- **Files modified:** 11 files across apps/web and packages/api-client
- **Verification:** `pnpm build --filter=@islamic-dream/web` succeeds
- **Committed in:** `1e72bd6`

---

**Total deviations:** 1 blocking issue (multiple TypeScript errors)
**Impact on plan:** TypeScript fixes were necessary for build verification. No scope creep - all fixes were minimal changes to pass type checking.

## Issues Encountered
- Build verification revealed many pre-existing type errors in the codebase (marked as TECH-05 in roadmap). These were fixed as blocking issues since they prevented verifying the new legal pages work.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All 4 legal pages accessible and functional
- Footer navigation working from home page
- Ready for App Store submission requirements (LEGAL-01 through LEGAL-04 complete)
- FIX-03 (404 footer links) resolved
- Build passing with type-safe codebase

---
*Phase: 01-foundation-stability*
*Plan: 02*
*Completed: 2026-01-23*
