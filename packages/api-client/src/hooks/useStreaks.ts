import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Types
export interface StreakData {
  current_streak: number;
  longest_streak: number;
  streak_freezes_available: number;
  last_dream_date: string | null;
  streak_at_risk: boolean;
}

// Demo data for development without Supabase
const DEMO_STREAK_DATA: StreakData = {
  current_streak: 3,
  longest_streak: 7,
  streak_freezes_available: 1,
  last_dream_date: new Date().toISOString().split("T")[0],
  streak_at_risk: false,
};

/**
 * Hook to fetch user streak data.
 * Calculates current streak from consecutive dream submission days.
 * Handles demo mode gracefully by returning mock data.
 */
export function useStreaks() {
  const { user } = useAuth();

  return useQuery<StreakData>({
    queryKey: ["streaks", user?.id],
    queryFn: async () => {
      if (!user) {
        throw new Error("Not authenticated");
      }

      if (isDemoMode || !supabase) {
        return DEMO_STREAK_DATA;
      }

      // First get the user's app_users.id from their auth_id
      const { data: appUser, error: userError } = await supabase
        .from("app_users")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (userError) {
        console.error("Failed to fetch app user:", userError);
        throw userError;
      }

      // Call RPC function that computes streak from dream_submissions
      const { data, error } = await supabase.rpc("get_user_streak_data", {
        p_user_id: appUser.id,
      });

      if (error) {
        console.error("Failed to fetch streak data:", error);
        throw error;
      }

      return data as StreakData;
    },
    enabled: !!user,
    staleTime: 60 * 1000, // 1 minute - streak data doesn't change frequently
    // In demo mode, provide initial data to prevent loading state
    initialData: isDemoMode ? DEMO_STREAK_DATA : undefined,
  });
}

/**
 * Mutation hook to use a streak freeze.
 * Consumes one freeze to protect streak from breaking.
 * Returns success/failure status.
 */
export function useProtectStreak() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!user) {
        throw new Error("Not authenticated");
      }

      if (isDemoMode || !supabase) {
        // Demo mode: simulate successful freeze usage
        return { success: true };
      }

      // First get the user's app_users.id from their auth_id
      const { data: appUser, error: userError } = await supabase
        .from("app_users")
        .select("id")
        .eq("auth_id", user.id)
        .single();

      if (userError) {
        console.error("Failed to fetch app user:", userError);
        throw userError;
      }

      // Call RPC function to use streak freeze
      const { data, error } = await supabase.rpc("use_streak_freeze", {
        p_user_id: appUser.id,
      });

      if (error) {
        console.error("Failed to use streak freeze:", error);
        throw error;
      }

      if (!data) {
        throw new Error("No streak freezes available");
      }

      return { success: true };
    },
    onSuccess: () => {
      // Invalidate streak data to refetch with updated freeze count
      queryClient.invalidateQueries({ queryKey: ["streaks", user?.id] });
    },
  });
}
