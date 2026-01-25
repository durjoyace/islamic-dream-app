-- Referral codes (one per user)
CREATE TABLE referral_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  code VARCHAR(6) UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  total_referrals INTEGER DEFAULT 0,
  successful_referrals INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Referrals tracking
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  referred_auth_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'expired')),
  referred_credit_granted BOOLEAN DEFAULT FALSE,
  referrer_credit_granted BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(referred_auth_id) -- One referral per user
);

-- Indexes
CREATE INDEX idx_referral_codes_code ON referral_codes(code);
CREATE INDEX idx_referral_codes_user ON referral_codes(user_id);
CREATE INDEX idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX idx_referrals_referred ON referrals(referred_auth_id);
CREATE INDEX idx_referrals_status ON referrals(status);

-- Generate 6-char alphanumeric code
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS VARCHAR(6) AS $$
DECLARE
  chars TEXT := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  result VARCHAR(6) := '';
  i INTEGER;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Auto-create referral code for new users
CREATE OR REPLACE FUNCTION handle_new_user_referral_code()
RETURNS TRIGGER AS $$
DECLARE
  new_code VARCHAR(6);
  attempts INTEGER := 0;
BEGIN
  LOOP
    new_code := generate_referral_code();
    BEGIN
      INSERT INTO referral_codes (user_id, code) VALUES (NEW.id, new_code);
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      attempts := attempts + 1;
      IF attempts > 10 THEN
        RAISE EXCEPTION 'Could not generate unique referral code';
      END IF;
    END;
  END LOOP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_app_user_created_referral
  AFTER INSERT ON app_users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user_referral_code();

-- Process referral signup (grants credit to referred user)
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
  WHERE code = p_referrer_code AND is_active = TRUE;

  IF v_referrer_user_id IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Prevent self-referral
  IF EXISTS (SELECT 1 FROM app_users WHERE auth_id = p_new_user_auth_id AND id = v_referrer_user_id) THEN
    RETURN FALSE;
  END IF;

  -- Record referral
  INSERT INTO referrals (referrer_id, referred_auth_id, referred_credit_granted)
  VALUES (v_referrer_user_id, p_new_user_auth_id, TRUE)
  ON CONFLICT (referred_auth_id) DO NOTHING;

  -- Check if insert happened (wasn't already referred)
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Grant credit to referred user (interpretation_credit)
  INSERT INTO user_entitlements (user_auth_id, entitlement_id, product_id, is_active, store, last_event_type)
  VALUES (p_new_user_auth_id, 'interpretation_credit', 'referral_signup_bonus', TRUE, 'REFERRAL', 'REFERRAL_SIGNUP');

  -- Update referrer stats
  UPDATE referral_codes
  SET total_referrals = total_referrals + 1
  WHERE user_id = v_referrer_user_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Complete referral (grants credit to referrer when referred user converts)
-- Called via trigger when referred user submits their first dream interpretation
CREATE OR REPLACE FUNCTION complete_referral(p_referred_auth_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_referrer_id UUID;
  v_referrer_auth_id UUID;
BEGIN
  -- Find and update referral to completed
  UPDATE referrals
  SET status = 'completed',
      referrer_credit_granted = TRUE,
      completed_at = NOW()
  WHERE referred_auth_id = p_referred_auth_id
    AND status = 'pending'
    AND referrer_credit_granted = FALSE
  RETURNING referrer_id INTO v_referrer_id;

  IF v_referrer_id IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Get referrer's auth_id
  SELECT auth_id INTO v_referrer_auth_id
  FROM app_users
  WHERE id = v_referrer_id;

  -- Grant credit to referrer
  INSERT INTO user_entitlements (user_auth_id, entitlement_id, product_id, is_active, store, last_event_type)
  VALUES (v_referrer_auth_id, 'interpretation_credit', 'referral_reward', TRUE, 'REFERRAL', 'REFERRAL_COMPLETE');

  -- Update referrer stats
  UPDATE referral_codes
  SET successful_referrals = successful_referrals + 1
  WHERE user_id = v_referrer_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-complete referral when referred user submits first dream
-- This checks if the user has a pending referral and calls complete_referral
CREATE OR REPLACE FUNCTION on_dream_submission_check_referral()
RETURNS TRIGGER AS $$
DECLARE
  v_user_auth_id UUID;
  v_has_pending_referral BOOLEAN;
BEGIN
  -- Get user's auth_id from app_users
  SELECT auth_id INTO v_user_auth_id
  FROM app_users
  WHERE id = NEW.user_id;

  IF v_user_auth_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Check if this user has a pending referral (only need to complete once)
  SELECT EXISTS(
    SELECT 1 FROM referrals
    WHERE referred_auth_id = v_user_auth_id
      AND status = 'pending'
      AND referrer_credit_granted = FALSE
  ) INTO v_has_pending_referral;

  -- If pending referral exists, complete it (grants credit to referrer)
  IF v_has_pending_referral THEN
    PERFORM complete_referral(v_user_auth_id);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_dream_submission_check_referral
  AFTER INSERT ON dream_submissions
  FOR EACH ROW
  EXECUTE FUNCTION on_dream_submission_check_referral();

-- RLS Policies
ALTER TABLE referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own referral code"
  ON referral_codes FOR SELECT
  USING (user_id = (SELECT id FROM app_users WHERE auth_id = auth.uid()));

CREATE POLICY "Service role manages referral codes"
  ON referral_codes FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Users can read own referrals"
  ON referrals FOR SELECT
  USING (referrer_id = (SELECT id FROM app_users WHERE auth_id = auth.uid()));

CREATE POLICY "Service role manages referrals"
  ON referrals FOR ALL
  USING (auth.role() = 'service_role');

-- Grant execute to authenticated
GRANT EXECUTE ON FUNCTION process_referral TO authenticated;
GRANT EXECUTE ON FUNCTION complete_referral TO service_role;
