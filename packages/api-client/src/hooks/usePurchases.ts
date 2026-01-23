import { useQuery } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

export interface Purchase {
  id: string;
  stripe_session_id: string | null;
  revenuecat_transaction_id: string | null;
  amount: number;
  currency: string;
  product_type: string;
  quantity: number;
  status: string;
  store: string;
  receipt_url: string | null;
  created_at: string;
}

// Demo purchases for development
const DEMO_PURCHASES: Purchase[] = [];

/**
 * Hook to query user's purchase history.
 * Returns purchases sorted by most recent first.
 */
export function usePurchases() {
  const { user } = useAuth();

  return useQuery<Purchase[]>({
    queryKey: ["purchases", user?.id],
    queryFn: async () => {
      if (!user) {
        return DEMO_PURCHASES;
      }

      if (isDemoMode || !supabase) {
        return DEMO_PURCHASES;
      }

      const { data, error } = await supabase
        .from("purchases")
        .select("*")
        .eq("user_auth_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to fetch purchases:", error);
        throw error;
      }

      return (data || []) as Purchase[];
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    initialData: isDemoMode ? DEMO_PURCHASES : undefined,
  });
}

/**
 * Format purchase amount for display.
 */
export function formatPurchaseAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100); // Amount stored in cents
}

/**
 * Get human-readable product name.
 */
export function getProductDisplayName(productType: string): string {
  const names: Record<string, string> = {
    interpretation_credit: "Dream Interpretation Credit",
    scholar_review: "Scholar Review",
    welcome_bonus: "Welcome Bonus",
  };
  return names[productType] || productType;
}

/**
 * Get store display name.
 */
export function getStoreDisplayName(store: string): string {
  const names: Record<string, string> = {
    STRIPE: "Web",
    APP_STORE: "iOS App Store",
    PLAY_STORE: "Google Play",
    WELCOME_BONUS: "Welcome Gift",
  };
  return names[store] || store;
}
