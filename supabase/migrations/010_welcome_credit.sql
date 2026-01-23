-- Migration: Grant welcome credit to new users
-- Implements ONBD-03: New user receives free interpretation credit on signup
--
-- This trigger fires AFTER INSERT on app_users (which is created by handle_new_user()
-- trigger on auth.users). This ensures the auth_id exists before we reference it.

-- Grant welcome credit to new users
CREATE OR REPLACE FUNCTION grant_welcome_credit()
RETURNS TRIGGER AS $$
BEGIN
  -- Only grant if user doesn't already have any entitlements
  -- (prevents duplicate grants on re-runs or edge cases)
  IF NOT EXISTS (
    SELECT 1 FROM public.user_entitlements
    WHERE user_auth_id = NEW.auth_id
  ) THEN
    INSERT INTO public.user_entitlements (
      user_auth_id,
      entitlement_id,
      product_id,
      is_active,
      store,
      environment,
      last_event_type
    ) VALUES (
      NEW.auth_id,
      'interpretation_credit',
      'welcome_bonus',
      TRUE,
      'WELCOME_BONUS',
      'PRODUCTION',
      'WELCOME_GRANT'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on app_users creation (happens after auth.users via existing trigger)
CREATE TRIGGER on_user_created_grant_welcome_credit
  AFTER INSERT ON app_users
  FOR EACH ROW
  EXECUTE FUNCTION grant_welcome_credit();

-- Comment for documentation
COMMENT ON FUNCTION grant_welcome_credit() IS
  'Grants one free interpretation credit to new users (ONBD-03)';
