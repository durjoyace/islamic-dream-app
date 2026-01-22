"use client";

import Link from "next/link";
import { useAuth, useScholarReviewQueue } from "@islamic-dream/api-client";
import { Card, Badge, Spinner, FidelityBadge } from "@islamic-dream/ui";
import type { FidelityLevel } from "@islamic-dream/types";

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ScholarQueuePage() {
  const { user } = useAuth();
  const { data: queue, isLoading } = useScholarReviewQueue(user?.id || "");

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Review Queue</h1>
        <p className="text-gray-600">
          Dreams awaiting scholarly review
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : queue && queue.length > 0 ? (
        <div className="space-y-4">
          {queue.map((dream: any) => (
            <Link key={dream.id} href={`/scholar/review/${dream.id}`}>
              <Card
                padding="md"
                className="hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Dream Preview */}
                    <p className="text-gray-900 line-clamp-2 mb-2">
                      {dream.dream_text}
                    </p>

                    {/* Metadata */}
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <span>{formatDate(dream.created_at)}</span>
                      <span>•</span>
                      <span>
                        {dream.user?.display_name || "Anonymous"}
                      </span>
                      {dream.school && (
                        <>
                          <span>•</span>
                          <Badge variant="default" size="sm">
                            {dream.school.name_en}
                          </Badge>
                        </>
                      )}
                    </div>

                    {/* AI Interpretation Preview */}
                    {dream.ai_interpretation && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600 line-clamp-2">
                          <span className="font-medium">AI: </span>
                          {dream.ai_interpretation}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Fidelity Score */}
                  <div className="flex flex-col items-end gap-2">
                    {dream.fidelity_level && (
                      <FidelityBadge
                        fidelity={dream.fidelity_level as FidelityLevel}
                        score={dream.fidelity_score}
                        showScore
                      />
                    )}
                    <span className="text-xs text-primary-600 font-medium">
                      Review →
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card padding="lg" className="text-center">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            All caught up!
          </h3>
          <p className="text-gray-600">
            There are no dreams awaiting review at this time.
          </p>
        </Card>
      )}
    </div>
  );
}
