import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Types
export interface NotificationPrefs {
  daily_reminder_enabled: boolean;
  reminder_hour: number;
  reminder_minute: number;
}

const DEMO_PREFS: NotificationPrefs = {
  daily_reminder_enabled: false,
  reminder_hour: 7,
  reminder_minute: 0,
};

/**
 * Fetch notification preferences from database.
 * Preferences are stored server-side for cross-device sync.
 */
export function useNotificationPrefs() {
  const { user } = useAuth();

  return useQuery<NotificationPrefs>({
    queryKey: ['notification-prefs', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('Not authenticated');
      if (isDemoMode || !supabase) return DEMO_PREFS;

      const { data: appUser } = await supabase
        .from('app_users')
        .select('id')
        .eq('auth_id', user.id)
        .single();

      if (!appUser) throw new Error('User not found');

      const { data, error } = await supabase
        .from('notification_preferences')
        .select('daily_reminder_enabled, reminder_hour, reminder_minute')
        .eq('user_id', appUser.id)
        .single();

      if (error) throw error;
      return {
        daily_reminder_enabled: data.daily_reminder_enabled,
        reminder_hour: data.reminder_hour,
        reminder_minute: data.reminder_minute,
      };
    },
    enabled: !!user,
  });
}

/**
 * Update notification preferences in database.
 * The mobile app handles actual notification scheduling.
 */
export function useUpdateNotificationPrefs() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (prefs: Partial<NotificationPrefs>) => {
      if (!user) throw new Error('Not authenticated');
      if (isDemoMode || !supabase) return prefs;

      const { data: appUser } = await supabase
        .from('app_users')
        .select('id')
        .eq('auth_id', user.id)
        .single();

      if (!appUser) throw new Error('User not found');

      const { error } = await supabase
        .from('notification_preferences')
        .update(prefs)
        .eq('user_id', appUser.id);

      if (error) throw error;
      return prefs;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-prefs', user?.id] });
    },
  });
}
