# Architecture

**Analysis Date:** 2026-01-22

## Pattern Overview

**Overall:** Monorepo with Client-Server Separation + Serverless Backend (RAG Pipeline)

**Key Characteristics:**
- Turborepo monorepo with PNPM workspaces for shared code
- Dual frontend apps (Next.js web + Expo mobile) sharing packages
- Supabase backend (PostgreSQL + Auth + Edge Functions)
- RAG (Retrieval-Augmented Generation) pipeline for AI interpretations
- School-of-thought-aware vector search with Pinecone
- Fidelity scoring system for interpretation trustworthiness

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENTS                                         │
├─────────────────────────────────┬───────────────────────────────────────────┤
│         apps/web (Next.js)      │         apps/mobile (Expo)                │
│  ┌─────────────┬──────────────┐ │  ┌─────────────────────────────────────┐  │
│  │ (dashboard) │  (scholar)   │ │  │  (tabs): submit, history, profile   │  │
│  │ (auth)      │  (admin)     │ │  │  dreams/[id], symbol/[slug], login  │  │
│  └─────────────┴──────────────┘ │  └─────────────────────────────────────┘  │
└─────────────────────────────────┴───────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         SHARED PACKAGES                                      │
├─────────────────┬─────────────┬─────────────┬─────────────┬─────────────────┤
│ packages/ui     │ packages/   │ packages/   │ packages/   │ packages/       │
│                 │ api-client  │ types       │ i18n        │ config          │
│ Primitives:     │             │             │             │                 │
│ Button, Input,  │ Supabase    │ Zod schemas │ i18next     │ tsconfig        │
│ Card, Badge...  │ client      │ TypeScript  │ en/ar/ur    │ eslint          │
│                 │             │ interfaces  │ locales     │ tailwind        │
│ Composed:       │ TanStack    │             │             │                 │
│ DreamForm,      │ Query hooks │ Database    │ RTL support │                 │
│ FidelityBadge,  │             │ generated   │             │                 │
│ InterpretCard   │ RAG client  │ types       │             │                 │
└─────────────────┴─────────────┴─────────────┴─────────────┴─────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         SUPABASE BACKEND                                     │
├─────────────────────────────────┬───────────────────────────────────────────┤
│         PostgreSQL              │           Edge Functions                   │
│  ┌──────────────────────────┐  │  ┌─────────────────────────────────────┐   │
│  │ app_users                │  │  │ query-interpretation                │   │
│  │ schools_of_thought       │  │  │  - Embeds dream text via OpenAI     │   │
│  │ sources                  │  │  │  - Queries Pinecone for sources     │   │
│  │ dream_symbols            │  │  │  - Generates GPT-4 interpretation   │   │
│  │ interpretations          │  │  │  - Calculates fidelity score        │   │
│  │ dream_submissions        │  │  └─────────────────────────────────────┘   │
│  │ scholar_reviews          │  │  ┌─────────────────────────────────────┐   │
│  └──────────────────────────┘  │  │ embed-and-store                     │   │
│                                 │  │  - Chunks interpretation text       │   │
│  Supabase Auth                  │  │  - Creates OpenAI embeddings        │   │
│  (user, scholar, admin roles)   │  │  - Upserts to Pinecone namespace   │   │
│                                 │  └─────────────────────────────────────┘   │
└─────────────────────────────────┴───────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      EXTERNAL SERVICES                                       │
├─────────────────────────────────┬───────────────────────────────────────────┤
│         OpenAI                  │             Pinecone                       │
│  text-embedding-3-large         │  Index: islamic-dream-interpretations     │
│  gpt-4 (interpretation gen)     │  Namespaces: sunni, shia, south-asian,   │
│                                 │              shared                        │
└─────────────────────────────────┴───────────────────────────────────────────┘
```

## Layers

**Presentation Layer (apps/):**
- Purpose: User interfaces for web and mobile
- Location: `apps/web/`, `apps/mobile/`
- Contains: React/React Native components, pages, routing
- Depends on: packages/ui, packages/api-client, packages/i18n
- Used by: End users (dreamers, scholars, admins)

**Shared UI Layer (packages/ui):**
- Purpose: Cross-platform design system
- Location: `packages/ui/src/`
- Contains: Primitives (Button, Input, Card) and Composed (DreamForm, FidelityBadge)
- Depends on: packages/types, Tailwind CSS
- Used by: apps/web, apps/mobile

**Data Access Layer (packages/api-client):**
- Purpose: Centralized data fetching and mutations
- Location: `packages/api-client/src/`
- Contains: TanStack Query hooks, Supabase client, RAG functions
- Depends on: packages/types, @supabase/supabase-js, @tanstack/react-query
- Used by: apps/web, apps/mobile

**Business Logic Layer (supabase/functions):**
- Purpose: RAG pipeline, AI interpretation generation
- Location: `supabase/functions/`
- Contains: Edge functions for embed-and-store, query-interpretation
- Depends on: OpenAI API, Pinecone SDK, Supabase client
- Used by: packages/api-client

**Persistence Layer (Supabase):**
- Purpose: PostgreSQL database, authentication, file storage
- Contains: Tables (app_users, dream_symbols, interpretations, dream_submissions, scholar_reviews)
- Depends on: Supabase platform
- Used by: supabase/functions, packages/api-client

## Data Flow

**Dream Submission Flow:**

```
User (Web/Mobile)
        │
        ▼
