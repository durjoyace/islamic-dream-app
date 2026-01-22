# Codebase Structure

**Analysis Date:** 2026-01-22

## Directory Layout

```
islamic-dream-app/
├── apps/
│   ├── web/                    # Next.js 14 web application
│   │   ├── app/                # App Router pages and layouts
│   │   │   ├── (auth)/         # Auth route group
│   │   │   ├── (dashboard)/    # User dashboard route group
│   │   │   ├── (scholar)/      # Scholar portal route group
│   │   │   ├── (admin)/        # Admin portal route group
│   │   │   ├── layout.tsx      # Root layout
│   │   │   └── page.tsx        # Landing page
│   │   └── src/
│   │       ├── components/     # Web-specific components
│   │       ├── hooks/          # Web-specific hooks
│   │       └── lib/            # Utilities (supabase client)
│   └── mobile/                 # Expo/React Native application
│       ├── app/                # Expo Router pages
│       │   ├── (tabs)/         # Tab navigation
│       │   ├── dreams/         # Dream detail screens
│       │   ├── symbol/         # Symbol detail screens
│       │   └── login.tsx       # Login modal
│       └── components/         # Mobile-specific components (if any)
├── packages/
│   ├── ui/                     # Shared UI component library
│   │   └── src/
│   │       ├── primitives/     # Basic components (Button, Input, etc.)
│   │       ├── composed/       # Complex components (DreamForm, etc.)
│   │       ├── utils.ts        # cn() classname utility
│   │       └── index.tsx       # Barrel export
│   ├── api-client/             # Data fetching layer
│   │   └── src/
│   │       ├── hooks/          # TanStack Query hooks
│   │       ├── ai/             # RAG client functions
│   │       ├── supabase.ts     # Supabase client config
│   │       ├── query-client.ts # TanStack Query setup
│   │       └── index.ts        # Barrel export
│   ├── types/                  # Shared TypeScript types
│   │   └── src/
│   │       ├── index.ts        # Enums, interfaces, Zod schemas
│   │       └── database.ts     # Supabase generated types
│   ├── i18n/                   # Internationalization
│   │   └── src/
│   │       ├── locales/        # Translation files (en, ar, ur)
│   │       ├── config.ts       # i18next configuration
│   │       ├── provider.tsx    # Language context provider
│   │       └── index.ts        # Barrel export
│   └── config/                 # Shared configuration
│       ├── tsconfig.base.json  # Base TypeScript config
│       ├── tsconfig.react.json # React TypeScript config
│       ├── tailwind.config.js  # Shared Tailwind config
│       └── eslint-preset.js    # Shared ESLint rules
├── supabase/
│   ├── functions/              # Edge Functions (Deno)
│   │   ├── _shared/            # Shared utilities for functions
│   │   │   ├── openai-client.ts
│   │   │   ├── pinecone-client.ts
│   │   │   ├── prompts.ts
│   │   │   └── chunker.ts
│   │   ├── embed-and-store/    # Corpus embedding function
│   │   └── query-interpretation/ # Dream interpretation function
│   └── migrations/             # Database migrations (if any)
├── .planning/                  # GSD planning documents
│   └── codebase/               # Codebase analysis docs
├── package.json                # Root workspace config
├── turbo.json                  # Turborepo configuration
└── pnpm-workspace.yaml         # PNPM workspace definition
```

## Directory Purposes

**apps/web/:**
- Purpose: Primary web application for all user types
- Contains: Next.js 14 App Router pages, web-specific components
- Key files: `app/layout.tsx`, `app/page.tsx`, `src/lib/supabase/client.ts`
- Route groups organize by user role/feature

**apps/mobile/:**
- Purpose: Mobile application for end users
- Contains: Expo Router screens, tab navigation
- Key files: `app/_layout.tsx`, `app/(tabs)/_layout.tsx`
- Simplified feature set compared to web

**packages/ui/:**
- Purpose: Cross-platform design system
- Contains: React components, Tailwind utilities
- Key files: `src/index.tsx` (exports), `src/primitives/`, `src/composed/`
- Components work in both web and mobile contexts

**packages/api-client/:**
- Purpose: Data access layer with caching
- Contains: TanStack Query hooks, Supabase client
- Key files: `src/hooks/useDreams.ts`, `src/hooks/useAuth.ts`, `src/ai/rag.ts`
- Demo mode support for development without backend

**packages/types/:**
- Purpose: TypeScript type definitions
- Contains: Enums, interfaces, Zod validation schemas
- Key files: `src/index.ts` (domain types), `src/database.ts` (generated)
- Auto-generated database types via Supabase CLI

**packages/i18n/:**
- Purpose: Multi-language support
- Contains: Translation JSON files, i18next config
- Key files: `src/config.ts`, `src/locales/en/`, `src/locales/ar/`, `src/locales/ur/`
- RTL support for Arabic and Urdu

**packages/config/:**
- Purpose: Shared build/lint configuration
- Contains: TypeScript, ESLint, Tailwind configs
- Key files: `tsconfig.base.json`, `tailwind.config.js`
- Extended by all packages and apps

