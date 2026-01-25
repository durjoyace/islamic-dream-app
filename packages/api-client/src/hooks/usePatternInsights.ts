import { useQuery } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Types
export interface PatternInsight {
  symbol: string;
  symbol_id: string | null;
  count: number;
  last_seen: string;
}

export interface PatternData {
  top_symbols: PatternInsight[];
  total_dreams: number;
  period_days: number;
}

export interface TimelineEntry {
  period: string;
  count: number;
}

export interface ProgressData {
  total_dreams: number;
  period_dreams: number;
  timeline: TimelineEntry[];
  period_type: string;
}

// Demo data for development without Supabase
const DEMO_PATTERN_DATA: PatternData = {
  top_symbols: [
    {
      symbol: "Water",
      symbol_id: null,
      count: 5,
      last_seen: new Date().toISOString(),
    },
    {
      symbol: "Moon",
      symbol_id: null,
      count: 3,
      last_seen: new Date().toISOString(),
    },
    {
      symbol: "Garden",
      symbol_id: null,
      count: 2,
      last_seen: new Date().toISOString(),
    },
    {
      symbol: "Light",
      symbol_id: null,
      count: 2,
      last_seen: new Date().toISOString(),
    },
  ],
  total_dreams: 12,
  period_days: 90,
};

const DEMO_PROGRESS_DATA: ProgressData = {
  total_dreams: 12,
  period_dreams: 5,
  timeline: [
    { period: "2026-01-01T00:00:00.000Z", count: 2 },
    { period: "2026-01-08T00:00:00.000Z", count: 3 },
    { period: "2026-01-15T00:00:00.000Z", count: 5 },
  ],
  period_type: "month",
};

/**
 * Hook to fetch pattern insights (recurring symbols from dreams).
 * Aggregates detected_symbols from dream_submissions within specified time period.
 * Returns top 10 most frequent symbols.
 *
 * @param days - Number of days to look back (default: 90)
 */
export function usePatternInsights(days: number = 90) {
  const { user } = useAuth();

  return useQuery<PatternData>({
    queryKey: ["patterns", user?.id, days],
    queryFn: async () => {
      if (!user) {
        throw new Error("Not authenticated");
      }

      if (isDemoMode || !supabase) {
        return DEMO_PATTERN_DATA;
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

      // Call RPC function to get pattern insights
      const { data, error } = await supabase.rpc("get_pattern_insights", {
        p_user_id: appUser.id,
        p_days: days,
      });

      if (error) {
        console.error("Failed to fetch pattern insights:", error);
        throw error;
      }

      return data as PatternData;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes - patterns don't change frequently
    // In demo mode, provide initial data to prevent loading state
    initialData: isDemoMode ? DEMO_PATTERN_DATA : undefined,
  });
}

/**
 * Hook to fetch progress data (dream count over time).
 * Returns total dreams, dreams in period, and timeline for visualization.
 *
 * @param period - Time period: 'week', 'month', or 'year' (default: 'month')
 */
export function useProgressData(
  period: "week" | "month" | "year" = "month"
) {
  const { user } = useAuth();

  return useQuery<ProgressData>({
    queryKey: ["progress", user?.id, period],
    queryFn: async () => {
      if (!user) {
        throw new Error("Not authenticated");
      }

      if (isDemoMode || !supabase) {
        return DEMO_PROGRESS_DATA;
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

      // Call RPC function to get progress data
      const { data, error } = await supabase.rpc("get_progress_data", {
        p_user_id: appUser.id,
        p_period: period,
      });

      if (error) {
        console.error("Failed to fetch progress data:", error);
        throw error;
      }

      return data as ProgressData;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    // In demo mode, provide initial data to prevent loading state
    initialData: isDemoMode ? DEMO_PROGRESS_DATA : undefined,
  });
}
