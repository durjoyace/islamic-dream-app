-- Scholar Review Credit Consumption Function
--
-- This function atomically consumes a scholar review credit and marks
-- a dream for scholar review. It uses SELECT FOR UPDATE to prevent
-- race conditions where a credit could be consumed but the dream
-- not marked for review (or vice versa).
--
-- Usage: SELECT consume_scholar_review_credit(user_auth_id, dream_id)
-- Returns: TRUE if credit was consumed, FALSE if no active credit available

CREATE OR REPLACE FUNCTION consume_scholar_review_credit(
  p_user_auth_id UUID,
  p_dream_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_credit_id UUID;
BEGIN
  -- Lock and find an active scholar_review_credit entitlement
  -- LIMIT 1 ensures we only consume one credit even if user has multiple
  SELECT id INTO v_credit_id
  FROM user_entitlements
  WHERE user_auth_id = p_user_auth_id
    AND entitlement_id = 'scholar_review_credit'
    AND is_active = TRUE
  LIMIT 1
  FOR UPDATE;

  -- No active credit found
  IF v_credit_id IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Deactivate the credit (consume it)
  UPDATE user_entitlements
  SET is_active = FALSE,
      updated_at = NOW()
  WHERE id = v_credit_id;

  -- Mark dream for scholar review
  UPDATE dream_submissions
  SET review_requested = TRUE,
      review_status = 'pending',
      updated_at = NOW()
  WHERE id = p_dream_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
-- SECURITY DEFINER allows the function to bypass RLS when updating tables
COMMENT ON FUNCTION consume_scholar_review_credit IS
  'Atomically consumes a scholar review credit and marks a dream for review. '
  'Returns TRUE if successful, FALSE if no active credit available. '
  'Uses SELECT FOR UPDATE to prevent race conditions.';
