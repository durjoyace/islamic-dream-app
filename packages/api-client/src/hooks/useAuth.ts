import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { User as AuthUser, Session } from "@supabase/supabase-js";
import { supabase, isDemoMode } from "../supabase";

// Demo user for development without Supabase
const DEMO_USER = {
  id: "demo-user-id",
  email: "demo@example.com",
  created_at: new Date().toISOString(),
};

const DEMO_PROFILE = {
  id: "demo-profile-id",
  auth_id: "demo-user-id",
  email: "demo@example.com",
  display_name: "Demo User",
  preferred_school_id: null,
  preferred_language: "en",
  role: "user" as const,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

interface AuthState {
  user: AuthUser | typeof DEMO_USER | null;
  session: Session | null;
  isLoading: boolean;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: isDemoMode ? DEMO_USER : null,
    session: null,
    isLoading: !isDemoMode,
  });
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isDemoMode || !supabase) {
      setAuthState({
        user: DEMO_USER,
        session: null,
        isLoading: false,
      });
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthState({
        user: session?.user ?? null,
        session,
        isLoading: false,
      });
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthState({
        user: session?.user ?? null,
        session,
        isLoading: false,
      });
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    });

    return () => subscription.unsubscribe();
  }, [queryClient]);

  const signIn = async (email: string, password: string) => {
    if (isDemoMode || !supabase) {
      setAuthState({ user: DEMO_USER, session: null, isLoading: false });
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string, displayName?: string) => {
    if (isDemoMode || !supabase) {
      setAuthState({
        user: { ...DEMO_USER, email },
        session: null,
        isLoading: false
      });
      return;
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName }
      }
    });
    if (error) throw error;
  };

  const signOut = async () => {
    if (isDemoMode || !supabase) {
      setAuthState({ user: null, session: null, isLoading: false });
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    queryClient.clear();
  };

  const signInWithGoogle = async () => {
    if (isDemoMode || !supabase) {
      throw new Error("Google sign-in is not available in demo mode");
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: typeof window !== 'undefined'
          ? `${window.location.origin}/callback`
          : undefined,
      },
    });
    if (error) throw error;
  };

  return { ...authState, signIn, signUp, signOut, signInWithGoogle };
}

export function useUserProfile() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["userProfile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      if (isDemoMode || !supabase) return DEMO_PROFILE;

      const { data, error } = await supabase
        .from("app_users")
        .select("*")
        .eq("auth_id", user.id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!user,
    // In demo mode, provide initial data to prevent loading state
    initialData: isDemoMode ? DEMO_PROFILE : undefined,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (updates: {
      display_name?: string;
      preferred_school_id?: string | null;
      preferred_language?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");
      if (isDemoMode || !supabase) {
        return { ...DEMO_PROFILE, ...updates };
      }

      const { data, error } = await supabase
        .from("app_users")
        .update(updates)
        .eq("auth_id", user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export function useSchoolsOfThought() {
  return useQuery({
    queryKey: ["schools"],
    queryFn: async () => {
      if (isDemoMode || !supabase) {
        return [
          { id: "1", name_en: "Sunni - General", name_ar: "السنة" },
          { id: "2", name_en: "Shia - Twelver", name_ar: "الشيعة" },
          { id: "3", name_en: "South Asian - Deobandi", name_ar: null },
          { id: "4", name_en: "South Asian - Barelvi", name_ar: null },
        ];
      }

      const { data, error } = await supabase
        .from("schools_of_thought")
        .select("*")
        .order("name_en");

      if (error) throw error;
      return data;
    },
  });
}

export function useCompleteOnboarding() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: {
      preferredSchool: { id: string } | null;
      preferredLanguage: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      if (isDemoMode || !supabase) {
        return {
          ...DEMO_PROFILE,
          preferred_school_id: data.preferredSchool?.id || null,
          preferred_language: data.preferredLanguage,
        };
      }

      const { data: profile, error } = await supabase
        .from("app_users")
        .update({
          preferred_school_id: data.preferredSchool?.id || null,
          preferred_language: data.preferredLanguage,
        })
        .eq("auth_id", user.id)
        .select()
        .single();

      if (error) throw error;
      return profile;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}
