# External Integrations

**Analysis Date:** 2026-01-22

## APIs & External Services

### OpenAI

**Purpose:** AI-powered dream interpretation and semantic search

**Services Used:**
- GPT-4 Chat Completions - Generate Islamic dream interpretations
- text-embedding-3-large - Create vector embeddings for RAG pipeline

**SDK/Client:**
- Direct REST API calls (no SDK)
- Client: `supabase/functions/_shared/openai-client.ts`

**Auth:**
- Env var: `OPENAI_API_KEY`
- Bearer token authentication

**Endpoints Called:**
- `POST https://api.openai.com/v1/embeddings`
- `POST https://api.openai.com/v1/chat/completions`

**Usage Pattern:**
```typescript
// Embeddings
const embedding = await createEmbedding(text);  // Returns number[]

// Chat completion
const response = await createChatCompletion(messages, {
  model: "gpt-4",
  temperature: 0.7,
  maxTokens: 1500,
});
```

---

### Pinecone

**Purpose:** Vector database for semantic similarity search

**SDK/Client:**
- Direct REST API calls (no SDK)
- Client: `supabase/functions/_shared/pinecone-client.ts`

**Auth:**
- Env vars: `PINECONE_API_KEY`, `PINECONE_ENVIRONMENT`
- Api-Key header authentication

**Index Configuration:**
- Index name: `PINECONE_INDEX_NAME` (default: `islamic-dream-interpretations`)
- Namespaces by school of thought:
  - `sunni` - Sunni interpretations
  - `shia` - Shia interpretations
  - `south-asian` - South Asian traditions (Deobandi, Barelvi)
  - `shared` - Common symbols across traditions

**Operations:**
- `upsertVectors(vectors, namespace)` - Store embeddings
- `queryVectors(vector, namespace, topK, filter?)` - Similarity search
- `deleteVectors(ids, namespace)` - Remove embeddings

**Base URL Pattern:**
```
https://{INDEX_NAME}-{ENVIRONMENT}.svc.pinecone.io
```

---

### Supabase

**Purpose:** Backend-as-a-Service (database, auth, edge functions, storage)

**SDK/Client:**
- @supabase/supabase-js 2.91.0
- Import: `import { createClient } from "@supabase/supabase-js"`

**Auth:**
- Env vars:
  - `NEXT_PUBLIC_SUPABASE_URL` (public)
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public, RLS-protected)
  - `SUPABASE_SERVICE_ROLE_KEY` (server-side only, bypasses RLS)

**Services Used:**

1. **PostgreSQL Database**
   - Version: 15
   - Extensions: uuid-ossp, pg_trgm, unaccent
   - Tables: schools_of_thought, users, dream_symbols, sources, interpretations, dream_submissions, reviews
   - RLS enabled for all user-facing tables

2. **Authentication**
   - Email/password signup
   - Google OAuth (configured in `supabase/config.toml`)
   - JWT expiry: 3600 seconds
   - Refresh token rotation enabled

3. **Edge Functions**
   - Runtime: Deno
   - Functions:
     - `embed-and-store` - Index interpretations to Pinecone
     - `query-interpretation` - RAG-based dream interpretation

4. **Storage**
   - Enabled with 50MiB file size limit
   - Not actively used in current codebase

5. **Realtime**
   - Enabled (for future use)

**Local Development:**
- API: `http://localhost:54321`
- Studio: `http://localhost:54323`
- Database: `localhost:54322`

---

### Google OAuth

**Purpose:** Social authentication for user sign-in

**Auth:**
- Env vars: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Configured in Supabase Auth

**Callback URL:**
- Local: `http://localhost:54321/auth/v1/callback`
- Production: Configured in Supabase dashboard

**Configuration:** `supabase/config.toml`
```toml
[auth.external.google]
enabled = true
client_id = "env(GOOGLE_CLIENT_ID)"
secret = "env(GOOGLE_CLIENT_SECRET)"
```

---

## Data Storage

### Primary Database

**Provider:** Supabase (PostgreSQL 15)

**Connection:**
- Client: @supabase/supabase-js
- Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

