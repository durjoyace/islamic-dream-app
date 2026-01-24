-- Review Notification Trigger
--
-- This migration adds a database trigger to automatically create
-- notifications when scholar reviews complete. It supports:
-- - Status change from pending/in_review to approved/revised/rejected
-- - Direct insert with completion status (edge case)
-- - Enables Supabase Realtime for notifications table

-- Function to create notification when scholar review completes
CREATE OR REPLACE FUNCTION notify_review_complete()
RETURNS TRIGGER AS $$
BEGIN
  -- Only trigger when status changes TO a completion state FROM a non-completion state
  IF NEW.status IN ('approved', 'revised', 'rejected')
     AND (OLD.status IS NULL OR OLD.status IN ('pending', 'in_review')) THEN

    INSERT INTO notifications (user_id, type, title, message, data)
    SELECT
      ds.user_id,
      'review_completed',
      CASE NEW.status
        WHEN 'approved' THEN 'Scholar Review Complete'
        WHEN 'revised' THEN 'Interpretation Revised by Scholar'
        WHEN 'rejected' THEN 'Scholar Review Feedback'
      END,
      CASE NEW.status
        WHEN 'approved' THEN 'Your dream interpretation has been verified by a scholar'
        WHEN 'revised' THEN 'A scholar has revised your dream interpretation'
        WHEN 'rejected' THEN 'A scholar has provided feedback on your interpretation'
      END,
      jsonb_build_object(
        'dream_id', NEW.dream_id,
        'review_id', NEW.id,
        'status', NEW.status
      )
    FROM dream_submissions ds
    WHERE ds.id = NEW.dream_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger on scholar_reviews table for status changes
DROP TRIGGER IF EXISTS on_review_status_change ON scholar_reviews;

CREATE TRIGGER on_review_status_change
  AFTER UPDATE ON scholar_reviews
  FOR EACH ROW
  EXECUTE FUNCTION notify_review_complete();

-- Also trigger on INSERT for direct completion (edge case)
DROP TRIGGER IF EXISTS on_review_created_complete ON scholar_reviews;

CREATE TRIGGER on_review_created_complete
  AFTER INSERT ON scholar_reviews
  FOR EACH ROW
  WHEN (NEW.status IN ('approved', 'revised', 'rejected'))
  EXECUTE FUNCTION notify_review_complete();

-- Add index on notifications for type filtering
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- Enable realtime for notifications table (required for Supabase Realtime)
-- Note: This may fail if already added, which is fine
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
EXCEPTION
  WHEN duplicate_object THEN
    NULL; -- Already added, ignore
END $$;

-- Add comment for documentation
COMMENT ON FUNCTION notify_review_complete IS
  'Creates a notification for the user when their dream review is completed by a scholar. '
  'Triggered on INSERT or UPDATE when status changes to approved/revised/rejected. '
  'Uses SECURITY DEFINER to access dream_submissions table.';