**supabase/functions/:**
- Purpose: Serverless backend logic (Deno runtime)
- Contains: Edge functions for RAG pipeline
- Key files: `query-interpretation/index.ts`, `embed-and-store/index.ts`
- Shared utilities in `_shared/` directory

## Key File Locations

**Entry Points:**
- `apps/web/app/layout.tsx`: Web app root layout with providers
- `apps/mobile/app/_layout.tsx`: Mobile app root layout
- `packages/api-client/src/index.ts`: API client exports
- `packages/ui/src/index.tsx`: UI component exports

**Configuration:**
- `package.json`: Monorepo scripts, dependencies
- `turbo.json`: Build pipeline configuration
- `apps/web/next.config.js`: Next.js configuration
- `apps/mobile/app.json`: Expo configuration

**Core Logic:**
- `supabase/functions/query-interpretation/index.ts`: AI interpretation generation
- `supabase/functions/embed-and-store/index.ts`: Vector embedding storage
- `packages/api-client/src/hooks/useDreams.ts`: Dream submission logic
- `packages/api-client/src/hooks/useAuth.ts`: Authentication logic

**Testing:**
- No test files detected in current codebase

**Types:**
- `packages/types/src/index.ts`: All domain types and Zod schemas
- `packages/types/src/database.ts`: Supabase-generated database types

## Naming Conventions

**Files:**
- Components: PascalCase (`Button.tsx`, `DreamForm.tsx`)
- Hooks: camelCase with `use` prefix (`useDreams.ts`, `useAuth.ts`)
- Utilities: camelCase (`chunker.ts`, `prompts.ts`)
- Config: kebab-case or camelCase (`query-client.ts`, `tailwind.config.js`)

**Directories:**
- Features: kebab-case (`api-client`, `embed-and-store`)
- Components: PascalCase for composed (`DreamForm/`, `FidelityBadge/`)
- Route groups: parentheses with kebab-case (`(auth)`, `(dashboard)`)

**Variables/Functions:**
- Functions: camelCase (`createEmbedding`, `queryVectors`)
- Constants: UPPER_SNAKE_CASE (`DEMO_DREAMS`, `PINECONE_BASE_URL`)
- Types/Interfaces: PascalCase (`DreamSubmission`, `FidelityLevel`)

## Where to Add New Code

**New Feature (User-facing):**
- Primary code: `apps/web/app/(dashboard)/[feature-name]/page.tsx`
- Shared components: `packages/ui/src/composed/[ComponentName]/index.tsx`
- Data hooks: `packages/api-client/src/hooks/use[Feature].ts`
- Types: `packages/types/src/index.ts`

**New API/Backend Logic:**
- Edge function: `supabase/functions/[function-name]/index.ts`
- Shared utilities: `supabase/functions/_shared/[utility].ts`

**New UI Component:**
- Primitive (basic): `packages/ui/src/primitives/[Name].tsx`
- Composed (complex): `packages/ui/src/composed/[Name]/index.tsx`
- Export in: `packages/ui/src/index.tsx`

**New Translation:**
- English: `packages/i18n/src/locales/en/[namespace].json`
- Arabic: `packages/i18n/src/locales/ar/[namespace].json`
- Urdu: `packages/i18n/src/locales/ur/[namespace].json`

**New Hook:**
- Auth/user: `packages/api-client/src/hooks/useAuth.ts`
- Dreams: `packages/api-client/src/hooks/useDreams.ts`
- Dictionary: `packages/api-client/src/hooks/useDictionary.ts`
- Admin: `packages/api-client/src/hooks/useAdmin.ts`
- Export in: `packages/api-client/src/index.ts`

**Mobile Screen:**
- Tab screen: `apps/mobile/app/(tabs)/[name].tsx`
- Detail screen: `apps/mobile/app/[feature]/[id].tsx`

## Special Directories

**supabase/functions/_shared/:**
- Purpose: Shared utilities for edge functions
- Generated: No
- Committed: Yes
- Contains: OpenAI client, Pinecone client, prompts, text chunker

**.planning/:**
- Purpose: GSD methodology planning documents
- Generated: Partially (by mapping commands)
- Committed: Yes (for team reference)

**node_modules/:**
- Purpose: Installed dependencies
- Generated: Yes (by pnpm install)
- Committed: No

**.turbo/:**
- Purpose: Turborepo cache
- Generated: Yes (by turbo)
- Committed: No

**apps/web/.next/:**
- Purpose: Next.js build output
- Generated: Yes (by next build)
- Committed: No

## Route Organization (apps/web)

**Route Groups:**
- `(auth)/`: Login, register, callback, onboarding
- `(dashboard)/`: Dreams (submit, history, [id]), dictionary, settings
- `(scholar)/`: Review queue, individual review
- `(admin)/`: Dashboard, corpus management, symbols, interpretations

**Dynamic Routes:**
- `[id]`: Dream detail, review detail
- `[slug]`: Dictionary symbol detail

## Package Dependencies

```
packages/config
    ↓ (extends)
packages/types ← packages/ui
    ↓              ↓
packages/api-client ←
    ↓
packages/i18n
    ↓
apps/web, apps/mobile
```

---

*Structure analysis: 2026-01-22*
