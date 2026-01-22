# Codebase Concerns

**Analysis Date:** 2026-01-22

## Tech Debt

### Extensive Use of `any` Type
- Issue: TypeScript `any` types scattered throughout codebase, bypassing type safety
- Files:
  - `apps/web/app/(auth)/login/page.tsx:26` - Error catching with `err: any`
  - `apps/web/app/(auth)/register/page.tsx:38` - Error catching with `err: any`
  - `apps/web/app/(admin)/admin/corpus/page.tsx:37` - Form data cast as `any`
  - `apps/web/app/(admin)/admin/symbols/page.tsx:33` - Symbol data cast as `any`
  - `apps/web/app/(admin)/admin/interpretations/page.tsx:42` - Interpretation data cast as `any`
  - `apps/web/app/(scholar)/scholar/queue/page.tsx:37` - Dream mapping with `any`
  - `apps/web/app/(dashboard)/dreams/[id]/page.tsx:217` - Review mapping with `any`
  - `packages/api-client/src/hooks/useAdmin.ts:34,58,82` - Mutation functions with `any` params
  - `packages/api-client/src/supabase.ts:11,35` - Supabase client typed as `any`
- Impact: Runtime type errors possible, IDE autocomplete degraded, harder to refactor
- Fix approach: Define proper interfaces for all form data, API responses, and Supabase queries. Use database types from `packages/types/src/database.ts` where applicable

### Duplicate formatDate Functions
- Issue: Same date formatting logic duplicated across multiple files
- Files:
  - `apps/web/app/(dashboard)/dreams/[id]/page.tsx:19-31`
  - `apps/web/app/(dashboard)/dreams/history/page.tsx:9-18`
  - `apps/web/app/(scholar)/scholar/queue/page.tsx:8-16`
- Impact: Inconsistent date formatting, harder to maintain
- Fix approach: Extract to shared utility in `packages/ui/src/utils.ts` or create `@islamic-dream/utils` package

### Demo Mode Scattered Everywhere
- Issue: `isDemoMode` checks duplicated in every hook and component
- Files:
  - `packages/api-client/src/hooks/useAuth.ts` (6 checks)
  - `packages/api-client/src/hooks/useDreams.ts` (5 checks)
  - `packages/api-client/src/hooks/useAdmin.ts` (6 checks)
  - `packages/api-client/src/hooks/useDictionary.ts` (4 checks)
- Impact: Maintenance burden, easy to miss demo handling in new features
- Fix approach: Create a single data layer abstraction that handles demo vs production data sources

### Hardcoded Demo Data in API Client
- Issue: Demo data (DEMO_DREAMS, DEMO_SYMBOLS, etc.) hardcoded directly in hook files
- Files:
  - `packages/api-client/src/hooks/useDreams.ts:11-44`
  - `packages/api-client/src/hooks/useAdmin.ts:5-24`
  - `packages/api-client/src/hooks/useDictionary.ts:5-91`
  - `packages/api-client/src/hooks/useAuth.ts:6-23`
- Impact: Bloats production bundle, mixes concerns
- Fix approach: Move demo data to separate file that can be tree-shaken in production, or use MSW for API mocking

### Console.error Without User Feedback
- Issue: Errors logged to console but users see no feedback
- Files:
  - `apps/web/app/(admin)/admin/corpus/page.tsx:50`
  - `apps/web/app/(admin)/admin/symbols/page.tsx:44`
  - `apps/web/app/(admin)/admin/interpretations/page.tsx:55`
  - `apps/web/app/(dashboard)/dreams/submit/page.tsx:35`
  - `apps/web/app/(dashboard)/dreams/[id]/page.tsx:62`
  - `apps/web/app/(scholar)/scholar/review/[id]/page.tsx:45`
  - `packages/api-client/src/hooks/useDreams.ts:181`
  - `packages/api-client/src/hooks/useAdmin.ts:101`
- Impact: Silent failures confuse users, hard to debug in production
- Fix approach: Integrate Toast component for error notifications, use the existing `error-handler.ts` consistently

## Known Bugs

### Google Sign-In Not Implemented
- Symptoms: Button exists but shows "Google sign-in is not available in demo mode" even in production
- Files: `apps/web/app/(auth)/login/page.tsx:33-36`
- Trigger: Click "Continue with Google" button
- Workaround: Use email/password authentication
- Note: `.env.example` has Google OAuth vars but no implementation exists

