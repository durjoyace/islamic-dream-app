import { useQuery } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Types
export interface DreamSearchFilters {
  dateFrom?: Date;
  dateTo?: Date;
}

export interface DreamSearchResult {
  id: string;
  dream_text: string;
  ai_interpretation: string | null;
  created_at: string;
  fidelity_level: string | null;
}

/**
 * Full-text search on dream history using existing GIN index.
 * Uses Supabase textSearch with websearch mode for natural queries.
 *
 * @param searchQuery - The search text (min 2 characters)
 * @param filters - Optional date range filters
 */
export function useDreamSearch(
  searchQuery: string,
  filters?: DreamSearchFilters
) {
  const { user } = useAuth();

  return useQuery<DreamSearchResult[]>({
    queryKey: ['dreams', 'search', user?.id, searchQuery, filters?.dateFrom?.toISOString(), filters?.dateTo?.toISOString()],
    queryFn: async () => {
      if (!user) return [];
      if (isDemoMode || !supabase) {
        // Demo mode: return empty results
        return [];
      }

      let query = supabase
        .from('dream_submissions')
        .select('id, dream_text, ai_interpretation, created_at, fidelity_level')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Full-text search using existing GIN index on dream_text
      if (searchQuery && searchQuery.trim().length >= 2) {
        query = query.textSearch('dream_text', searchQuery, {
          type: 'websearch',
          config: 'simple',
        });
      }

      // Date filters
      if (filters?.dateFrom) {
        query = query.gte('created_at', filters.dateFrom.toISOString());
      }
      if (filters?.dateTo) {
        query = query.lte('created_at', filters.dateTo.toISOString());
      }

      const { data, error } = await query.limit(50);
      if (error) throw error;
      return data as DreamSearchResult[];
    },
    enabled: !!user && searchQuery.trim().length >= 2,
  });
}
