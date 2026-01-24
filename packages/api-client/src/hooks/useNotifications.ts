import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useCallback } from "react";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Types
export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  data: Record<string, unknown> | null;
  read: boolean;
  created_at: string;
}

// Demo notifications - empty by default
const DEMO_NOTIFICATIONS: Notification[] = [];

/**
 * Hook to query and subscribe to user notifications.
 * Uses Supabase Realtime for live updates.
 */
export function useNotifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Subscribe to realtime notifications
  useEffect(() => {
    if (!user || isDemoMode || !supabase) return;

    // Store reference for cleanup closure
    const client = supabase;

    const channel = client
      .channel("user-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          // Invalidate query to trigger refetch
          queryClient.invalidateQueries({ queryKey: ["notifications", user.id] });
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [user, queryClient]);

  const query = useQuery<Notification[]>({
    queryKey: ["notifications", user?.id],
    queryFn: async () => {
      if (!user) return [];

      if (isDemoMode || !supabase) {
        return DEMO_NOTIFICATIONS;
      }

      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as Notification[];
    },
    enabled: !!user,
  });

  // Mark notification as read
  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (isDemoMode || !supabase) return;

      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", notificationId);

      if (!error) {
        queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] });
      }
    },
    [user?.id, queryClient]
  );

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    if (!user || isDemoMode || !supabase) return;

    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);

    if (!error) {
      queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] });
    }
  }, [user, queryClient]);

  return {
    ...query,
    notifications: query.data || [],
    markAsRead,
    markAllAsRead,
  };
}

/**
 * Convenience hook for unread notification count (for badges/indicators)
 */
export function useUnreadNotificationCount() {
  const { notifications, isLoading } = useNotifications();

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    unreadCount,
    hasUnread: unreadCount > 0,
    isLoading,
  };
}