### Settings Page Type Mismatch
- Symptoms: `preferred_school` update may fail silently due to type mismatch
- Files: `apps/web/app/(dashboard)/settings/page.tsx:40-44`
- Trigger: Change school of thought setting and save
- Issue: Passes `SchoolOfThought` object but `useUpdateProfile` expects ID string

### Missing Forgot Password Flow
- Symptoms: Link exists but `/forgot-password` page doesn't exist
- Files: `apps/web/app/(auth)/login/page.tsx:73-78`
- Trigger: Click "Forgot Password?" link
- Workaround: None - users with forgotten passwords cannot recover access

### Missing Privacy/Terms Pages
- Symptoms: Links in footer lead to 404
- Files: `apps/web/app/page.tsx:105-110`
- Trigger: Click Privacy or Terms links in footer

## Security Considerations

### No Rate Limiting on Authentication
- Risk: Brute force password attacks possible
- Files:
  - `apps/web/app/(auth)/login/page.tsx`
  - `apps/mobile/app/login.tsx`
- Current mitigation: Supabase has built-in rate limiting but no client-side protection
- Recommendations: Add exponential backoff after failed attempts, implement CAPTCHA after 3 failures

### Admin/Scholar Role Checks Only in Layouts
- Risk: Direct API calls could bypass role checks
- Files:
  - `apps/web/app/(admin)/layout.tsx:27` - `isAdmin = isDemoMode || profile?.role === "admin"`
  - `apps/web/app/(scholar)/layout.tsx:19`
- Current mitigation: Supabase RLS policies exist in `supabase/migrations/007_rls_policies.sql`
- Recommendations: Verify RLS policies are correctly applied, add server-side middleware for additional protection

### Dream Text Not Sanitized
- Risk: XSS if dream text contains malicious content, prompt injection to AI
- Files:
  - `apps/web/app/(dashboard)/dreams/[id]/page.tsx:124` - Renders `dream.dream_text` directly
  - `supabase/functions/query-interpretation/index.ts:65-66` - Dream text passed to prompt
- Current mitigation: React's default escaping helps with XSS
- Recommendations: Add content moderation, sanitize input before storing, limit prompt injection vectors

### API Keys Directly in Edge Functions
- Risk: If edge function code leaks, API keys exposed
- Files:
  - `supabase/functions/_shared/openai-client.ts:1` - `Deno.env.get("OPENAI_API_KEY")!`
  - `supabase/functions/_shared/pinecone-client.ts:1-3`
- Current mitigation: Environment variables used (correct approach)
- Recommendations: Ensure Supabase secrets are properly configured, not checked into source

### No Input Validation on Admin Forms
- Risk: Invalid data could be inserted into database
- Files:
  - `apps/web/app/(admin)/admin/corpus/page.tsx:28-51` - No validation before submit
  - `apps/web/app/(admin)/admin/symbols/page.tsx` - Same issue
  - `apps/web/app/(admin)/admin/interpretations/page.tsx` - Same issue
- Current mitigation: Database constraints provide some protection
- Recommendations: Add Zod validation on client, use schemas from `packages/types/src/index.ts`

## Performance Bottlenecks

### No Pagination on Admin Stats
- Problem: `useAdminStats` makes 5 count queries simultaneously
- Files: `packages/api-client/src/hooks/useAdmin.ts:224-240`
- Cause: Each count query scans entire table
- Improvement path: Add database functions to aggregate stats, cache results

### RAG Query Makes Multiple Sequential API Calls
- Problem: Query interpretation involves embedding -> Pinecone -> Supabase -> OpenAI sequentially
- Files: `supabase/functions/query-interpretation/index.ts:68-135`
- Cause: Each step depends on previous, no parallelization possible
- Improvement path: Cache common dream symbols/embeddings, consider pre-computed interpretations for common dreams

### No Image Optimization
- Problem: Emoji icons used everywhere instead of optimized images
- Files: Throughout all UI components
- Cause: Quick implementation using emoji
- Improvement path: Consider SVG icon library for better rendering and accessibility

### Dictionary Search Not Debounced Optimally
- Problem: 300ms debounce may still cause excessive queries
- Files: `apps/web/app/(dashboard)/dictionary/page.tsx:15`
- Cause: Every keystroke after 300ms triggers full search
- Improvement path: Consider 500ms debounce, add search results caching

## Fragile Areas

### DreamForm School Selection
- Files: `packages/ui/src/composed/DreamForm/index.tsx`
- Why fragile: `selectedSchool` type changes between places (object vs ID string vs null)
- Safe modification: Standardize on ID strings only, update all consumers
- Test coverage: No tests exist

