import { useQuery } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Types
export interface UserEntitlements {
  has_premium: boolean;
  interpretation_credits: number;
  scholar_review_credits: number;
  expires_at?: string;
}

interface EntitlementRow {
  id: string;
  user_auth_id: string;
  entitlement_id: string;
  product_id: string | null;
  is_active: boolean;
  expires_at: string | null;
  store: string | null;
  environment: string;
  last_event_type: string | null;
  created_at: string;
  updated_at: string;
}

// Demo entitlements for development without Supabase
const DEMO_ENTITLEMENTS: UserEntitlements = {
  has_premium: false,
  interpretation_credits: 1, // 1 free credit for demo
  scholar_review_credits: 0,
  expires_at: undefined,
};

// Known entitlement IDs (should match RevenueCat config)
const PREMIUM_ENTITLEMENT_ID = "premium_access";
const CREDIT_ENTITLEMENT_ID = "interpretation_credit";
const SCHOLAR_REVIEW_CREDIT_ID = "scholar_review_credit";

/**
 * Hook to query user entitlements from the database.
 * Returns premium status and interpretation credits.
 * Handles demo mode gracefully by returning default entitlements.
 */
export function useEntitlements() {
  const { user } = useAuth();

  return useQuery<UserEntitlements>({
    queryKey: ["entitlements", user?.id],
    queryFn: async () => {
      if (!user) {
        return DEMO_ENTITLEMENTS;
      }

      if (isDemoMode || !supabase) {
        return DEMO_ENTITLEMENTS;
      }

      // Query active entitlements for current user
      const { data, error } = await supabase
        .from("user_entitlements")
        .select("*")
        .eq("user_auth_id", user.id)
        .eq("is_active", true);

      if (error) {
        console.error("Failed to fetch entitlements:", error);
        throw error;
      }

      const entitlements = (data || []) as EntitlementRow[];

      // Process entitlements into UserEntitlements shape
      const premiumEntitlement = entitlements.find(
        (e) => e.entitlement_id === PREMIUM_ENTITLEMENT_ID
      );
      const creditEntitlements = entitlements.filter(
        (e) => e.entitlement_id === CREDIT_ENTITLEMENT_ID
      );
      const scholarReviewCredits = entitlements.filter(
        (e) => e.entitlement_id === SCHOLAR_REVIEW_CREDIT_ID
      );

      return {
        has_premium: !!premiumEntitlement,
        interpretation_credits: creditEntitlements.length,
        scholar_review_credits: scholarReviewCredits.length,
        expires_at: premiumEntitlement?.expires_at || undefined,
      };
    },
    enabled: !!user,
    staleTime: 60 * 1000, // 1 minute
    // In demo mode, provide initial data to prevent loading state
    initialData: isDemoMode ? DEMO_ENTITLEMENTS : undefined,
  });
}

/**
 * Convenience hook for checking if user can interpret dreams.
 * User can interpret if they have premium OR at least 1 credit.
 */
export function useCanInterpret() {
  const { data: entitlements, isLoading, error } = useEntitlements();

  const canInterpret =
    entitlements?.has_premium || (entitlements?.interpretation_credits ?? 0) > 0;

  return {
    canInterpret: canInterpret ?? false,
    isLoading,
    error,
    entitlements,
  };
}

/**
 * Convenience hook for checking if user can request a scholar review.
 * User needs at least 1 scholar review credit.
 */
export function useCanRequestScholarReview() {
  const { data: entitlements, isLoading, error } = useEntitlements();

  const canRequest = (entitlements?.scholar_review_credits ?? 0) > 0;

  return {
    canRequest,
    creditsRemaining: entitlements?.scholar_review_credits ?? 0,
    isLoading,
    error,
  };
}
