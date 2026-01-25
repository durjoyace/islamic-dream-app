# Phase 5: Engagement & Growth - Research

**Researched:** 2026-01-25
**Domain:** User retention (streaks, patterns, notifications), Growth (referrals, sharing)
**Confidence:** HIGH

## Summary

Phase 5 implements two complementary systems: **retention features** (streaks, pattern insights, notifications, search/filter) and **growth features** (referrals, social sharing). Research focused on database schema design for streak tracking, expo-notifications for reminders, PostgreSQL full-text search for dream history, referral system architecture, and social sharing patterns.

The standard approach uses PostgreSQL window functions for streak calculation, the existing GIN index on dream_text for search, expo-notifications for scheduled daily reminders, database triggers for atomic referral credit grants, and react-native-view-shot with expo-sharing for social media sharing.

**Primary recommendation:** Implement streaks as computed values from dream_submissions dates (not separate counters), use database-level triggers for referral credit atomicity, leverage existing expo-notifications hook patterns, and build pattern insights using JSONB aggregation on detected_symbols.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| expo-notifications | ~0.27.x | Local scheduled notifications | Already in Expo ecosystem, handles Android 12+ permissions |
| expo-sharing | ~11.10.x | Share files to other apps | Expo official, works with Expo Go |
| react-native-view-shot | ^1.7.0 | Capture view as image | Standard for social card screenshots |
| @supabase/supabase-js | ^2.39.0 | Already installed | Database queries, RPC calls |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| expo-linking | ~6.2.0 | Already installed | Deep link handling for referral URLs |
| expo-clipboard | ~5.0.x | Copy referral code | One-tap copy functionality |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| expo-sharing | react-native-share | More features but requires prebuild, not Expo Go compatible |
| Database streak calc | Client-side calc | Database is source of truth, more reliable |
| Push notifications | Only local notifications | Push adds complexity, local sufficient for reminders |

**Installation:**
```bash
# Mobile app
cd apps/mobile
npx expo install expo-notifications expo-sharing expo-clipboard react-native-view-shot
```

## Architecture Patterns

### Recommended Project Structure
```
packages/api-client/src/hooks/
├── useStreaks.ts           # Streak calculation and protection
├── usePatternInsights.ts   # Recurring themes/symbols
├── useReferrals.ts         # Referral code and invites
├── useDreamSearch.ts       # Full-text search
└── useNotifications.ts     # EXISTING - extend for reminders

apps/mobile/src/
├── components/
│   ├── StreakDisplay.tsx      # Streak counter with fire icon
│   ├── PatternChart.tsx       # Symbol frequency visualization
│   ├── ShareCard.tsx          # Interpretation share card
│   └── ReferralInvite.tsx     # Share referral link UI
└── app/
    ├── (tabs)/insights.tsx    # Pattern insights screen
    └── settings/reminders.tsx # Notification preferences

supabase/migrations/
├── 013_user_streaks.sql       # Streak tracking tables/functions
├── 014_referrals.sql          # Referral system tables
└── 015_notification_prefs.sql # User notification preferences
```

### Pattern 1: Streak Calculation via PostgreSQL Window Functions
**What:** Calculate streaks from dream submission dates, not separate counters
**When to use:** Any streak/consecutive-day tracking
**Example:**
```sql
-- Source: https://www.petergundel.de/postgresql/2023/04/23/streak-calculation-in-postgresql.html
-- Calculate current streak for a user
WITH user_dream_days AS (
  SELECT DISTINCT date_trunc('day', created_at)::date AS dream_date
  FROM dream_submissions
  WHERE user_id = $1
  ORDER BY dream_date DESC
),
streak_groups AS (
  SELECT
    dream_date,
    dream_date - (ROW_NUMBER() OVER (ORDER BY dream_date DESC))::integer AS streak_group
  FROM user_dream_days
)
SELECT COUNT(*) as current_streak
FROM streak_groups
WHERE streak_group = (
  SELECT streak_group FROM streak_groups WHERE dream_date = CURRENT_DATE
  UNION ALL
  SELECT streak_group FROM streak_groups WHERE dream_date = CURRENT_DATE - 1
  LIMIT 1
);
```

