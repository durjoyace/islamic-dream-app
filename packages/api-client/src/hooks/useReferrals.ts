import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Types
export interface ReferralCode {
  code: string;
  total_referrals: number;
  successful_referrals: number;
}

export interface Referral {
  id: string;
  status: 'pending' | 'completed' | 'expired';
  referred_credit_granted: boolean;
  referrer_credit_granted: boolean;
  created_at: string;
  completed_at: string | null;
}

const DEMO_REFERRAL_CODE: ReferralCode = {
  code: 'ABC123',
  total_referrals: 2,
  successful_referrals: 1,
};

/**
 * Get user's referral code and stats
 */
export function useReferralCode() {
  const { user } = useAuth();

  return useQuery<ReferralCode>({
    queryKey: ['referral-code', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('Not authenticated');
      if (isDemoMode || !supabase) return DEMO_REFERRAL_CODE;

      const { data: appUser } = await supabase
        .from('app_users')
        .select('id')
        .eq('auth_id', user.id)
        .single();

      if (!appUser) throw new Error('User not found');

      const { data, error } = await supabase
        .from('referral_codes')
        .select('code, total_referrals, successful_referrals')
        .eq('user_id', appUser.id)
        .single();

      if (error) throw error;
      return data as ReferralCode;
    },
    enabled: !!user,
  });
}

/**
 * Get user's referral history (people they've referred)
 */
export function useReferralHistory() {
  const { user } = useAuth();

  return useQuery<Referral[]>({
    queryKey: ['referrals', user?.id],
    queryFn: async () => {
      if (!user) return [];
      if (isDemoMode || !supabase) return [];

      const { data: appUser } = await supabase
        .from('app_users')
        .select('id')
        .eq('auth_id', user.id)
        .single();

      if (!appUser) return [];

      const { data, error } = await supabase
        .from('referrals')
        .select('*')
        .eq('referrer_id', appUser.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Referral[];
    },
    enabled: !!user,
  });
}

/**
 * Apply a referral code during signup
 */
export function useApplyReferral() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (referralCode: string) => {
      if (!user) throw new Error('Not authenticated');
      if (isDemoMode || !supabase) return { success: true };

      const { data, error } = await supabase.rpc('process_referral', {
        p_referrer_code: referralCode.toUpperCase(),
        p_new_user_auth_id: user.id,
      });

      if (error) throw error;
      if (!data) throw new Error('Invalid or expired referral code');

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entitlements', user?.id] });
    },
  });
}

/**
 * Generate shareable referral link
 */
export function getReferralLink(code: string): string {
  // Deep link format: islamic-dream://referral/CODE
  // Or web fallback: https://islamicdream.app/r/CODE
  return `https://islamicdream.app/r/${code}`;
}
