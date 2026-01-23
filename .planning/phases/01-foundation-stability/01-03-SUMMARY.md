---
phase: 01-foundation-stability
plan: 03
subsystem: infra
tags: [sentry, error-monitoring, typescript, error-handling, global-error-boundary]

# Dependency graph
requires:
  - phase: 01-01
    provides: Basic authentication flows and page structure
  - phase: 01-02
    provides: Legal pages foundation
provides:
  - Sentry error monitoring integration
  - Global error boundary for unhandled errors
  - User-facing error messages on all form pages
  - TypeScript strict compliance in API hooks
affects: [all-phases, error-handling, production-monitoring]

# Tech tracking
tech-stack:
  added: [@sentry/nextjs]
  patterns: [sentry-error-capture, user-facing-error-states, typed-mutation-inputs]

key-files:
  created:
    - apps/web/sentry.client.config.ts
    - apps/web/sentry.server.config.ts
    - apps/web/sentry.edge.config.ts
    - apps/web/instrumentation.ts
    - apps/web/app/global-error.tsx
  modified:
    - apps/web/next.config.js
    - apps/web/app/(dashboard)/dreams/submit/page.tsx
    - apps/web/app/(dashboard)/dreams/[id]/page.tsx
    - apps/web/app/(admin)/admin/corpus/page.tsx
    - apps/web/app/(admin)/admin/symbols/page.tsx
    - apps/web/app/(admin)/admin/interpretations/page.tsx
    - apps/web/app/(scholar)/scholar/review/[id]/page.tsx
    - packages/api-client/src/hooks/useAdmin.ts
    - packages/api-client/src/hooks/useDreams.ts

key-decisions:
  - "Sentry filtering excludes expected auth errors and demo mode errors"
  - "Error display component pattern: red bg, warning icon, dismiss button"
  - "Typed interfaces for admin mutation inputs (CreateSourceInput, CreateSymbolInput, CreateInterpretationInput)"

patterns-established:
  - "Error state pattern: const [submitError, setSubmitError] = useState<string | null>(null)"
  - "Error display JSX with red-50 background, dismiss button, and descriptive message"
  - "Typed mutation inputs exported from useAdmin.ts for consumer use"

# Metrics
duration: 12min
completed: 2026-01-23
---

# Phase 1 Plan 3: Error Monitoring & Technical Foundation Summary

**Sentry integration with client/server/edge configs, global error boundary, user-facing error messages on 6 pages, and TypeScript strict compliance in API hooks**

## Performance

- **Duration:** 12 min
- **Started:** 2026-01-23T18:09:49Z
- **Completed:** 2026-01-23T18:21:XX Z
- **Tasks:** 3
- **Files modified:** 17

## Accomplishments

- Sentry SDK installed and configured for client, server, and edge runtime environments
- Global error boundary catches unhandled errors with user-friendly UI and Sentry reporting
- User-facing error messages added to dream submission, dream detail, admin pages, and scholar review
- All `any` types replaced with proper TypeScript interfaces in page components and API hooks

## Task Commits

Each task was committed atomically:

1. **Task 1: Install and configure Sentry** - `039b2d4` (feat)
2. **Task 2: Add user-facing error handling to pages** - `d11826e` (feat)
3. **Task 3: Fix TypeScript any types in API hooks** - `1b4dbd5` (feat)

## Files Created/Modified

**Created:**
- `apps/web/sentry.client.config.ts` - Client-side Sentry init with replay and error filtering
- `apps/web/sentry.server.config.ts` - Server-side Sentry init
- `apps/web/sentry.edge.config.ts` - Edge runtime Sentry init
- `apps/web/instrumentation.ts` - Next.js instrumentation for server/edge init
- `apps/web/app/global-error.tsx` - Global error boundary with captureException

**Modified:**
- `apps/web/next.config.js` - Wrapped with withSentryConfig
- `apps/web/app/(dashboard)/dreams/submit/page.tsx` - Added error state display
- `apps/web/app/(dashboard)/dreams/[id]/page.tsx` - Added error state, ScholarReview interface
- `apps/web/app/(admin)/admin/corpus/page.tsx` - Added error state, SourceFormData/Source interfaces
- `apps/web/app/(admin)/admin/symbols/page.tsx` - Added error state, SymbolFormData/Symbol interfaces
- `apps/web/app/(admin)/admin/interpretations/page.tsx` - Added error state, typed interfaces
- `apps/web/app/(scholar)/scholar/review/[id]/page.tsx` - Added error state
- `packages/api-client/src/hooks/useAdmin.ts` - Added typed mutation input interfaces
- `packages/api-client/src/hooks/useDreams.ts` - Removed `any` type cast in demo mode
- `packages/api-client/src/supabase.ts` - Added TODO comment for database types

## Decisions Made

- **Sentry error filtering:** Exclude expected auth errors ("Invalid login credentials") and demo mode errors to reduce noise in production
- **Error display pattern:** Consistent red-50 background with warning icon, error message, and dismiss button across all pages
- **Typed mutation inputs:** Export interfaces from useAdmin.ts (CreateSourceInput, CreateSymbolInput, CreateInterpretationInput) for consumers to import

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed TypeScript errors in rag.ts**
- **Found during:** Task 1 (pre-existing error blocking type-check)
- **Issue:** `supabase` possibly null error in queryInterpretation and embedAndStore functions
- **Fix:** Added demo mode check and null guard before using supabase
- **Files modified:** packages/api-client/src/ai/rag.ts
- **Verification:** pnpm type-check passes
- **Committed in:** 039b2d4 (Task 1 commit)

**2. [Rule 3 - Blocking] Fixed unused React imports in UI components**
- **Found during:** Task 1 (pre-existing error blocking type-check)
- **Issue:** TS6133 "React is declared but never read" in InterpretationCard, SchoolSelector, SymbolCard
- **Fix:** Removed unused React imports (JSX transform handles React automatically)
- **Files modified:** packages/ui/src/composed/InterpretationCard/index.tsx, SchoolSelector/index.tsx, SymbolCard/index.tsx
- **Verification:** pnpm type-check passes
- **Committed in:** 039b2d4 (Task 1 commit)

---

**Total deviations:** 2 auto-fixed (2 blocking)
**Impact on plan:** Both were pre-existing issues that blocked the build. No scope creep - fixes were minimal and necessary.

## Issues Encountered

None - plan executed smoothly after fixing blocking issues.

## User Setup Required

**External services require manual configuration.** The plan includes user_setup for Sentry:

**Environment variables to add:**
- `NEXT_PUBLIC_SENTRY_DSN` - Sentry Dashboard -> Project Settings -> Client Keys (DSN)
- `SENTRY_AUTH_TOKEN` - Sentry Dashboard -> Settings -> Auth Tokens (for source maps)
- `SENTRY_ORG` - Sentry Dashboard -> Settings -> Organization Settings -> Organization Slug
- `SENTRY_PROJECT` - Sentry Dashboard -> Project Settings -> Project Slug

**Dashboard configuration:**
1. Create a new Next.js project in Sentry (Sentry Dashboard -> Create Project -> Next.js)
2. Copy DSN from project settings

**Note:** Without Sentry DSN, the app builds and runs normally - errors just aren't reported to Sentry.

## Next Phase Readiness

- Error monitoring infrastructure in place, ready for production
- User-facing error handling pattern established for future pages
- TypeScript strict compliance achieved in modified code
- Phase 1 now complete - ready for Phase 2

---
*Phase: 01-foundation-stability*
*Completed: 2026-01-23*
