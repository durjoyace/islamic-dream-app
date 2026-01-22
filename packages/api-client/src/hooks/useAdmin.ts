import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";

// Demo data for admin
const DEMO_REVIEW_QUEUE = [
  {
    id: "review-1",
    dream_text: "I saw myself praying in a beautiful mosque with golden domes.",
    ai_interpretation: "Praying in a mosque indicates spiritual growth and connection to faith...",
    fidelity_score: 72,
    created_at: new Date(Date.now() - 3600000).toISOString(),
    user: { display_name: "User 1" },
    school: { name_en: "Sunni - General" },
  },
  {
    id: "review-2",
    dream_text: "I was walking in a garden with my late grandmother.",
    ai_interpretation: "Gardens in dreams symbolize paradise and blessings...",
    fidelity_score: 65,
    created_at: new Date(Date.now() - 7200000).toISOString(),
    user: { display_name: "User 2" },
    school: { name_en: "Sunni - General" },
  },
];

// ============================================
// CORPUS MANAGEMENT (Admin)
// ============================================

export function useCreateSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (source: any) => {
      if (isDemoMode || !supabase) {
        return { id: "demo-source", ...source, created_at: new Date().toISOString() };
      }

      const { data, error } = await supabase
        .from("sources")
        .insert(source)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sources"] });
    },
  });
}

export function useCreateSymbol() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (symbol: any) => {
      if (isDemoMode || !supabase) {
        return { id: "demo-symbol", ...symbol, created_at: new Date().toISOString() };
      }

      const { data, error } = await supabase
        .from("dream_symbols")
        .insert(symbol)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["symbols"] });
    },
  });
}

export function useCreateInterpretation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (interpretation: any) => {
      if (isDemoMode || !supabase) {
        return { id: "demo-interp", ...interpretation, created_at: new Date().toISOString() };
      }

      const { data, error } = await supabase
        .from("interpretations")
        .insert(interpretation)
        .select()
        .single();

      if (error) throw error;

      // Trigger embedding generation
      try {
        await supabase.functions.invoke("embed-and-store", {
          body: { interpretation_id: data.id },
        });
      } catch (e) {
        console.error("Embedding failed:", e);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["interpretations"] });
    },
  });
}

// ============================================
// SCHOLAR REVIEW
// ============================================

export function useScholarReviewQueue(scholarId?: string) {
  return useQuery({
    queryKey: ["scholar", "queue", scholarId],
    queryFn: async () => {
      if (isDemoMode || !supabase) {
        return DEMO_REVIEW_QUEUE;
      }

      const { data, error } = await supabase
        .from("dream_submissions")
        .select(`
          *,
          user:app_users(display_name),
          school:schools_of_thought(*)
        `)
        .eq("review_requested", true)
        .eq("review_status", "pending")
        .order("created_at", { ascending: true })
        .limit(20);

      if (error) throw error;
      return data;
    },
  });
}

export function useSubmitScholarReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      dreamId,
      scholarId,
      status,
      notes,
      revisedInterpretation,
    }: {
      dreamId: string;
      scholarId: string;
      status: string;
      notes?: string;
      revisedInterpretation?: string;
    }) => {
      if (isDemoMode || !supabase) {
        return {
          id: "demo-review",
          dream_id: dreamId,
          scholar_id: scholarId,
          status,
          scholar_notes: notes,
          revised_interpretation: revisedInterpretation,
        };
      }

      const { data: review, error: reviewError } = await supabase
        .from("scholar_reviews")
        .insert({
          dream_id: dreamId,
          scholar_id: scholarId,
          status,
          scholar_notes: notes || null,
          revised_interpretation: revisedInterpretation || null,
          reviewed_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (reviewError) throw reviewError;

      const { error: updateError } = await supabase
        .from("dream_submissions")
        .update({
          review_status: status,
          ...(revisedInterpretation && {
            ai_interpretation: revisedInterpretation,
          }),
        })
        .eq("id", dreamId);

      if (updateError) throw updateError;

      return review;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scholar", "queue"] });
      queryClient.invalidateQueries({ queryKey: ["dream"] });
    },
  });
}

// ============================================
// ADMIN STATS
// ============================================

export function useAdminStats() {
  return useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      if (isDemoMode || !supabase) {
        return {
          users: 42,
          symbols: 156,
          interpretations: 523,
          dreams: 89,
          pendingReviews: 7,
        };
      }

      const [
        { count: usersCount },
        { count: symbolsCount },
        { count: interpretationsCount },
        { count: dreamsCount },
        { count: pendingReviewsCount },
      ] = await Promise.all([
        supabase.from("app_users").select("*", { count: "exact", head: true }),
        supabase.from("dream_symbols").select("*", { count: "exact", head: true }),
        supabase.from("interpretations").select("*", { count: "exact", head: true }),
        supabase.from("dream_submissions").select("*", { count: "exact", head: true }),
        supabase
          .from("dream_submissions")
          .select("*", { count: "exact", head: true })
          .eq("review_status", "pending")
          .eq("review_requested", true),
      ]);

      return {
        users: usersCount || 0,
        symbols: symbolsCount || 0,
        interpretations: interpretationsCount || 0,
        dreams: dreamsCount || 0,
        pendingReviews: pendingReviewsCount || 0,
      };
    },
  });
}
