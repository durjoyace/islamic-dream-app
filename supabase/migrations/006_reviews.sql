-- Scholar Reviews table
CREATE TABLE scholar_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dream_id UUID NOT NULL REFERENCES dream_submissions(id) ON DELETE CASCADE,
  scholar_id UUID NOT NULL REFERENCES app_users(id),
  status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'in_review', 'approved', 'revised', 'rejected')),

  -- Review Content
  scholar_notes TEXT,
  revised_interpretation TEXT,
  corrections JSONB, -- Specific corrections made
  additional_citations JSONB, -- Citations added by scholar

  -- Workflow
  assigned_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ, -- When scholar started reviewing
  reviewed_at TIMESTAMPTZ, -- When review completed

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for reviews
CREATE INDEX idx_reviews_dream ON scholar_reviews(dream_id);
CREATE INDEX idx_reviews_scholar ON scholar_reviews(scholar_id);
CREATE INDEX idx_reviews_status ON scholar_reviews(status);
CREATE INDEX idx_reviews_pending ON scholar_reviews(status) WHERE status IN ('pending', 'in_review');

-- Review Audit Log (tracks all changes for accountability)
CREATE TABLE review_audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  review_id UUID NOT NULL REFERENCES scholar_reviews(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL, -- 'assigned', 'started', 'approved', 'revised', 'rejected', 'reassigned'
  actor_id UUID NOT NULL REFERENCES app_users(id),
  previous_status VARCHAR(20),
  new_status VARCHAR(20),
  notes TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_review ON review_audit_log(review_id);
CREATE INDEX idx_audit_actor ON review_audit_log(actor_id);
CREATE INDEX idx_audit_action ON review_audit_log(action);

-- Function to log review actions
CREATE OR REPLACE FUNCTION log_review_action()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO review_audit_log (review_id, action, actor_id, new_status)
    VALUES (NEW.id, 'created', NEW.scholar_id, NEW.status);
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO review_audit_log (review_id, action, actor_id, previous_status, new_status)
    VALUES (NEW.id, 'status_changed', NEW.scholar_id, OLD.status, NEW.status);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER log_review_changes
  AFTER INSERT OR UPDATE ON scholar_reviews
  FOR EACH ROW
  EXECUTE FUNCTION log_review_action();

-- Notifications table (for informing users of review status)
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL, -- 'review_completed', 'dream_interpreted', 'system'
  title VARCHAR(255) NOT NULL,
  message TEXT,
  data JSONB, -- Additional data like dream_id, review_id
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, read) WHERE read = FALSE;
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
