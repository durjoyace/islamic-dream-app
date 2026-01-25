"use client";

import Link from "next/link";
import {
  useDreamHistory,
  useDreamStats,
  useStreaks,
  useProtectStreak,
} from "@islamic-dream/api-client";
import { Card, Badge, Spinner, FidelityBadge, StreakDisplay } from "@islamic-dream/ui";
import { useLanguage } from "@islamic-dream/i18n";
import type { FidelityLevel, ReviewStatus } from "@islamic-dream/types";

function formatDate(dateString: string, language: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString(
    language === "ar" ? "ar-SA" : language === "ur" ? "ur-PK" : "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  );
}

function getStatusBadge(status: ReviewStatus) {
  const config: Record<ReviewStatus, { label: string; variant: "default" | "success" | "warning" | "info" }> = {
    pending: { label: "Pending", variant: "default" },
    in_review: { label: "In Review", variant: "info" },
    approved: { label: "Approved", variant: "success" },
    revised: { label: "Revised", variant: "success" },
    rejected: { label: "Rejected", variant: "warning" },
  };
  const { label, variant } = config[status] || config.pending;
  return <Badge variant={variant}>{label}</Badge>;
}

export default function DreamHistoryPage() {
  const { language } = useLanguage();
  const {
    data: dreamsData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useDreamHistory();
  const { data: stats } = useDreamStats();
  const { data: streakData, isLoading: streakLoading } = useStreaks();
  const protectStreak = useProtectStreak();

  const dreams = dreamsData?.pages.flatMap((page) => page.dreams) || [];

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Dreams</h1>
        <p className="text-gray-600 mt-2">
          View your past dream interpretations
        </p>
      </div>

      {/* Streak Display */}
      <StreakDisplay
        currentStreak={streakData?.current_streak ?? 0}
        longestStreak={streakData?.longest_streak ?? 0}
        freezesAvailable={streakData?.streak_freezes_available ?? 0}
        streakAtRisk={streakData?.streak_at_risk ?? false}
        isLoading={streakLoading}
        isProtecting={protectStreak.isPending}
        onProtectStreak={() => protectStreak.mutate()}
        className="mb-8"
      />

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card padding="md" className="text-center">
            <div className="text-3xl font-bold text-primary-600">
              {stats.total}
            </div>
            <div className="text-sm text-gray-600">Total Dreams</div>
          </Card>
          <Card padding="md" className="text-center">
            <div className="text-3xl font-bold text-yellow-600">
              {stats.pending}
            </div>
            <div className="text-sm text-gray-600">Awaiting Review</div>
          </Card>
          <Card padding="md" className="text-center">
            <div className="text-3xl font-bold text-green-600">
              {stats.reviewed}
            </div>
            <div className="text-sm text-gray-600">Scholar Reviewed</div>
          </Card>
        </div>
      )}

      {/* Dreams List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : dreams.length === 0 ? (
        <Card padding="lg" className="text-center">
          <div className="text-6xl mb-4">💭</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No dreams yet
          </h3>
          <p className="text-gray-600 mb-4">
            You haven&apos;t submitted any dreams for interpretation
          </p>
          <Link href="/dreams/submit" className="btn-primary inline-block">
            Submit Your First Dream
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {dreams.map((dream) => (
            <Link key={dream.id} href={`/dreams/${dream.id}`}>
              <Card
                padding="md"
                className="hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Dream text preview */}
                    <p className="text-gray-900 line-clamp-2 mb-2">
                      {dream.dream_text}
                    </p>

                    {/* Metadata */}
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span>{formatDate(dream.created_at, language)}</span>
                      {dream.school && (
                        <>
                          <span>•</span>
                          <span>{dream.school.name_en}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Status and Fidelity */}
                  <div className="flex flex-col items-end gap-2">
                    {getStatusBadge(dream.review_status as ReviewStatus)}
                    {dream.fidelity_level && (
                      <FidelityBadge
                        fidelity={dream.fidelity_level as FidelityLevel}
                        size="sm"
                      />
                    )}
                  </div>
                </div>

                {/* Interpretation preview */}
                {dream.ai_interpretation && (
                  <p className="mt-3 text-sm text-gray-600 line-clamp-2 border-t border-gray-100 pt-3">
                    {dream.ai_interpretation}
                  </p>
                )}
              </Card>
            </Link>
          ))}

          {/* Load More */}
          {hasNextPage && (
            <div className="text-center pt-4">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="btn-outline"
              >
                {isFetchingNextPage ? (
                  <span className="flex items-center gap-2">
                    <Spinner size="sm" />
                    Loading...
                  </span>
                ) : (
                  "Load More"
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
