---
phase: 02-payment-infrastructure
plan: 01
subsystem: payments
tags: [revenuecat, webhook, entitlements, supabase, react-query]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: Supabase client, auth hooks, demo mode pattern
provides:
  - user_entitlements database table for tracking subscriptions
  - subscription_events audit log table
  - RevenueCat webhook handler Edge Function
  - useEntitlements and useCanInterpret client hooks
affects: [02-02-paywall-ui, 02-03-stripe-integration]

# Tech tracking
tech-stack:
  added: []
  patterns: [webhook-based entitlement sync, audit log pattern]

key-files:
  created:
    - supabase/migrations/008_entitlements.sql
    - supabase/functions/revenuecat-webhook/index.ts
    - packages/api-client/src/hooks/useEntitlements.ts
  modified:
    - packages/api-client/src/index.ts

key-decisions:
  - "Entitlements keyed by (user_auth_id, entitlement_id) for upsert idempotency"
  - "CANCELLATION does not revoke - only EXPIRATION does"
  - "Demo mode returns 1 free interpretation credit"

patterns-established:
  - "Webhook authorization via env var comparison"
  - "Audit log all webhook events regardless of processing outcome"
  - "Entitlement hooks follow useAuth demo mode pattern"

# Metrics
duration: 2min
completed: 2026-01-23
---

# Phase 02 Plan 01: Entitlements & Webhook Summary

**RevenueCat webhook handler with entitlements database and client hooks for subscription tracking**

## Performance

- **Duration:** 2 min
- **Started:** 2026-01-23T19:02:15Z
- **Completed:** 2026-01-23T19:04:28Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- Database schema for user_entitlements and subscription_events with proper indexes and RLS
- Edge Function webhook handler that processes granting (INITIAL_PURCHASE, RENEWAL) and revoking (EXPIRATION) events
- Client hooks useEntitlements and useCanInterpret with React Query and demo mode support

## Task Commits

Each task was committed atomically:

1. **Task 1: Create entitlements database schema** - `6ea323b` (feat)
2. **Task 2: Implement RevenueCat webhook handler** - `68e9ad6` (feat)
3. **Task 3: Create useEntitlements client hook** - `1e9998c` (feat)

## Files Created/Modified

- `supabase/migrations/008_entitlements.sql` - Database schema for entitlements and audit log
- `supabase/functions/revenuecat-webhook/index.ts` - Webhook handler for RevenueCat events
- `packages/api-client/src/hooks/useEntitlements.ts` - Client hooks for entitlement checking
- `packages/api-client/src/index.ts` - Export new hooks

## Decisions Made

1. **Entitlement idempotency via composite key** - UNIQUE constraint on (user_auth_id, entitlement_id) allows safe upserts from webhook retries
2. **CANCELLATION preserves access** - Per RevenueCat semantics, cancellation only disables auto-renew; EXPIRATION is when access ends
3. **Demo mode provides 1 free credit** - Matches free tier concept while enabling development without Supabase

## Deviations from Plan

None - plan executed exactly as written.

## User Setup Required

**External services require manual configuration.** The following needs to be set up:

### RevenueCat Configuration

1. **Create RevenueCat project**
   - Location: RevenueCat Dashboard -> Projects -> Create New

2. **Generate webhook authorization key**
   - Create a secure random string (32+ characters)
   - Set as `REVENUECAT_WEBHOOK_AUTH` in Supabase Edge Functions secrets

3. **Configure webhook URL**
   - Location: RevenueCat Dashboard -> Project Settings -> Integrations -> Webhooks
   - URL: `https://[your-project-ref].supabase.co/functions/v1/revenuecat-webhook`

4. **Set webhook authorization header**
   - Location: RevenueCat Dashboard -> Webhooks -> Authorization header
   - Value: Same as `REVENUECAT_WEBHOOK_AUTH` env var

### Environment Variables

| Variable | Source |
|----------|--------|
| `REVENUECAT_WEBHOOK_AUTH` | Generate secure random string (32+ chars) |

### Verification

Test webhook with curl:
```bash
curl -X POST https://[project-ref].supabase.co/functions/v1/revenuecat-webhook \
  -H "Content-Type: application/json" \
  -H "Authorization: [your-auth-key]" \
  -d '{"api_version":"1.0","event":{"type":"TEST","app_user_id":"test"}}'
```

## Next Phase Readiness

- Entitlements infrastructure ready for paywall UI integration (02-02)
- useCanInterpret hook ready for gating interpretation requests
- Webhook ready to receive events once RevenueCat is configured

---
*Phase: 02-payment-infrastructure*
*Completed: 2026-01-23*
