-- Enable Row Level Security on all tables
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools_of_thought ENABLE ROW LEVEL SECURITY;
ALTER TABLE sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE dream_symbols ENABLE ROW LEVEL SECURITY;
ALTER TABLE interpretations ENABLE ROW LEVEL SECURITY;
ALTER TABLE dream_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE scholar_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE dream_bookmarks ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's app_user record
CREATE OR REPLACE FUNCTION get_current_app_user_id()
RETURNS UUID AS $$
  SELECT id FROM app_users WHERE auth_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM app_users
    WHERE auth_id = auth.uid() AND role = 'admin'
  )
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function to check if current user is scholar
CREATE OR REPLACE FUNCTION is_scholar()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM app_users
    WHERE auth_id = auth.uid() AND role IN ('scholar', 'admin')
  )
$$ LANGUAGE sql SECURITY DEFINER;

-- =====================
-- APP_USERS POLICIES
-- =====================

-- Users can read their own profile
CREATE POLICY "Users can read own profile"
  ON app_users FOR SELECT
  USING (auth_id = auth.uid());

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON app_users FOR UPDATE
  USING (auth_id = auth.uid())
  WITH CHECK (auth_id = auth.uid());

-- Admins can read all users
CREATE POLICY "Admins can read all users"
  ON app_users FOR SELECT
  USING (is_admin());

-- Admins can update any user
CREATE POLICY "Admins can update any user"
  ON app_users FOR UPDATE
  USING (is_admin());

-- =====================
-- SCHOOLS_OF_THOUGHT POLICIES
-- =====================

-- Everyone can read schools
CREATE POLICY "Everyone can read schools"
  ON schools_of_thought FOR SELECT
  TO authenticated
  USING (TRUE);

-- Only admins can modify schools
CREATE POLICY "Admins can manage schools"
  ON schools_of_thought FOR ALL
  USING (is_admin());

-- =====================
-- SOURCES POLICIES
-- =====================

-- Everyone can read sources
CREATE POLICY "Everyone can read sources"
  ON sources FOR SELECT
  TO authenticated
  USING (TRUE);

-- Only admins can manage sources
CREATE POLICY "Admins can manage sources"
  ON sources FOR ALL
  USING (is_admin());

-- =====================
-- DREAM_SYMBOLS POLICIES
-- =====================

-- Everyone can read symbols
CREATE POLICY "Everyone can read symbols"
  ON dream_symbols FOR SELECT
  TO authenticated
  USING (TRUE);

-- Only admins can manage symbols
CREATE POLICY "Admins can manage symbols"
  ON dream_symbols FOR ALL
  USING (is_admin());

-- =====================
-- INTERPRETATIONS POLICIES
-- =====================

-- Everyone can read interpretations
CREATE POLICY "Everyone can read interpretations"
  ON interpretations FOR SELECT
  TO authenticated
  USING (TRUE);

-- Admins and scholars can create/update interpretations
CREATE POLICY "Scholars can manage interpretations"
  ON interpretations FOR ALL
  USING (is_scholar());

-- =====================
-- DREAM_SUBMISSIONS POLICIES
-- =====================

-- Users can read their own dreams
CREATE POLICY "Users can read own dreams"
  ON dream_submissions FOR SELECT
  USING (user_id = get_current_app_user_id());

-- Users can create their own dreams
CREATE POLICY "Users can create dreams"
  ON dream_submissions FOR INSERT
  WITH CHECK (user_id = get_current_app_user_id());

-- Users can update their own dreams (limited)
CREATE POLICY "Users can update own dreams"
  ON dream_submissions FOR UPDATE
  USING (user_id = get_current_app_user_id())
  WITH CHECK (user_id = get_current_app_user_id());

-- Scholars can read dreams pending review
CREATE POLICY "Scholars can read review queue"
  ON dream_submissions FOR SELECT
  USING (is_scholar() AND review_requested = TRUE);

-- Scholars can update dreams they're reviewing
CREATE POLICY "Scholars can update reviewed dreams"
  ON dream_submissions FOR UPDATE
  USING (is_scholar() AND review_requested = TRUE);

-- Admins can read all dreams
CREATE POLICY "Admins can read all dreams"
  ON dream_submissions FOR SELECT
  USING (is_admin());

-- =====================
-- SCHOLAR_REVIEWS POLICIES
-- =====================

-- Users can read reviews of their dreams
CREATE POLICY "Users can read own dream reviews"
  ON scholar_reviews FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM dream_submissions
      WHERE dream_submissions.id = scholar_reviews.dream_id
      AND dream_submissions.user_id = get_current_app_user_id()
    )
  );

-- Scholars can read their assigned reviews
CREATE POLICY "Scholars can read assigned reviews"
  ON scholar_reviews FOR SELECT
  USING (scholar_id = get_current_app_user_id() OR is_admin());

-- Scholars can create reviews
CREATE POLICY "Scholars can create reviews"
  ON scholar_reviews FOR INSERT
  WITH CHECK (is_scholar());

-- Scholars can update their own reviews
CREATE POLICY "Scholars can update own reviews"
  ON scholar_reviews FOR UPDATE
  USING (scholar_id = get_current_app_user_id() OR is_admin());

-- =====================
-- NOTIFICATIONS POLICIES
-- =====================

-- Users can read their own notifications
CREATE POLICY "Users can read own notifications"
  ON notifications FOR SELECT
  USING (user_id = get_current_app_user_id());

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  USING (user_id = get_current_app_user_id());

-- Service role can create notifications
CREATE POLICY "Service can create notifications"
  ON notifications FOR INSERT
  WITH CHECK (TRUE);

-- =====================
-- DREAM_BOOKMARKS POLICIES
-- =====================

-- Users can manage their own bookmarks
CREATE POLICY "Users can manage own bookmarks"
  ON dream_bookmarks FOR ALL
  USING (user_id = get_current_app_user_id());

-- =====================
-- REVIEW_AUDIT_LOG POLICIES
-- =====================

-- Only admins can read audit logs
CREATE POLICY "Admins can read audit logs"
  ON review_audit_log FOR SELECT
  USING (is_admin());

-- Scholars can read audit logs for their reviews
CREATE POLICY "Scholars can read own review audits"
  ON review_audit_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM scholar_reviews
      WHERE scholar_reviews.id = review_audit_log.review_id
      AND scholar_reviews.scholar_id = get_current_app_user_id()
    )
  );
