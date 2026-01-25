-- Migration: User streak tracking with freeze protection
-- Phase 5-01: Dream streak tracking to boost user engagement

-- User streak data table
-- Stores cached streak values and freeze count
CREATE TABLE user_streak_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES app_users(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  streak_freezes_available INTEGER NOT NULL DEFAULT 1, -- Start with 1 free freeze
  last_freeze_used DATE, -- Date when a freeze was last consumed
  timezone VARCHAR(50) NOT NULL DEFAULT 'UTC', -- User's timezone for date boundary
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast user lookups
CREATE INDEX idx_user_streak_data_user_id ON user_streak_data(user_id);

-- Updated at trigger
CREATE TRIGGER update_user_streak_data_updated_at
  BEFORE UPDATE ON user_streak_data
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate current streak from dream_submissions
-- Uses window functions to group consecutive dates
CREATE OR REPLACE FUNCTION get_user_streak_data(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_streak_data RECORD;
  v_current_streak INTEGER := 0;
  v_longest_streak INTEGER := 0;
  v_last_dream_date DATE;
  v_streak_at_risk BOOLEAN := FALSE;
  v_user_timezone VARCHAR(50);
  v_today DATE;
  v_yesterday DATE;
BEGIN
  -- Get user's timezone and streak data
  SELECT
    timezone,
    streak_freezes_available,
    longest_streak
  INTO v_streak_data
  FROM user_streak_data
  WHERE user_id = p_user_id;

  -- Default to UTC if no record
  v_user_timezone := COALESCE(v_streak_data.timezone, 'UTC');

  -- Get today and yesterday in user's timezone
  v_today := (NOW() AT TIME ZONE v_user_timezone)::date;
  v_yesterday := v_today - INTERVAL '1 day';

  -- Calculate current streak using window functions
  -- This groups consecutive days together by subtracting row number from date
  WITH user_dream_days AS (
    SELECT DISTINCT (ds.created_at AT TIME ZONE v_user_timezone)::date AS dream_date
    FROM dream_submissions ds
    JOIN app_users au ON ds.user_id = au.id
    WHERE au.id = p_user_id
  ),
  streak_groups AS (
    SELECT
      dream_date,
      dream_date - (ROW_NUMBER() OVER (ORDER BY dream_date DESC))::integer AS streak_group
    FROM user_dream_days
  ),
  current_streak_calc AS (
    -- Get the streak group that includes today or yesterday
    SELECT streak_group, COUNT(*) as streak_length
    FROM streak_groups
    WHERE dream_date = v_today OR dream_date = v_yesterday
    GROUP BY streak_group
    ORDER BY streak_group DESC
    LIMIT 1
  )
  SELECT COALESCE(streak_length, 0) INTO v_current_streak
  FROM current_streak_calc;

  -- Get last dream date
  SELECT MAX((ds.created_at AT TIME ZONE v_user_timezone)::date) INTO v_last_dream_date
  FROM dream_submissions ds
  JOIN app_users au ON ds.user_id = au.id
  WHERE au.id = p_user_id;

  -- Determine if streak is at risk (no dream today and have a streak)
  v_streak_at_risk := (v_last_dream_date < v_today AND v_current_streak > 0);

  -- Check if freeze was used yesterday (streak preserved)
  IF v_streak_data.last_freeze_used = v_yesterday AND v_last_dream_date < v_yesterday THEN
    -- Freeze was used, streak is preserved
    v_streak_at_risk := FALSE;
  END IF;

  -- Get longest streak (either from cache or current if larger)
  v_longest_streak := GREATEST(
    COALESCE(v_streak_data.longest_streak, 0),
    v_current_streak
  );

  -- Update cached values if current streak is larger
  IF v_current_streak > COALESCE(v_streak_data.longest_streak, 0) THEN
    UPDATE user_streak_data
    SET longest_streak = v_current_streak,
        current_streak = v_current_streak
    WHERE user_id = p_user_id;
  ELSE
    UPDATE user_streak_data
    SET current_streak = v_current_streak
    WHERE user_id = p_user_id;
  END IF;

  RETURN jsonb_build_object(
    'current_streak', v_current_streak,
    'longest_streak', v_longest_streak,
    'streak_freezes_available', COALESCE(v_streak_data.streak_freezes_available, 1),
    'last_dream_date', v_last_dream_date,
    'streak_at_risk', v_streak_at_risk
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to use a streak freeze
-- Consumes one freeze to protect streak for the current day
CREATE OR REPLACE FUNCTION use_streak_freeze(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_freezes_available INTEGER;
  v_user_timezone VARCHAR(50);
  v_today DATE;
BEGIN
  -- Get user's freeze count and timezone
  SELECT streak_freezes_available, timezone
  INTO v_freezes_available, v_user_timezone
  FROM user_streak_data
  WHERE user_id = p_user_id
  FOR UPDATE; -- Lock row for update

  -- Check if user has freezes available
  IF v_freezes_available IS NULL OR v_freezes_available <= 0 THEN
    RETURN FALSE;
  END IF;

  v_today := (NOW() AT TIME ZONE COALESCE(v_user_timezone, 'UTC'))::date;

  -- Consume one freeze
  UPDATE user_streak_data
  SET streak_freezes_available = streak_freezes_available - 1,
      last_freeze_used = v_today,
      updated_at = NOW()
  WHERE user_id = p_user_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function to create streak data for new users
CREATE OR REPLACE FUNCTION create_user_streak_data()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_streak_data (user_id, streak_freezes_available)
  VALUES (NEW.id, 1)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on app_users creation
CREATE TRIGGER on_user_created_create_streak_data
  AFTER INSERT ON app_users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_streak_data();

-- RLS Policies for user_streak_data
ALTER TABLE user_streak_data ENABLE ROW LEVEL SECURITY;

-- Users can read their own streak data
CREATE POLICY "Users can read own streak data"
  ON user_streak_data
  FOR SELECT
  TO authenticated
  USING (user_id IN (
    SELECT id FROM app_users WHERE auth_id = auth.uid()
  ));

-- Users can update their own timezone
CREATE POLICY "Users can update own timezone"
  ON user_streak_data
  FOR UPDATE
  TO authenticated
  USING (user_id IN (
    SELECT id FROM app_users WHERE auth_id = auth.uid()
  ))
  WITH CHECK (user_id IN (
    SELECT id FROM app_users WHERE auth_id = auth.uid()
  ));

-- Service role can manage all streak data
CREATE POLICY "Service role can manage all streak data"
  ON user_streak_data
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_user_streak_data(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION use_streak_freeze(UUID) TO authenticated;

-- Comments for documentation
COMMENT ON TABLE user_streak_data IS 'Tracks user dream streaks and streak freeze availability';
COMMENT ON FUNCTION get_user_streak_data(UUID) IS 'Calculates and returns user streak data with timezone support';
COMMENT ON FUNCTION use_streak_freeze(UUID) IS 'Consumes one streak freeze to protect streak from breaking';
