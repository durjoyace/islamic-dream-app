---
phase: 05
plan: 01
subsystem: engagement
tags: [streaks, gamification, retention, postgresql]

dependency-graph:
  requires:
    - 03: User dream submission flow
    - 01-01: app_users table structure
  provides:
    - User streak tracking with timezone support
    - Streak freeze protection mechanism
    - StreakDisplay UI component
  affects:
    - 05-02: Pattern insights (may use streak data)
    - 05-05: Push notifications (streak reminders)

tech-stack:
  added: []
  patterns:
    - PostgreSQL window functions for streak calculation
    - RPC functions with timezone-aware date handling
    - Trigger for automatic user data initialization

key-files:
  created:
    - supabase/migrations/013_user_streaks.sql
    - packages/api-client/src/hooks/useStreaks.ts
    - packages/ui/src/composed/StreakDisplay/index.tsx
  modified:
    - packages/api-client/src/index.ts
    - packages/ui/src/index.tsx
    - apps/web/app/(dashboard)/dreams/history/page.tsx

decisions:
  - id: STREAK-01
    decision: Compute streaks from dream_submissions using PostgreSQL window functions
    rationale: Database is source of truth, handles edge cases like timezone boundaries
    alternatives: Client-side counter (rejected - unreliable), cached counter (rejected - sync complexity)
  - id: STREAK-02
    decision: Store user timezone in user_streak_data table
    rationale: Needed for accurate date boundary calculation per user
    alternatives: Infer from device (rejected - inconsistent)
  - id: STREAK-03
    decision: Start each user with 1 free streak freeze
    rationale: Reduces frustration from first missed day, encourages engagement

metrics:
  duration: 4min
  completed: 2026-01-25
---

# Phase 5 Plan 01: Dream Streak Tracking Summary

Dream streak tracking with streak freeze protection, calculated server-side using PostgreSQL window functions with user timezone support.

## What Was Built

### 1. Database Schema (013_user_streaks.sql)
- **user_streak_data table**: Stores cached streak values, freeze count, and user timezone
- **get_user_streak_data RPC**: Calculates current streak using window functions on consecutive dream submission dates
- **use_streak_freeze RPC**: Atomic operation to consume a streak freeze
- **Trigger**: Auto-creates streak data row with 1 free freeze when user signs up
- **RLS policies**: Users can read/update own data, service role has full access

### 2. API Client Hooks (useStreaks.ts)
- **useStreaks hook**: Fetches streak data from get_user_streak_data RPC
- **useProtectStreak mutation**: Calls use_streak_freeze RPC with cache invalidation
- **Demo mode support**: Returns mock data (3-day streak, 7-day best, 1 freeze)
- **Type exports**: StreakData interface for type-safe consumption

### 3. UI Component (StreakDisplay)
- **Visual design**: Gradient amber background with fire icon and streak count
- **Freeze indicator**: Shows available freezes with snowflake icon
- **At-risk warning**: Appears when streak is at risk with protect button
- **Props interface**: currentStreak, longestStreak, freezesAvailable, streakAtRisk, callbacks
- **Loading state**: Shows spinner during data fetch

### 4. Integration
- Added StreakDisplay to dream history page above stats section
- Connected to useStreaks and useProtectStreak hooks
- TypeScript compilation passes across all packages

## Technical Details

### Streak Calculation Algorithm
```sql
WITH user_dream_days AS (
  SELECT DISTINCT (created_at AT TIME ZONE timezone)::date AS dream_date
  FROM dream_submissions
  WHERE user_id = p_user_id
),
streak_groups AS (
  SELECT
    dream_date,
    dream_date - (ROW_NUMBER() OVER (ORDER BY dream_date DESC))::integer AS streak_group
  FROM user_dream_days
)
-- Count days in group containing today or yesterday
```

This pattern groups consecutive dates by subtracting row number from date, making same-streak days share a streak_group value.

### Streak At Risk Logic
- `streak_at_risk = TRUE` when:
  - User has a current streak > 0
  - No dream logged today
  - No freeze used yesterday (which would preserve the streak)

### Timezone Handling
- User timezone stored in user_streak_data.timezone (default 'UTC')
- All date comparisons use `AT TIME ZONE` for accurate boundaries
- Prevents "lost streak" bugs around midnight

## Commits

| Hash | Type | Description |
|------|------|-------------|
| 7c4284a | feat | Create streak database schema and RPC functions |
| b98f041 | feat | Create useStreaks hook in api-client |
| 87220d6 | feat | Create StreakDisplay component and integrate into dream history |

## Verification

- [x] Database: Migration file with correct SQL syntax
- [x] Hook: TypeScript compilation passes in api-client
- [x] UI: StreakDisplay component renders with 156 lines (> 40 minimum)
- [x] Integration: useStreaks() called in dream history page
- [x] Pattern: RPC call to get_user_streak_data verified

## Deviations from Plan

None - plan executed exactly as written.

## Next Phase Readiness

Ready for:
- **05-02 Pattern Insights**: Can build on similar database + hook pattern
- **05-03 Daily Reminders**: Streak data available for reminder notifications
- **05-05 Progress Visualization**: Streak data contributes to progress metrics

No blockers identified.
