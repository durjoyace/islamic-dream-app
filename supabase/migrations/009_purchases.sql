-- Purchase History table (stores completed payments for receipt display)
CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_auth_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_session_id VARCHAR(255),           -- Stripe checkout session ID
  stripe_payment_intent_id VARCHAR(255),    -- For direct charges if needed later
  revenuecat_transaction_id VARCHAR(255),   -- For mobile purchases
  amount INTEGER NOT NULL,                  -- Amount in cents
  currency VARCHAR(3) NOT NULL DEFAULT 'usd',
  product_type VARCHAR(50) NOT NULL,        -- 'interpretation_credit', 'scholar_review', etc.
  quantity INTEGER DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'completed',  -- 'completed', 'refunded'
  store VARCHAR(50) NOT NULL,               -- 'STRIPE', 'APP_STORE', 'PLAY_STORE'
  receipt_url TEXT,                         -- Stripe receipt URL
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for efficient queries
CREATE INDEX idx_purchases_user ON purchases(user_auth_id);
CREATE INDEX idx_purchases_created ON purchases(created_at DESC);
CREATE INDEX idx_purchases_stripe_session ON purchases(stripe_session_id) WHERE stripe_session_id IS NOT NULL;

-- Enable Row Level Security
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

-- =====================
-- PURCHASES POLICIES
-- =====================

-- Users can read their own purchases (for receipt display)
CREATE POLICY "Users can read own purchases"
  ON purchases FOR SELECT
  USING (user_auth_id = auth.uid());

-- Service role can insert/update all purchases (for webhooks)
-- Note: service_role bypasses RLS by default, but explicit policy for clarity
CREATE POLICY "Service role can manage purchases"
  ON purchases FOR ALL
  USING (auth.role() = 'service_role');