**Schema (key tables):**
- `schools_of_thought` - Islamic schools (Hanafi, Maliki, Shafi'i, etc.)
- `users` - User profiles linked to auth.users
- `dream_symbols` - Dream symbol dictionary (English/Arabic names)
- `sources` - Classical text references (Ibn Sirin, Al-Nablusi, etc.)
- `interpretations` - Symbol interpretations from sources
- `dream_submissions` - User-submitted dreams with AI interpretations
- `reviews` - Scholar review queue

**Migrations:** `supabase/migrations/001-007_*.sql`

### Vector Database

**Provider:** Pinecone

**Connection:**
- Env vars: `PINECONE_API_KEY`, `PINECONE_ENVIRONMENT`, `PINECONE_INDEX_NAME`

**Purpose:** Store and query vector embeddings for semantic search

**Data Stored:**
- Interpretation embeddings (chunked text)
- Metadata: interpretation_id, symbol_id, source_id, school_slug, text_preview

### File Storage

**Provider:** Supabase Storage

**Status:** Enabled but not actively used

**Limit:** 50MiB per file

### Caching

**Provider:** React Query (client-side)

**Pattern:**
- Server state caching with TanStack React Query
- No server-side cache layer currently implemented

---

## Authentication & Identity

### Auth Provider

**Primary:** Supabase Auth

**Methods:**
- Email/password (with confirmation emails)
- Google OAuth

**Configuration:**
- JWT expiry: 3600 seconds (1 hour)
- Refresh token rotation: enabled
- Token reuse interval: 10 seconds

### Session Storage

**Mobile:** expo-secure-store - Encrypted credential storage

---

## Monitoring & Observability

### Error Tracking

**Provider:** None configured

**Current Approach:**
- `console.error()` in edge functions
- Expo error logs

### Logging

**Approach:**
- Edge functions: `console.log()`, `console.error()`
- Client: Standard React Native logging

### Analytics

**Provider:** None configured

---

## CI/CD & Deployment

### Mobile App Hosting

**Provider:** EAS (Expo Application Services)

**Build Commands:**
```bash
pnpm --filter @islamic-dream/mobile build:android  # eas build --platform android
pnpm --filter @islamic-dream/mobile build:ios      # eas build --platform ios
```

### Backend Hosting

**Provider:** Supabase Cloud

**Deployments:**
- Database migrations: `supabase db push`
- Edge functions: `supabase functions deploy`
- Types generation: `supabase gen types typescript`

### CI Pipeline

**Provider:** Not configured

**Recommended:** GitHub Actions for:
- Type checking: `turbo run type-check`
- Linting: `turbo run lint`
- EAS builds on merge to main

---

## Environment Configuration

### Required Environment Variables

**Supabase (required):**
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Public anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Service role key (edge functions)

**OpenAI (required):**
- `OPENAI_API_KEY` - API key for GPT-4 and embeddings

**Pinecone (required):**
- `PINECONE_API_KEY` - API key
- `PINECONE_ENVIRONMENT` - Environment (e.g., us-east-1-aws)
- `PINECONE_INDEX_NAME` - Index name (optional, defaults to "islamic-dream-interpretations")

**Google OAuth (optional):**
- `GOOGLE_CLIENT_ID` - OAuth client ID
- `GOOGLE_CLIENT_SECRET` - OAuth client secret

**App (optional):**
- `NEXT_PUBLIC_APP_URL` - App URL for OAuth redirects

### Secrets Location

**Development:** `.env.local` (not committed)

**Production:**
- Supabase dashboard (edge function secrets)
- EAS Secrets (mobile app)

**Template:** `.env.example`

---

## Webhooks & Callbacks

### Incoming Webhooks

**None currently implemented**

**Planned:**
- Stripe webhooks for premium subscriptions (future)

### Outgoing Callbacks

**OAuth:**
- Google OAuth callback: `/auth/v1/callback`

**Deep Links:**
- App redirect: `NEXT_PUBLIC_APP_URL/auth/callback`

---

## Integration Dependencies

### Critical Path

The following integrations are required for core functionality:

1. **Supabase** - All data storage and authentication
2. **OpenAI** - Dream interpretation AI
3. **Pinecone** - Semantic search for relevant sources

### Optional Integrations

- Google OAuth - Social login (can use email/password without it)
- Supabase Storage - Not currently used
- Supabase Realtime - Not currently used

---

## Rate Limits & Quotas

### OpenAI

- GPT-4: Varies by tier (typically 10K TPM for tier 1)
- Embeddings: Higher limits (typically 1M TPM)
- Monitor: OpenAI dashboard

### Pinecone

- Free tier: 100K vectors, 1 index
- Starter: 1M vectors
- Monitor: Pinecone console

### Supabase

- Free tier: 500MB database, 1GB storage, 2M edge function invocations
- Pro tier: 8GB database, 100GB storage, 2M+ invocations
- Monitor: Supabase dashboard

---

*Integration audit: 2026-01-22*
