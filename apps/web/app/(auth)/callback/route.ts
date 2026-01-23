import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const type = requestUrl.searchParams.get("type");

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Handle password recovery flow
      if (type === "recovery") {
        return NextResponse.redirect(
          new URL("/reset-password", requestUrl.origin)
        );
      }

      // Check if user has completed onboarding
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: appUser } = await supabase
          .from("app_users")
          .select("onboarding_completed")
          .eq("auth_id", user.id)
          .single() as { data: { onboarding_completed: boolean } | null };

        if (appUser && !appUser.onboarding_completed) {
          return NextResponse.redirect(
            new URL("/onboarding", requestUrl.origin)
          );
        }
      }

      return NextResponse.redirect(new URL("/dictionary", requestUrl.origin));
    }
  }

  // Return to login on error
  return NextResponse.redirect(new URL("/login", requestUrl.origin));
}
