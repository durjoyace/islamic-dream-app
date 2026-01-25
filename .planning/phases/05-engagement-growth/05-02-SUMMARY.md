---
phase: 05-engagement-growth
plan: 02
subsystem: user-engagement
tags: [pattern-insights, progress-visualization, data-aggregation, react-native]

dependency-graph:
  requires: ["05-01"]
  provides: ["pattern-insights-system", "progress-data-hooks", "insights-tab"]
  affects: ["future-gamification", "user-analytics"]

tech-stack:
  added: []
  patterns:
    - "JSONB aggregation for symbol frequency"
    - "PostgreSQL window functions for timeline grouping"
    - "Configurable time period hooks"
    - "Pull-to-refresh data sync"

key-files:
  created:
    - "supabase/migrations/016_pattern_insights.sql"
    - "packages/api-client/src/hooks/usePatternInsights.ts"
    - "apps/mobile/src/components/PatternChart.tsx"
    - "apps/mobile/app/(tabs)/insights.tsx"
  modified:
    - "packages/api-client/src/index.ts"
    - "apps/mobile/app/(tabs)/_layout.tsx"

decisions:
  - id: "pattern-aggregation-approach"
    choice: "JSONB array elements with GROUP BY for symbol counting"
    rationale: "Leverages existing detected_symbols structure without schema changes"
  - id: "timeline-grouping"
    choice: "date_trunc with configurable granularity (day/week/month)"
    rationale: "Provides appropriate detail level for each time period"
  - id: "migration-number"
    choice: "016 instead of 014"
    rationale: "014 already used by referrals, maintain sequential ordering"

metrics:
  duration: "3 min"
  completed: "2026-01-25"
---

# Phase 5 Plan 2: Pattern Insights Summary

Pattern insights showing recurring dream symbols with progress visualization via Insights tab.

## One-liner

PostgreSQL JSONB aggregation for symbol frequency with configurable time periods and timeline visualization in new Insights tab.

## What Was Built

### Database Layer (016_pattern_insights.sql)
- **get_pattern_insights RPC**: Aggregates detected_symbols JSONB to find top 10 recurring symbols
  - Input: user_id, days (default 90)
  - Returns: top_symbols array with count/last_seen, total_dreams, period_days
- **get_progress_data RPC**: Returns dream count statistics and timeline
  - Input: user_id, period (week/month/year)
  - Returns: total_dreams, period_dreams, timeline array with period/count

### API Client Layer (usePatternInsights.ts)
- **usePatternInsights hook**: Fetches recurring symbol data
  - Configurable lookback period (default 90 days)
  - Demo mode support with realistic mock data
  - 5-minute stale time
- **useProgressData hook**: Fetches dream count timeline
  - Period options: week, month, year
  - Demo mode with sample timeline data
- **Exported types**: PatternInsight, PatternData, ProgressData, TimelineEntry

### UI Layer (Insights Tab)
- **PatternChart component**: Horizontal bar chart for symbol frequencies
  - Dynamic bar widths based on relative counts
  - Empty state handling
- **Insights screen features**:
  - Streak achievement banner (longest streak)
  - Period selector (week/month/year)
  - Stats cards: total dreams, period dreams, current streak
  - Activity timeline with vertical bar visualization
  - Recurring symbols section with PatternChart
  - Info card explaining feature
  - Pull-to-refresh support

## Key Code Paths

```
User opens Insights tab
    -> usePatternInsights() fetches symbol data
    -> useProgressData(period) fetches timeline
    -> useStreaks() provides streak data (from 05-01)
    -> PatternChart renders symbol frequency bars
    -> Timeline section renders vertical activity bars
```

## Dependencies Used

- From 05-01: useStreaks hook (displays longest streak as achievement)
- Existing: dream_submissions.detected_symbols JSONB column
- Existing: @tanstack/react-query for data fetching

## Commits

| Hash | Type | Description |
|------|------|-------------|
| 9175438 | feat | Add pattern insights database functions |
| 7ab41d4 | feat | Add usePatternInsights and useProgressData hooks |
| 012542b | feat | Add Insights tab with pattern chart and progress stats |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Migration file numbering**
- **Found during:** Task 1
- **Issue:** Plan specified 014_pattern_insights.sql but 014 already exists (referrals)
- **Fix:** Used 016_pattern_insights.sql as next available number
- **Files modified:** supabase/migrations/016_pattern_insights.sql
- **Commit:** 9175438

## Decisions Made

1. **JSONB aggregation approach**: Used jsonb_array_elements to expand detected_symbols and GROUP BY symbol name, providing accurate frequency counts without schema changes.

2. **Timeline grouping granularity**:
   - Week period: group by day
   - Month period: group by week
   - Year period: group by month

3. **Tab icon**: Used asterisk (*) character for Insights tab icon to maintain consistency with other Unicode characters in the app (avoiding emoji inconsistency issues).

## Verification Results

- [x] Database: Both RPC functions have valid SQL syntax
- [x] Hooks: TypeScript types match RPC return values, compilation passes
- [x] UI: Insights tab added to navigation, renders patterns and progress
- [x] Key links verified: usePatternInsights() called in insights.tsx, rpc('get_pattern_insights') called in hook

## Success Criteria Met

- [x] User can access Insights tab from navigation (position after History, before Credits)
- [x] Recurring symbols displayed with frequency visualization (PatternChart component)
- [x] Progress stats show total dreams and period breakdown (stats cards + timeline)
- [x] Empty states shown when user has no dreams (empty timeline, empty chart)
- [x] Data refreshes with pull-to-refresh gesture

## Next Phase Readiness

Ready for 05-05 (Social Sharing). Pattern insights can be included in share cards to show user's dream journey statistics.

## Files Changed

```
supabase/migrations/016_pattern_insights.sql (new)    - Database RPC functions
packages/api-client/src/hooks/usePatternInsights.ts (new) - React Query hooks
packages/api-client/src/index.ts (modified)          - Export new hooks
apps/mobile/src/components/PatternChart.tsx (new)    - Bar chart component
apps/mobile/app/(tabs)/insights.tsx (new)            - Insights tab screen
apps/mobile/app/(tabs)/_layout.tsx (modified)        - Add Insights tab to nav
```
