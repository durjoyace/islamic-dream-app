# Islamic Dream Interpretation App

AI-powered dream interpretation based on classical Islamic sources, with scholar review workflow.

## Tech Stack

- **Frontend**: Next.js 14 (Web) + Expo/React Native (Mobile)
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions, Storage)
- **AI/RAG**: OpenAI GPT-4 + text-embedding-3-large + Pinecone
- **Monorepo**: Turborepo + PNPM

## Project Structure

```
islamic-dream-app/
├── apps/
│   ├── web/                 # Next.js 14 web app
│   └── mobile/              # Expo React Native app
├── packages/
│   ├── ui/                  # Shared UI components
│   ├── types/               # TypeScript types + Zod schemas
│   ├── api-client/          # Supabase client + React Query hooks
│   ├── i18n/                # Internationalization (AR, EN, UR)
│   └── config/              # Shared configs
└── supabase/
    ├── functions/           # Edge Functions (RAG pipeline)
    └── migrations/          # Database migrations
```

## Prerequisites

- Node.js 18+
- PNPM 8+
- Supabase CLI
- Expo CLI (for mobile development)

## Getting Started

### 1. Clone and Install

```bash
git clone <repository-url>
cd islamic-dream-app
pnpm install
```

### 2. Environment Setup

Create `.env.local` files in `apps/web` and `apps/mobile`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# OpenAI
OPENAI_API_KEY=your-openai-key

# Pinecone
PINECONE_API_KEY=your-pinecone-key
PINECONE_ENVIRONMENT=your-environment
PINECONE_INDEX_NAME=islamic-dream-interpretations
```

### 3. Database Setup

```bash
# Start local Supabase
supabase start

# Apply migrations
supabase db push

# Or apply to remote
supabase db push --db-url "your-database-url"
```

### 4. Deploy Edge Functions

```bash
supabase functions deploy embed-and-store
supabase functions deploy query-interpretation
```

### 5. Run Development Servers

```bash
# Run all apps
pnpm dev

# Run web only
pnpm dev --filter=web

# Run mobile only
pnpm dev --filter=mobile
```

## Features

### User Features
- Dream submission with school of thought selection
- AI-powered interpretation with citations from classical sources
- Fidelity scoring (verified, scholarly, interpreted, speculative)
- Dream history and bookmarks
- Multilingual support (Arabic, English, Urdu with RTL)

### Scholar Features
- Review queue for AI interpretations
- Approve, revise, or reject interpretations
- Add scholarly notes
- Audit trail for all actions

### Admin Features
- Corpus management (add sources, symbols, interpretations)
- User management
- Analytics dashboard
- Embedding management for RAG

## Architecture

### RAG Pipeline

1. **Embedding**: When admins add interpretations, they are chunked and embedded using OpenAI's `text-embedding-3-large`
2. **Storage**: Embeddings are stored in Pinecone with namespaces per school of thought
3. **Retrieval**: User dream queries are embedded and matched against the vector database
4. **Generation**: GPT-4 generates interpretations using retrieved context with citations

### Fidelity Scoring

- **Verified (90-100)**: Direct quote from primary source
- **Scholarly (70-89)**: Scholarly consensus with multiple sources
- **Interpreted (40-69)**: Based on principles with some sources
- **Speculative (0-39)**: Limited textual support

### Schools of Thought

- Sunni (Hanafi, Maliki, Shafi'i, Hanbali)
- Shia (Twelver, Ismaili, Zaydi)
- South Asian (Deobandi, Barelvi)

## Deployment

### Web (Vercel)

```bash
# Build and deploy
pnpm build --filter=web
vercel deploy
```

### Mobile (EAS)

```bash
cd apps/mobile
eas build --platform all
eas submit
```

### Supabase

Migrations and functions deploy automatically via GitHub Actions (if configured).

## Development Commands

```bash
# Install dependencies
pnpm install

# Run development
pnpm dev

# Build all packages
pnpm build

# Type check
pnpm typecheck

# Lint
pnpm lint

# Format
pnpm format
```

## API Hooks

The `@islamic-dream/api-client` package exports React Query hooks:

```typescript
// Authentication
useAuth()
useUserProfile()
useUpdateProfile()

// Dictionary
useSearchSymbols(query)
useSymbolBySlug(slug)
useSymbolCategories()

// Dreams
useDreamHistory()
useDreamById(id)
useSubmitDream()
useDreamStats()

// Admin
useAdminStats()
useSources()
useCreateSource()

// Scholar
useReviewQueue()
useSubmitScholarReview()
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

MIT
