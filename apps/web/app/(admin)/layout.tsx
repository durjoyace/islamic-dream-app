"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, useUserProfile, isDemoMode } from "@islamic-dream/api-client";
import { cn } from "@islamic-dream/ui";
import { useEffect } from "react";

const adminNav = [
  { name: "Overview", href: "/admin", icon: "📊" },
  { name: "Sources", href: "/admin/corpus", icon: "📚" },
  { name: "Symbols", href: "/admin/symbols", icon: "🔮" },
  { name: "Interpretations", href: "/admin/interpretations", icon: "📝" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { data: profile, isLoading: profileLoading } = useUserProfile();

  // In demo mode, allow access to admin pages
  const isAdmin = isDemoMode || profile?.role === "admin";

  useEffect(() => {
    if (!authLoading && !profileLoading && !isDemoMode) {
      if (!user) {
        router.push("/login");
      } else if (profile && profile.role !== "admin") {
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

  if (!isAdmin && !isDemoMode) {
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
                Admin Dashboard
              </span>
            </div>
            <Link
              href="/dictionary"
              className="text-sm text-gray-600 hover:text-primary-600"
            >
              ← Back to App
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <aside className="w-64 flex-shrink-0">
            <nav className="space-y-1">
              {adminNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                    pathname === item.href
                      ? "bg-primary-50 text-primary-700"
                      : "text-gray-600 hover:bg-gray-50"
                  )}
                >
                  <span>{item.icon}</span>
                  <span className="font-medium">{item.name}</span>
                </Link>
              ))}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}