### Pattern 2: Streak Protection (Freeze)
**What:** Allow user to "protect" streak before missing a day
**When to use:** Duolingo-style streak freeze feature
**Example:**
```sql
-- User has streak_freezes_available in user_streak_data table
-- When streak would break, consume a freeze instead
CREATE OR REPLACE FUNCTION check_and_update_streak(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_last_dream_date DATE;
  v_streak_freezes INT;
  v_current_streak INT;
BEGIN
  -- Get user's last dream date and freeze count
  SELECT
    (SELECT MAX(date_trunc('day', created_at)::date) FROM dream_submissions WHERE user_id = p_user_id),
    streak_freezes_available,
    current_streak
  INTO v_last_dream_date, v_streak_freezes, v_current_streak
  FROM user_streak_data WHERE user_id = p_user_id;

  -- If missed yesterday but have freeze, consume it
  IF v_last_dream_date = CURRENT_DATE - 2 AND v_streak_freezes > 0 THEN
    UPDATE user_streak_data
    SET streak_freezes_available = streak_freezes_available - 1,
        last_freeze_used = CURRENT_DATE - 1
    WHERE user_id = p_user_id;
    RETURN jsonb_build_object('streak', v_current_streak, 'freeze_used', true);
  END IF;

  RETURN jsonb_build_object('streak', v_current_streak, 'freeze_used', false);
END;
$$ LANGUAGE plpgsql;
```

### Pattern 3: Referral Credit Grant (Atomic)
**What:** Grant credits to both referrer and referred user atomically
**When to use:** Referral reward distribution
**Example:**
```sql
-- Source: https://neon.com/guides/azure-functions-referral-system (pattern adapted)
CREATE OR REPLACE FUNCTION process_referral(
  p_referrer_code TEXT,
  p_new_user_auth_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_referrer_user_id UUID;
BEGIN
  -- Find referrer by code
  SELECT user_id INTO v_referrer_user_id
  FROM referral_codes
  WHERE code = p_referrer_code AND is_active = true;

  IF v_referrer_user_id IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Record referral
  INSERT INTO referrals (referrer_id, referred_auth_id, status)
  VALUES (v_referrer_user_id, p_new_user_auth_id, 'pending');

  -- Grant credit to referred user immediately
  INSERT INTO user_entitlements (user_auth_id, entitlement_id, product_id, is_active, store, last_event_type)
  VALUES (p_new_user_auth_id, 'interpretation_credit', 'referral_bonus', TRUE, 'REFERRAL', 'REFERRAL_SIGNUP');

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Separate function to grant referrer credit when referred user completes action
CREATE OR REPLACE FUNCTION complete_referral(p_referred_auth_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_referrer_id UUID;
BEGIN
  -- Find and update referral to completed
  UPDATE referrals
  SET status = 'completed', completed_at = NOW()
  WHERE referred_auth_id = p_referred_auth_id AND status = 'pending'
  RETURNING referrer_id INTO v_referrer_id;

  IF v_referrer_id IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Grant credit to referrer
  INSERT INTO user_entitlements (user_auth_id, entitlement_id, product_id, is_active, store, last_event_type)
  SELECT auth_id, 'interpretation_credit', 'referral_reward', TRUE, 'REFERRAL', 'REFERRAL_COMPLETE'
  FROM app_users WHERE id = v_referrer_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;
```

### Pattern 4: Local Scheduled Notifications
**What:** Schedule daily reminder at user-selected time
**When to use:** Daily engagement reminders
**Example:**
```typescript
// Source: https://docs.expo.dev/versions/latest/sdk/notifications/
import * as Notifications from 'expo-notifications';

// Configure handler (required for foreground display)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Schedule daily reminder
export async function scheduleDailyReminder(hour: number, minute: number) {
  // Cancel existing reminders first
  await Notifications.cancelAllScheduledNotificationsAsync();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Record Your Dream",
      body: "Don't forget to log your dream while it's fresh!",
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}

// Request permissions (required)
export async function requestNotificationPermissions() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}
```

