-- Notification preferences (for cross-device sync)
CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  daily_reminder_enabled BOOLEAN DEFAULT FALSE,
  reminder_hour INTEGER DEFAULT 7 CHECK (reminder_hour >= 0 AND reminder_hour <= 23),
  reminder_minute INTEGER DEFAULT 0 CHECK (reminder_minute >= 0 AND reminder_minute <= 59),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX idx_notification_prefs_user ON notification_preferences(user_id);

-- Updated at trigger
CREATE TRIGGER update_notification_prefs_updated_at
  BEFORE UPDATE ON notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- RLS
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own notification preferences"
  ON notification_preferences FOR ALL
  USING (user_id = (SELECT id FROM app_users WHERE auth_id = auth.uid()))
  WITH CHECK (user_id = (SELECT id FROM app_users WHERE auth_id = auth.uid()));

-- Auto-create preferences row for new users
CREATE OR REPLACE FUNCTION handle_new_user_notification_prefs()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO notification_preferences (user_id)
  VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_app_user_created_notification_prefs
  AFTER INSERT ON app_users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user_notification_prefs();