┌─────────────────┐    Submit dream text + context + school preference
│ DreamForm       │───────────────────────────────────────────────────►
│ (packages/ui)   │
└─────────────────┘
        │
        ▼
┌─────────────────┐    1. Insert dream_submission (status: pending)
│ useSubmitDream  │───────────────────────────────────────────────────►
│ (api-client)    │    2. Invoke query-interpretation edge function
└─────────────────┘
        │
        ▼
┌─────────────────────────────────────────────────────────────────────┐
│              query-interpretation (Supabase Edge Function)          │
├─────────────────────────────────────────────────────────────────────┤
│ 1. Create embedding for dream text (OpenAI text-embedding-3-large) │
│ 2. Query Pinecone for relevant interpretations                      │
│    - Query school-specific namespace (sunni/shia/south-asian)       │
│    - Also query "shared" namespace for common symbols               │
│ 3. Fetch source details from Supabase (interpretations table)       │
│ 4. Build prompt with retrieved sources                              │
│ 5. Call GPT-4 to generate interpretation                           │
│ 6. Extract citations from response                                  │
│ 7. Calculate fidelity score (citations, quotes, verified scholars)  │
│ 8. Update dream_submission with interpretation, citations, fidelity │
└─────────────────────────────────────────────────────────────────────┘
        │
        ▼
User sees interpretation with fidelity badge and citations
```

**Corpus Embedding Flow (Admin):**

```
Admin adds new interpretation
        │
        ▼
┌─────────────────┐    Insert to interpretations table
│ useCreateInterp │───────────────────────────────────────────────────►
│ (api-client)    │    Invoke embed-and-store edge function
└─────────────────┘
        │
        ▼
┌─────────────────────────────────────────────────────────────────────┐
│              embed-and-store (Supabase Edge Function)               │
├─────────────────────────────────────────────────────────────────────┤
│ 1. Fetch interpretation with symbol, source, school data           │
│ 2. Build text: Symbol name + Interpretation text + Source info     │
│ 3. Chunk text (500 chars, 50 overlap) respecting sentence bounds   │
│ 4. Create embeddings for each chunk (OpenAI)                       │
│ 5. Determine namespace based on school (sunni/shia/south-asian)    │
│ 6. Upsert vectors to Pinecone with metadata                        │
│ 7. Mark interpretation as embedding_stored in Supabase             │
└─────────────────────────────────────────────────────────────────────┘
```

**Scholar Review Flow:**

```
Scholar views review queue (dreams where review_requested=true)
        │
        ▼
┌─────────────────┐
│ ScholarReview   │  View dream, AI interpretation, citations
│ Page            │
└─────────────────┘
        │
        ▼