### Pattern 5: Full-Text Search with Existing GIN Index
**What:** Search dream history using PostgreSQL FTS
**When to use:** Dream search and filter (RET-06)
**Example:**
```typescript
// Leverage existing GIN index on dream_text: idx_dreams_text_search
// Source: https://supabase.com/docs/guides/database/full-text-search

export function useDreamSearch(searchQuery: string, filters?: { dateFrom?: Date; dateTo?: Date }) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['dreams', 'search', user?.id, searchQuery, filters],
    queryFn: async () => {
      if (!supabase || !user) return [];

      let query = supabase
        .from('dream_submissions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Full-text search using existing GIN index
      if (searchQuery) {
        query = query.textSearch('dream_text', searchQuery, {
          type: 'websearch', // Allows natural queries like "water moon"
          config: 'simple',  // Language-agnostic stemming
        });
      }

      // Date filters
      if (filters?.dateFrom) {
        query = query.gte('created_at', filters.dateFrom.toISOString());
      }
      if (filters?.dateTo) {
        query = query.lte('created_at', filters.dateTo.toISOString());
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!user && searchQuery.length >= 2,
  });
}
```

### Pattern 6: Social Share Card Capture
**What:** Capture interpretation card as image and share
**When to use:** GROW-04 social media sharing
**Example:**
```typescript
// Source: https://docs.expo.dev/versions/latest/sdk/captureRef/
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { View, Text } from 'react-native';
import { useRef } from 'react';

export function ShareableInterpretation({ interpretation, dreamText }) {
  const cardRef = useRef(null);

  const handleShare = async () => {
    try {
      // Capture the card as an image
      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
      });

      // Share via system share sheet
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Dream Interpretation',
        });
      }
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  return (
    <View>
      {/* Shareable card - must have collapsable={false} on Android */}
      <View ref={cardRef} collapsable={false} style={styles.shareCard}>
        <Text style={styles.title}>My Dream Interpretation</Text>
        <Text style={styles.dream}>"{dreamText.substring(0, 100)}..."</Text>
        <Text style={styles.interpretation}>{interpretation.substring(0, 200)}...</Text>
        <Text style={styles.watermark}>Islamic Dream App</Text>
      </View>

      <Button onPress={handleShare} title="Share to Social Media" />
    </View>
  );
}
```

### Anti-Patterns to Avoid
- **Client-side streak counters:** Never track streaks in app state; always compute from database
- **Non-atomic referral credits:** Always use database transactions for dual-credit grants
- **Polling for notifications:** Use scheduled local notifications, not background polling
- **Re-implementing search:** Leverage existing GIN index, don't build custom search
- **Synchronous pattern analysis:** Compute pattern insights in batch/background, not on every request

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Streak calculation | Counter increment logic | PostgreSQL window functions | Edge cases (timezone, gaps) handled correctly |
| Referral codes | UUID or random strings | 6-char alphanumeric (62^6 combinations) | Human-readable, shareable, sufficient entropy |
| Notification scheduling | setTimeout/background tasks | expo-notifications scheduler | System-level reliability, survives app close |
| Share images | Manual file handling | expo-sharing + react-native-view-shot | Platform abstraction, proper permissions |
| Full-text search | LIKE queries or client filter | PostgreSQL textSearch with GIN | Already indexed, handles stemming |
| Deep link routing | Manual URL parsing | expo-router (automatic) | Already configured with scheme 'islamic-dream' |

**Key insight:** The project already has significant infrastructure (GIN index on dreams, expo-router with scheme, notification hooks). Phase 5 extends existing patterns rather than building new ones.

## Common Pitfalls

### Pitfall 1: Timezone-Sensitive Streak Calculation
**What goes wrong:** User in different timezone logs dream "yesterday" by their time but "today" by server time, streak breaks incorrectly
**Why it happens:** Server uses UTC, user expects local time
**How to avoid:**
- Store user's timezone preference in app_users
- Calculate streak using user's local date, not server date
- Use `AT TIME ZONE` in PostgreSQL for date comparisons
**Warning signs:** Users complaining about "lost" streaks after midnight

### Pitfall 2: Android Notification Permission Dance
**What goes wrong:** Notifications don't appear on Android 12+
**Why it happens:** Missing SCHEDULE_EXACT_ALARM permission, missing notification channel
**How to avoid:**
- Add expo-notifications plugin to app.json
- Create notification channel before scheduling
- Request permissions explicitly
**Warning signs:** Notifications work on iOS but not Android

