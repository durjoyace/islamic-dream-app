---
phase: "05-04"
plan: "Referral System"
subsystem: "growth"
tags: ["referrals", "credits", "sharing", "triggers"]

dependency-graph:
  requires:
    - "02-01 (entitlements system for credit grants)"
    - "03-04 (onboarding for new user flow)"
  provides:
    - "Referral codes table with unique 6-char codes"
    - "process_referral RPC for applying codes"
    - "complete_referral trigger on dream submission"
    - "useReferralCode, useApplyReferral hooks"
    - "ReferralInvite component for mobile"
    - "Web referrals page with stats and history"
  affects:
    - "Future: A/B testing for referral rewards"
    - "Future: Referral analytics dashboard"

tech-stack:
  added:
    - "expo-clipboard@~5.0.1 (one-tap copy)"
  patterns:
    - "Database trigger for automatic referral completion"
    - "Double-sided rewards (referrer and referred)"
    - "6-char alphanumeric code generation with collision handling"

key-files:
  created:
    - "supabase/migrations/014_referrals.sql"
    - "packages/api-client/src/hooks/useReferrals.ts"
    - "apps/mobile/src/components/ReferralInvite.tsx"
    - "apps/web/app/(dashboard)/referrals/page.tsx"
  modified:
    - "packages/api-client/src/index.ts"
    - "apps/mobile/app/(tabs)/profile.tsx"
    - "apps/mobile/package.json"

decisions:
  - id: "referral-code-format"
    choice: "6-char alphanumeric (62^6 combinations)"
    rationale: "Human-readable, shareable, sufficient entropy for millions of users"
  - id: "referral-completion-trigger"
    choice: "Database trigger on dream_submissions INSERT"
    rationale: "Automatic, atomic credit grant without app-level coordination"
  - id: "double-sided-rewards"
    choice: "Referred gets credit on signup, referrer gets credit on first dream"
    rationale: "Incentivizes both sharing and conversion/engagement"
  - id: "migration-number"
    choice: "014_referrals.sql (not 016 as plan specified)"
    rationale: "Sequential ordering after existing 013_user_streaks.sql"

metrics:
  duration: "8 min"
  completed: "2026-01-25"
---

# Phase 05 Plan 04: Referral System Summary

Double-sided referral rewards with automatic credit grants via database triggers.

## What Was Built

### Database Layer (014_referrals.sql)
- **referral_codes table**: One unique 6-char code per user, auto-generated on user creation
- **referrals table**: Tracks referral status (pending/completed/expired) and credit grants
- **generate_referral_code()**: Creates random 6-char alphanumeric codes with collision retry
- **handle_new_user_referral_code()**: Trigger function that auto-creates codes for new users
- **process_referral(code, auth_id)**: RPC that validates code, grants credit to referred user
- **complete_referral(auth_id)**: Grants credit to referrer when referred user submits first dream
- **on_dream_submission_check_referral**: Trigger that auto-calls complete_referral on dream INSERT

### API Client Hooks (useReferrals.ts)
- **useReferralCode()**: Fetches user's unique code and referral stats
- **useReferralHistory()**: Lists all referrals made by user with status
- **useApplyReferral()**: Mutation to apply referral code during signup
- **getReferralLink(code)**: Generates shareable URL

### Mobile UI (ReferralInvite.tsx)
- Code display with large monospace font
- One-tap copy via expo-clipboard
- System share sheet integration
- Referral stats display (completed/pending)

### Web UI (referrals/page.tsx)
- Full referral management page
- Copy link with Web Share API fallback
- Stats visualization (total/completed)
- Referral history with status badges
- "How it works" explanation section

## Referral Flow

```
1. User A shares code "ABC123" with friend
2. User B signs up and applies code
   -> process_referral grants User B 1 interpretation credit
   -> referral record created with status 'pending'
3. User B submits their first dream
   -> on_dream_submission_check_referral trigger fires
   -> complete_referral grants User A 1 interpretation credit
   -> referral status updated to 'completed'
```

## Key Design Decisions

### Code Generation
- 6 characters from [0-9A-Za-z] = 62^6 = 56 billion combinations
- Retry loop handles collision (up to 10 attempts)
- UNIQUE constraint ensures database-level safety

### Credit Grant Atomicity
- All credit operations use INSERT INTO user_entitlements
- SECURITY DEFINER functions run with elevated privileges
- Database triggers ensure completion happens atomically with dream submission

### Self-Referral Prevention
- process_referral checks if auth_id matches referrer's user
- Returns FALSE without creating referral record

### Idempotency
- UNIQUE(referred_auth_id) prevents duplicate referral records
- ON CONFLICT DO NOTHING handles repeat applications
- complete_referral checks status='pending' before granting

## Commits

| Commit | Description |
|--------|-------------|
| cc9f355 | feat(05-04): create referral database schema and functions |
| 01616ec | feat(05-04): create referral hooks for api-client |
| 36b6ae7 | feat(05-04): create referral UI for mobile and web |

## Verification Results

- [x] referral_codes table with unique 6-char codes
- [x] process_referral grants credit to referred user
- [x] complete_referral grants credit to referrer via dream trigger
- [x] useReferralCode hook fetches user's code
- [x] useApplyReferral calls process_referral RPC
- [x] ReferralInvite component with copy and share
- [x] Web referrals page with stats and history

## Deviations from Plan

### Migration Number Change
- **Plan specified:** 016_referrals.sql
- **Actual:** 014_referrals.sql
- **Reason:** Existing migrations go up to 013_user_streaks.sql, sequential numbering required

## Next Phase Readiness

No blockers. Referral system is complete and ready for:
- Integration with onboarding flow (apply code during signup)
- Deep link handling for referral URLs
- Analytics dashboard for referral performance