Scholar decision: Approve / Revise / Reject
        │
        ▼
┌─────────────────────────────────────────────────────────────────────┐
│ useSubmitScholarReview                                              │
├─────────────────────────────────────────────────────────────────────┤
│ 1. Insert scholar_reviews record                                    │
│ 2. Update dream_submission.review_status                            │
│ 3. If revised: Update dream_submission.ai_interpretation            │
└─────────────────────────────────────────────────────────────────────┘
```

**State Management:**
- TanStack Query for server state (caching, invalidation, optimistic updates)
- React state for UI state (forms, modals)
- Supabase Auth for authentication state
- Demo mode fallback when Supabase credentials unavailable

## Key Abstractions

**School of Thought:**
- Purpose: Islamic jurisprudence tradition for interpretation context
- Examples: `packages/types/src/index.ts` (SchoolOfThought enum)
- Pattern: Used for filtering, namespacing vectors, prompts
- Values: sunni_hanafi, sunni_maliki, sunni_shafii, sunni_hanbali, shia_jafari, shia_ismaili, south_asian_deobandi, south_asian_barelvi

**Fidelity Level:**
- Purpose: Trust indicator for AI-generated interpretations
- Examples: `packages/types/src/index.ts` (FidelityLevel), `packages/ui/src/composed/FidelityBadge/`
- Pattern: Calculated from citation count, direct quotes, verified scholars
- Values: verified (80+), scholarly (60-79), interpreted (40-59), speculative (<40)

**Dream Submission:**
- Purpose: User's dream with context and AI interpretation
- Examples: `packages/types/src/index.ts` (DreamSubmission interface)
- Pattern: Created pending → AI interprets → optionally reviewed by scholar
- Lifecycle: pending → in_review → approved/revised/rejected

**RAG Context:**
- Purpose: Retrieved chunks for grounding AI interpretation
- Examples: `supabase/functions/_shared/prompts.ts`
- Pattern: School-specific namespace query + shared namespace
- Structure: Array of chunks with source metadata, total tokens

## Entry Points

**Web Application:**
- Location: `apps/web/app/layout.tsx` (root layout)
- Triggers: Browser navigation, Next.js routing
- Responsibilities: App shell, providers (QueryClient, I18n), auth context

**Mobile Application:**
- Location: `apps/mobile/app/_layout.tsx` (root layout)
- Triggers: App launch, Expo Router navigation
- Responsibilities: Navigation stack, providers, native status bar

**Edge Functions:**
- Location: `supabase/functions/query-interpretation/index.ts`, `supabase/functions/embed-and-store/index.ts`
- Triggers: supabase.functions.invoke() from api-client
- Responsibilities: RAG pipeline, vector operations

**API Client:**
- Location: `packages/api-client/src/index.ts` (barrel export)
- Triggers: Import by apps
- Responsibilities: Export hooks (useAuth, useDreams, useDictionary, useAdmin)

## Error Handling

**Strategy:** Layered error handling with user-friendly fallbacks

**Patterns:**
- TanStack Query retry with exponential backoff (3 retries, 4xx excluded)
- Demo mode fallback when Supabase unavailable
- Edge function try/catch with error responses
- UI ErrorBoundary with fallback components

**Error Handler:** `packages/api-client/src/error-handler.ts`
- Standardizes error format
- Logs errors with context
- Provides user-friendly messages

## Cross-Cutting Concerns

**Logging:**
- console.error in edge functions and api-client
- Structured error context in error-handler.ts

**Validation:**
- Zod schemas in packages/types for input validation
- Client-side validation in DreamForm component
- Edge function parameter validation

**Authentication:**
- Supabase Auth via packages/api-client/src/hooks/useAuth.ts
- Role-based access: user, scholar, admin
- Row-level security in Supabase (user_id matching)

**Internationalization:**
- packages/i18n with i18next
- Supported: en (English), ar (Arabic), ur (Urdu)
- RTL support for Arabic/Urdu
- Namespaced translations: common, auth, dictionary, dreams

---

*Architecture analysis: 2026-01-22*