### Pitfall 3: Referral Code Collision
**What goes wrong:** Two users get same referral code
**Why it happens:** Insufficient entropy or missing uniqueness constraint
**How to avoid:**
- Use 6-char alphanumeric (62^6 = 56B combinations)
- Add UNIQUE constraint on referral_codes.code
- Retry on collision with exponential backoff
**Warning signs:** Foreign key violations on referral lookup

### Pitfall 4: Pattern Insights Performance
**What goes wrong:** Pattern analysis query takes too long
**Why it happens:** Aggregating detected_symbols JSONB across all user dreams on every request
**How to avoid:**
- Compute pattern insights in background (trigger on new dream)
- Cache results in user_pattern_cache table
- Invalidate/refresh on new dream submission
**Warning signs:** Insights page loading slowly, increased database CPU

### Pitfall 5: Share Card Rendering on Android
**What goes wrong:** react-native-view-shot captures blank or partial image on Android
**Why it happens:** View collapsable optimization removes unmeasured views
**How to avoid:**
- Always use `collapsable={false}` on captured View
- Ensure view is measured before capture
- Test on physical Android devices
**Warning signs:** Works in iOS simulator, blank on Android

### Pitfall 6: Duplicate Referral Credits
**What goes wrong:** User receives multiple referral credits
**Why it happens:** Race condition between checking status and granting credit
**How to avoid:**
- Use database-level atomicity (single UPDATE...RETURNING)
- Add UNIQUE constraint on (referred_auth_id) in referrals table
- Use FOR UPDATE locks in transaction
**Warning signs:** Users have more credits than expected

## Code Examples

Verified patterns from official sources:

### Referral Code Generation
```typescript
// Generate 6-char alphanumeric code
// Source: https://medium.com/@siddhusingh/referral-code-generation-architecture
export function generateReferralCode(): string {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
```

### useStreaks Hook
```typescript
// packages/api-client/src/hooks/useStreaks.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuth } from './useAuth';

export interface StreakData {
  current_streak: number;
  longest_streak: number;
  streak_freezes_available: number;
  last_dream_date: string | null;
  streak_at_risk: boolean; // True if no dream today and have streak
}

export function useStreaks() {
  const { user } = useAuth();

  return useQuery<StreakData>({
    queryKey: ['streaks', user?.id],
    queryFn: async () => {
      if (!supabase || !user) throw new Error('Not authenticated');

      // Call RPC function that computes streak from dream_submissions
      const { data, error } = await supabase.rpc('get_user_streak_data', {
        p_user_id: user.id,
      });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 60 * 1000, // 1 minute
  });
}

export function useProtectStreak() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!supabase || !user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('use_streak_freeze', {
        p_user_id: user.id,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['streaks', user?.id] });
    },
  });
}
```

### usePatternInsights Hook
```typescript
// packages/api-client/src/hooks/usePatternInsights.ts
export interface PatternInsight {
  symbol: string;
  count: number;
  last_seen: string;
  trend: 'increasing' | 'stable' | 'decreasing';
}

export function usePatternInsights() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['patterns', user?.id],
    queryFn: async () => {
      if (!supabase || !user) return { themes: [], symbols: [] };

      // Query aggregated pattern data
      // detected_symbols is JSONB array in dream_submissions
      const { data, error } = await supabase.rpc('get_pattern_insights', {
        p_user_id: user.id,
        p_days: 90, // Look at last 90 days
      });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes - patterns don't change often
  });
}
```

