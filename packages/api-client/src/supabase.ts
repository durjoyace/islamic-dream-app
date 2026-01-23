import { createClient, type SupabaseClient as SupabaseClientType } from "@supabase/supabase-js";

// TODO: Generate Database types with `supabase gen types typescript`
// For now, using untyped client - TECH-05 follow-up needed for full type safety
// When Database types are available, replace SupabaseClientType<any> with SupabaseClientType<Database>

// Get environment variables with fallbacks for demo mode
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key";

// Check if we're in demo mode (no real credentials)
export const isDemoMode = supabaseUrl.includes("placeholder") || supabaseUrl.includes("demo");

// Create client only if we have valid-looking credentials
let supabaseInstance: SupabaseClientType<any> | null = null;

export const getSupabase = () => {
  if (!supabaseInstance && !isDemoMode) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
  }
  return supabaseInstance;
};

// Legacy export for compatibility
export const supabase = isDemoMode ? null : createClient(supabaseUrl, supabaseAnonKey);

// For server-side operations with elevated privileges
export const createServiceClient = () => {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-key";
  if (isDemoMode) return null;
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

export type SupabaseClient = SupabaseClientType<any>;
