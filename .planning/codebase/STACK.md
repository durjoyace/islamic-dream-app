# Technology Stack

**Analysis Date:** 2026-01-22

## Languages

**Primary:**
- TypeScript 5.9.3 - All application code (mobile app, packages, edge functions)

**Secondary:**
- SQL - Database migrations and queries (`supabase/migrations/*.sql`)
- JavaScript - Config files (`packages/config/*.js`)

## Runtime

**Environment:**
- Node.js >= 18.0.0 (specified in `package.json` engines)
- Deno (Supabase Edge Functions runtime, std@0.177.0)

**Package Manager:**
- pnpm 8.15.0 (specified in `package.json` packageManager)
- Lockfile: `pnpm-lock.yaml` (present, lockfileVersion 6.0)
- Workspace config: `pnpm-workspace.yaml`

## Monorepo Structure

**Build Orchestration:**
- Turborepo 2.7.5 - Task runner and build caching
- Config: `turbo.json`

**Workspaces:**
```
apps/
  mobile/              # Expo React Native app
packages/
  api-client/          # Supabase + React Query hooks
  config/              # Shared ESLint, TypeScript, Tailwind configs
  i18n/                # Internationalization with i18next
  types/               # Shared TypeScript types + Zod schemas
  ui/                  # Shared UI components
```

## Frontend Stack (Mobile)

**Framework:**
- Expo 50.0.21 - React Native development platform
- React Native 0.73.0 - Cross-platform mobile framework
- React 18.2.0 - UI library

**Routing:**
- Expo Router 3.4.10 - File-based routing for React Native

**Styling:**
- NativeWind 2.0.11 - Tailwind CSS for React Native
- Tailwind CSS 3.4.19 (dev dependency)
- Custom Islamic color palette (green, gold, cream) in `packages/config/tailwind.config.js`

**State Management:**
- TanStack React Query 5.90.19 - Server state management and caching

**Data Validation:**
- Zod 3.25.76 - Runtime schema validation (`packages/types/`)

**Internationalization:**
- i18next 23.16.8 - Translation framework
- react-i18next 14.1.3 - React bindings
- Multi-language support (English, Arabic, Urdu planned)

**Expo Modules:**
- expo-constants ~15.4.6 - App constants and config
- expo-linking ~6.2.2 - Deep linking
- expo-router ~3.4.0 - Navigation
- expo-secure-store ~12.8.0 - Secure credential storage
- expo-status-bar ~1.11.0 - Status bar customization
- react-native-safe-area-context 4.8.2 - Safe area handling
- react-native-screens ~3.29.0 - Native navigation primitives

## Backend Stack

**Database & Auth:**
- Supabase - Backend-as-a-Service platform
  - PostgreSQL 15 (major_version in `supabase/config.toml`)
  - Auth with email/password + Google OAuth
  - Row Level Security (RLS)
  - Realtime subscriptions enabled
  - Storage (50MiB file limit)

**Client SDK:**
- @supabase/supabase-js 2.91.0 - JavaScript client
- @supabase/ssr 0.1.0 - Server-side rendering helpers (available in node_modules)

**PostgreSQL Extensions:**
- uuid-ossp - UUID generation
- pg_trgm - Fuzzy text search (trigram matching)
- unaccent - Accent-insensitive search

**Edge Functions:**
- Deno runtime (Supabase Edge Functions)
- Location: `supabase/functions/`
- Functions:
  - `embed-and-store/` - Create and store embeddings for interpretations
  - `query-interpretation/` - RAG-based dream interpretation
  - `_shared/` - Shared utilities (OpenAI, Pinecone clients, prompts, chunker)

## AI/ML Stack

**Language Model:**
- OpenAI GPT-4 - Dream interpretation generation
  - Model: `gpt-4`
  - Temperature: 0.7
  - Max tokens: 1500
  - Client: Direct REST API calls (`supabase/functions/_shared/openai-client.ts`)

**Embeddings:**
- OpenAI text-embedding-3-large - Vector embeddings for semantic search
  - Used for both corpus indexing and query embedding
  - Client: `supabase/functions/_shared/openai-client.ts`

**Vector Database:**
- Pinecone - Vector similarity search
  - Index: `islamic-dream-interpretations` (configurable)
  - Namespaces: `sunni`, `shia`, `south-asian`, `shared` (by school of thought)
  - Operations: upsert, query, delete
  - Client: `supabase/functions/_shared/pinecone-client.ts`

**RAG Pipeline:**
- Text chunking: 500 chars with 50 char overlap (`supabase/functions/_shared/chunker.ts`)
- Top-K retrieval: 10 from school namespace + 5 from shared
- Fidelity scoring: verified/scholarly/interpreted/speculative levels

## Dev Tooling

**TypeScript:**
- TypeScript 5.9.3 - Type checking
- Strict mode enabled
- Base config: `packages/config/tsconfig.base.json`
- React config: `packages/config/tsconfig.react.json`

**Linting:**
- ESLint with TypeScript plugin
- Prettier integration (extends "prettier")
- Shared preset: `packages/config/eslint-preset.js`
- Rules: no-unused-vars (error), no-explicit-any (warn), no-console (warn)

**Build:**
- Babel 7.28.6 (for React Native)
- EAS Build (Expo Application Services) for production builds

## Utility Libraries

**UI Utilities:**
- clsx 2.1.1 - Conditional className composition (`packages/ui/`)
- tailwind-merge 2.6.0 - Merge Tailwind classes without conflicts (`packages/ui/`)

**Form Handling:**
- react-hook-form 7.71.1 (available in node_modules)

## Configuration

**Environment Variables:**
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL        # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY   # Public anon key
SUPABASE_SERVICE_ROLE_KEY       # Service role key (server-side only)

# OpenAI
OPENAI_API_KEY                  # API key for GPT-4 and embeddings

# Pinecone
PINECONE_API_KEY                # Pinecone API key
PINECONE_ENVIRONMENT            # Pinecone environment (e.g., us-east-1-aws)
PINECONE_INDEX_NAME             # Index name (default: islamic-dream-interpretations)

# OAuth
GOOGLE_CLIENT_ID                # Google OAuth client ID
GOOGLE_CLIENT_SECRET            # Google OAuth secret

# App
NEXT_PUBLIC_APP_URL             # App URL for redirects
```

**Example file:** `.env.example`

## Platform Requirements

**Development:**
- Node.js >= 18.0.0
- pnpm 8.15.0
- Supabase CLI (for local development and migrations)
- Expo CLI (for mobile development)
- iOS Simulator / Android Emulator

**Production:**
- Supabase Cloud (database, auth, edge functions)
- Pinecone Cloud (vector database)
- OpenAI API access
- EAS Build for app store builds

## Version Summary

| Package | Version | Purpose |
|---------|---------|---------|
| expo | 50.0.21 | React Native platform |
| react | 18.2.0 | UI library |
| react-native | 0.73.0 | Mobile framework |
| typescript | 5.9.3 | Type system |
| turbo | 2.7.5 | Monorepo build |
| @supabase/supabase-js | 2.91.0 | Database client |
| @tanstack/react-query | 5.90.19 | Data fetching |
| zod | 3.25.76 | Schema validation |
| i18next | 23.16.8 | Internationalization |
| nativewind | 2.0.11 | Tailwind for RN |
| tailwindcss | 3.4.19 | CSS framework |

---

*Stack analysis: 2026-01-22*