### Progress Visualization Query (RET-05)
```sql
-- Get dream count and themes over time for visualization
CREATE OR REPLACE FUNCTION get_progress_data(
  p_user_id UUID,
  p_period TEXT DEFAULT 'month' -- 'week', 'month', 'year'
)
RETURNS JSONB AS $$
DECLARE
  v_interval INTERVAL;
  v_trunc TEXT;
BEGIN
  -- Set grouping based on period
  CASE p_period
    WHEN 'week' THEN v_interval := '7 days'; v_trunc := 'day';
    WHEN 'month' THEN v_interval := '30 days'; v_trunc := 'week';
    WHEN 'year' THEN v_interval := '365 days'; v_trunc := 'month';
    ELSE v_interval := '30 days'; v_trunc := 'week';
  END CASE;

  RETURN jsonb_build_object(
    'total_dreams', (
      SELECT COUNT(*) FROM dream_submissions WHERE user_id = p_user_id
    ),
    'period_dreams', (
      SELECT COUNT(*) FROM dream_submissions
      WHERE user_id = p_user_id AND created_at > NOW() - v_interval
    ),
    'timeline', (
      SELECT jsonb_agg(jsonb_build_object(
        'period', period,
        'count', dream_count
      ))
      FROM (
        SELECT date_trunc(v_trunc, created_at) AS period, COUNT(*) AS dream_count
        FROM dream_submissions
        WHERE user_id = p_user_id AND created_at > NOW() - v_interval
        GROUP BY period
        ORDER BY period
      ) t
    )
  );
END;
$$ LANGUAGE plpgsql;
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Firebase Dynamic Links | expo-linking + custom backend | 2023 (Firebase deprecated) | Use own domain for referral links |
| Push for reminders | Local scheduled notifications | Always | Simpler, no server, works offline |
| LIKE '%query%' | PostgreSQL full-text search | PostgreSQL 9.6+ | 10-100x faster with GIN index |
| Client streak calc | Database window functions | Best practice | Authoritative, handles edge cases |

**Deprecated/outdated:**
- Firebase Dynamic Links: Shut down in 2025, use expo-linking with own backend
- react-native-share in Expo Go: Requires development build, use expo-sharing instead

## Open Questions

Things that couldn't be fully resolved:

1. **Streak timezone handling**
   - What we know: Need user timezone for correct date boundaries
   - What's unclear: Whether to store in app_users or infer from device
   - Recommendation: Store user timezone in app_users, update on app open

2. **Pattern insight algorithm complexity**
   - What we know: Need to detect recurring symbols from detected_symbols JSONB
   - What's unclear: Exact thresholds for "recurring" (3x? 5x?) and "trend" detection
   - Recommendation: Start with simple frequency count, iterate based on user feedback

3. **Referral link URL structure**
   - What we know: Need shareable URL that opens app or falls back to store
   - What's unclear: Whether to use own domain (app.islamicdream.com/r/CODE) or app store link
   - Recommendation: Own domain with Universal Links/App Links, falls back to store listing

## Sources

### Primary (HIGH confidence)
- [Expo Notifications Documentation](https://docs.expo.dev/versions/latest/sdk/notifications/) - Scheduling API, permissions
- [Expo Sharing Documentation](https://docs.expo.dev/versions/latest/sdk/sharing/) - Share files
- [Supabase Full-Text Search](https://supabase.com/docs/guides/database/full-text-search) - textSearch API
- [Expo Deep Linking](https://docs.expo.dev/linking/into-your-app/) - Scheme configuration

### Secondary (MEDIUM confidence)
- [PostgreSQL Streak Calculation](https://www.petergundel.de/postgresql/2023/04/23/streak-calculation-in-postgresql.html) - Window function pattern
- [Duolingo Streak System Breakdown](https://medium.com/@salamprem49/duolingo-streak-system-detailed-breakdown-design-flow-886f591c953f) - Freeze design
- [Neon Referral System Guide](https://neon.com/guides/azure-functions-referral-system) - Schema pattern
- [react-native-view-shot GitHub](https://github.com/gre/react-native-view-shot) - Capture API

### Tertiary (LOW confidence)
- [Referral Code Generation Architecture](https://medium.com/@siddhusingh/referral-code-generation-architecture-contention-free-scalable-approach-68ea44ee5fb0) - Code generation patterns
- [Trophy Gamification APIs](https://trophy.so/blog/streaks-gamification-case-study) - Streak design psychology

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Using existing Expo/Supabase ecosystem
- Streak architecture: HIGH - Well-documented PostgreSQL patterns
- Referral system: MEDIUM - Adapted from multiple sources, needs validation
- Pattern insights: MEDIUM - Algorithm details need iteration
- Notifications: HIGH - Official Expo documentation
- Social sharing: HIGH - Official expo-sharing + react-native-view-shot

**Research date:** 2026-01-25
**Valid until:** 2026-02-24 (30 days - stable ecosystem)
