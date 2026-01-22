"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, useUserProfile, isDemoMode } from "@islamic-dream/api-client";
import { useEffect } from "react";

export default function ScholarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useUserProfile();

  // In demo mode, allow access to scholar pages
  const isScholarOrAdmin = isDemoMode || profile?.role === "admin" || profile?.role === "scholar";

  useEffect(() => {
    if (!authLoading && !profileLoading && !isDemoMode) {
      if (!user) {
        router.push("/login");
      } else if (
        profile &&
        profile.role !== "admin" &&
        profile.role !== "scholar"
      ) {
        router.push("/dictionary");
      }
    }
  }, [user, profile, authLoading, profileLoading, router]);

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!isScholarOrAdmin && !isDemoMode) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link href="/dictionary" className="text-2xl">
                🌙
              </Link>
              <span className="text-lg font-semibold text-gray-900">
                Scholar Portal
              </span>
            </div>
            <div className="flex items-center gap-4">
              {profile?.role === "admin" && (
                <Link
                  href="/admin"
                  className="text-sm text-gray-600 hover:text-primary-600"
                >
                  Admin Dashboard
                </Link>
              )}
              <Link
                href="/dictionary"
                className="text-sm text-gray-600 hover:text-primary-600"
              >
                ← Back to App
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