### Supabase Client Initialization
- Files: `packages/api-client/src/supabase.ts`
- Why fragile: Singleton pattern with environment checks, demo mode branching
- Safe modification: Add extensive null checks, consider factory pattern
- Test coverage: No tests exist

### Type Casting Throughout
- Files: Multiple admin and dashboard pages use `as any` casts
- Why fragile: Runtime errors possible if data shape changes
- Safe modification: Generate types from Supabase schema, use strict typing
- Test coverage: No tests exist

## Scaling Limits

### Pinecone Vector Search
- Current capacity: Unknown (depends on index configuration)
- Limit: Pinecone free tier has limits on vectors and queries
- Scaling path: Monitor usage, upgrade plan as needed

### OpenAI API Costs
- Current capacity: Pay-per-use
- Limit: API costs scale with usage, no budget controls
- Scaling path: Implement caching, rate limiting per user, cost monitoring

### Dream History Pagination
- Current capacity: 10 items per page
- Limit: Works well but could be slow with thousands of dreams
- Scaling path: Add proper cursor-based pagination, archive old dreams

## Dependencies at Risk

### OpenAI GPT-4 Model
- Risk: Model could be deprecated, pricing changes
- Impact: Core interpretation feature breaks
- Migration plan: Abstract model selection, support multiple LLMs

### Pinecone
- Risk: Service changes, outages affect core feature
- Impact: RAG search fails, interpretations degraded
- Migration plan: Abstract vector store interface, consider pg_vector as alternative

### Supabase
- Risk: Breaking changes in client library
- Impact: All data operations fail
- Migration plan: Keep dependencies updated, have abstraction layer

## Missing Critical Features

### Email Verification
- Problem: Users can sign up with any email without verification
- Blocks: Account recovery, prevents fake accounts
- Files: `packages/api-client/src/hooks/useAuth.ts:82-98`

### Password Reset Flow
- Problem: No way for users to reset forgotten passwords
- Blocks: User account recovery
- Files: Missing entirely

### Scholar Verification/Onboarding
- Problem: No process to verify scholars are qualified
- Blocks: Trust in scholar-reviewed interpretations
- Files: Role is assigned but no verification flow exists

### Multi-language Content Management
- Problem: Admin forms only have basic Arabic input fields, no proper RTL support
- Blocks: Full Arabic/Urdu content management
- Files: `apps/web/app/(admin)/admin/corpus/page.tsx:82-89`

### Offline Support (Mobile)
- Problem: Mobile app requires constant internet connection
- Blocks: Use in areas with poor connectivity
- Files: No service worker or offline storage implementation

### Export/Share Interpretations
- Problem: No way to save or share dream interpretations
- Blocks: User engagement features
- Files: Feature not implemented

## Test Coverage Gaps

### No Tests Exist
- What's not tested: Entire application has zero test files
- Files: No `*.test.ts`, `*.spec.ts`, or `__tests__` directories found
- Risk: Any change could break functionality unnoticed
- Priority: High - establish testing foundation immediately

### Recommended Test Priorities
1. **Critical**: Authentication flows (`useAuth` hook)
2. **Critical**: Dream submission and interpretation flow
3. **High**: Admin CRUD operations
4. **High**: RAG query edge function
5. **Medium**: UI components
6. **Medium**: i18n translations

## UI/UX Improvement Opportunities

### Loading States Inconsistent
- Files: Various pages use different loading patterns
- Issue: Some use `<Spinner>`, some use inline `animate-spin`, some have no loading state
- Fix: Standardize on Skeleton loaders for better UX

### No Error Boundaries
- Files: `packages/ui/src/composed/ErrorBoundary/index.tsx` exists but not used in app
- Issue: Errors crash entire page instead of graceful degradation
- Fix: Wrap page components in ErrorBoundary

### Form Validation Feedback Delayed
- Files: `packages/ui/src/composed/DreamForm/index.tsx:87-113`
- Issue: Validation only runs on submit, not on blur/change
- Fix: Add real-time validation feedback

### No Confirmation Dialogs
- Files: Admin delete operations, scholar review submission
- Issue: Destructive actions happen immediately without confirmation
- Fix: Add confirmation modal component

### RTL Support Incomplete
- Files: Various dashboard pages
- Issue: RTL class applied inconsistently, some elements misaligned
- Fix: Audit all pages in Arabic/Urdu mode, fix alignment issues

### Mobile App Native Feel
- Files: `apps/mobile/` - uses basic React Native components
- Issue: Looks like web app, not native mobile experience
- Fix: Use native navigation patterns, haptic feedback, platform-specific components

---

*Concerns audit: 2026-01-22*
