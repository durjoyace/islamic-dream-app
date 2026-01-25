-- Pattern Insights and Progress Data functions
-- Provides aggregated symbol frequency data and dream count timelines

-- ============================================================================
-- Function: get_pattern_insights
-- Returns top recurring symbols from user's dreams
-- ============================================================================
CREATE OR REPLACE FUNCTION get_pattern_insights(
  p_user_id UUID,
  p_days INTEGER DEFAULT 90
)
RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- Get symbol frequencies from detected_symbols JSONB array
  SELECT jsonb_build_object(
    'top_symbols', (
      SELECT COALESCE(jsonb_agg(symbol_data ORDER BY symbol_data->>'count' DESC), '[]'::jsonb)
      FROM (
        SELECT jsonb_build_object(
          'symbol', symbol_elem->>'symbol',
          'symbol_id', symbol_elem->>'symbol_id',
          'count', COUNT(*),
          'last_seen', MAX(d.created_at)
        ) AS symbol_data
        FROM dream_submissions d,
          jsonb_array_elements(COALESCE(d.detected_symbols, '[]'::jsonb)) AS symbol_elem
        WHERE d.user_id = p_user_id
          AND d.created_at > NOW() - (p_days || ' days')::interval
          AND d.detected_symbols IS NOT NULL
          AND jsonb_array_length(d.detected_symbols) > 0
        GROUP BY symbol_elem->>'symbol', symbol_elem->>'symbol_id'
        ORDER BY COUNT(*) DESC
        LIMIT 10
      ) AS symbol_data
    ),
    'total_dreams', (
      SELECT COUNT(*) FROM dream_submissions
      WHERE user_id = p_user_id
        AND created_at > NOW() - (p_days || ' days')::interval
    ),
    'period_days', p_days
  ) INTO v_result;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Function: get_progress_data
-- Returns dream count statistics and timeline for visualization
-- ============================================================================
CREATE OR REPLACE FUNCTION get_progress_data(
  p_user_id UUID,
  p_period TEXT DEFAULT 'month'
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
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'period', period,
        'count', dream_count
      ) ORDER BY period), '[]'::jsonb)
      FROM (
        SELECT date_trunc(v_trunc, created_at) AS period, COUNT(*) AS dream_count
        FROM dream_submissions
        WHERE user_id = p_user_id AND created_at > NOW() - v_interval
        GROUP BY date_trunc(v_trunc, created_at)
      ) t
    ),
    'period_type', p_period
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_pattern_insights(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_progress_data(UUID, TEXT) TO authenticated;

-- Add comments for documentation
COMMENT ON FUNCTION get_pattern_insights IS 'Returns top 10 recurring symbols from user dreams within specified time period';
COMMENT ON FUNCTION get_progress_data IS 'Returns dream count statistics and timeline for specified period (week/month/year)';
