-- User Entitlements table (tracks active subscriptions/purchases from RevenueCat)
CREATE TABLE user_entitlements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_auth_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entitlement_id VARCHAR(100) NOT NULL, -- e.g., 'premium_access', 'interpretation_credit'
  product_id VARCHAR(255), -- RevenueCat product ID
  is_active BOOLEAN DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  store VARCHAR(50), -- 'PLAY_STORE', 'APP_STORE', 'STRIPE'
  environment VARCHAR(20) DEFAULT 'PRODUCTION',
  last_event_type VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_auth_id, entitlement_id)
);

-- Subscription Events table (audit log of all RevenueCat webhook events)
CREATE TABLE subscription_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  product_id VARCHAR(255),
  entitlement_ids JSONB,
  store VARCHAR(50),
  environment VARCHAR(20),
  event_timestamp TIMESTAMPTZ NOT NULL,
  raw_payload JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for user_entitlements
CREATE INDEX idx_user_entitlements_user_id ON user_entitlements(user_auth_id);
CREATE INDEX idx_user_entitlements_active ON user_entitlements(is_active) WHERE is_active = TRUE;

-- Indexes for subscription_events
CREATE INDEX idx_subscription_events_user ON subscription_events(user_auth_id);
CREATE INDEX idx_subscription_events_type ON subscription_events(event_type);

-- Updated at trigger for user_entitlements
CREATE TRIGGER update_user_entitlements_updated_at
  BEFORE UPDATE ON user_entitlements
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE user_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;

-- =====================
-- USER_ENTITLEMENTS POLICIES
-- =====================

-- Users can read their own entitlements
CREATE POLICY "Users can read own entitlements"
  ON user_entitlements FOR SELECT
  USING (user_auth_id = auth.uid());

-- Service role can manage all entitlements (for webhook)
-- Note: service_role bypasses RLS by default, but explicit policy for clarity
CREATE POLICY "Service role can manage entitlements"
  ON user_entitlements FOR ALL
  USING (auth.role() = 'service_role');

-- =====================
-- SUBSCRIPTION_EVENTS POLICIES
-- =====================

-- Only service role can write to subscription_events (webhook audit log)
CREATE POLICY "Service role can insert subscription events"
  ON subscription_events FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- Only service role can read subscription events
CREATE POLICY "Service role can read subscription events"
  ON subscription_events FOR SELECT
  USING (auth.role() = 'service_role');

-- Admins can read subscription events for debugging
CREATE POLICY "Admins can read subscription events"
  ON subscription_events FOR SELECT
  USING (is_admin());
