"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  useDreamById,
  useRequestScholarReview,
  useCanRequestScholarReview,
} from "@islamic-dream/api-client";
import {
  Card,
  Badge,
  Spinner,
  Button,
  FidelityBadge,
  ScholarVerifiedBadge,
} from "@islamic-dream/ui";
import { useLanguage } from "@islamic-dream/i18n";
import type { FidelityLevel, ReviewStatus, Citation } from "@islamic-dream/types";

interface ScholarReview {
  id: string;
  scholar_id: string;
  status: string;
  scholar_notes: string | null;
  revised_interpretation: string | null;
  reviewed_at: string | null;
  scholar: {
    display_name: string;
  } | null;
}

function formatDate(dateString: string, language: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString(
    language === "ar" ? "ar-SA" : language === "ur" ? "ur-PK" : "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

function getStatusConfig(status: ReviewStatus) {
  const config: Record<
    ReviewStatus,
    { label: string; variant: "default" | "success" | "warning" | "info"; icon: string }
  > = {
    pending: { label: "Pending Review", variant: "default", icon: "⏳" },
    in_review: { label: "Under Review", variant: "info", icon: "🔍" },
    approved: { label: "Scholar Approved", variant: "success", icon: "✓" },
    revised: { label: "Scholar Revised", variant: "success", icon: "📝" },
    rejected: { label: "Needs Revision", variant: "warning", icon: "⚠️" },
  };
  return config[status] || config.pending;
}

export default function DreamDetailPage() {
  const params = useParams();
  const dreamId = params.id as string;
  const { language } = useLanguage();

  const { data: dream, isLoading, refetch } = useDreamById(dreamId);
  const requestReview = useRequestScholarReview();
  const { canRequest, creditsRemaining, isLoading: creditsLoading } = useCanRequestScholarReview();

  const [reviewRequestError, setReviewRequestError] = useState<string | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);

  const isRTL = language === "ar" || language === "ur";

  const handleRequestReview = async () => {
    setReviewRequestError(null);
    try {
      await requestReview.mutateAsync(dreamId);
      refetch();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to request review";
      setReviewRequestError(message);
    }
  };

  const handlePurchaseScholarReview = async () => {
    setIsPurchasing(true);
    setReviewRequestError(null);
    try {
      const response = await fetch("/api/stripe/create-scholar-review-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dreamId }),
      });

      if (!response.ok) {
        throw new Error("Failed to create checkout session");
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to start purchase";
      setReviewRequestError(message);
    } finally {
      setIsPurchasing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!dream) {
    return (
      <Card padding="lg" className="text-center max-w-md mx-auto">
        <div className="text-5xl mb-4">❓</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Dream not found
        </h3>
        <p className="text-gray-600">
          This dream doesn&apos;t exist or you don&apos;t have access to it.
        </p>
        <Link
          href="/dreams/history"
          className="mt-4 inline-block text-primary-600 hover:underline"
        >
          Back to My Dreams
        </Link>
      </Card>
    );
  }

  const statusConfig = getStatusConfig(dream.review_status as ReviewStatus);
  const citations = (dream.citations as Citation[]) || [];

  return (
    <div className={`max-w-3xl mx-auto ${isRTL ? "text-right" : ""}`}>
      {/* Breadcrumb */}
      <nav className="mb-6">
        <Link
          href="/dreams/history"
          className="text-primary-600 hover:underline flex items-center gap-1"
        >
          <span>←</span>
          <span>Back to My Dreams</span>
        </Link>
      </nav>

      {/* Dream Text */}
      <Card padding="lg" className="mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h1 className="text-xl font-semibold text-gray-900">Your Dream</h1>
          <Badge variant={statusConfig.variant}>
            {statusConfig.icon} {statusConfig.label}
          </Badge>
        </div>

        <p
          className={`text-gray-700 leading-relaxed whitespace-pre-wrap ${
            isRTL ? "font-arabic" : ""
          }`}
        >
          {dream.dream_text}
        </p>

        {dream.context && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <h3 className="text-sm font-medium text-gray-500 mb-2">Context</h3>
            <p className="text-gray-600">{dream.context}</p>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-4 text-sm text-gray-500">
          <span>{formatDate(dream.created_at, language)}</span>
          {dream.school && (
            <>
              <span>•</span>
              <span>{dream.school.name_en}</span>
            </>
          )}
        </div>
      </Card>

      {/* Interpretation */}
      <Card padding="lg" className="mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Interpretation</h2>
          <div className="flex items-center gap-2">
            {(dream.review_status === "approved" || dream.review_status === "revised") && (
              <ScholarVerifiedBadge
                status={dream.review_status as "approved" | "revised"}
                scholarName={dream.reviews?.[0]?.scholar?.display_name}
              />
            )}
            {dream.fidelity_level && (
              <FidelityBadge
                fidelity={dream.fidelity_level as FidelityLevel}
                score={dream.fidelity_score || undefined}
                showScore
              />
            )}
          </div>
        </div>

        {dream.ai_interpretation ? (
          <div
            className={`text-gray-700 leading-relaxed whitespace-pre-wrap ${
              isRTL ? "font-arabic" : ""
            }`}
          >
            {dream.ai_interpretation}
          </div>
        ) : (
          <div className="text-center py-8">
            <Spinner size="md" />
            <p className="text-gray-500 mt-4">
              Generating interpretation...
            </p>
          </div>
        )}
      </Card>

      {/* Citations */}
      {citations.length > 0 && (
        <Card padding="lg" className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Sources & Citations
          </h2>
          <div className="space-y-3">
            {citations.map((citation, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg"
              >
                <span className="flex-shrink-0 w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-sm font-medium">
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium text-gray-900">
                    {citation.source_title}
                  </p>
                  <p className="text-sm text-gray-600">
                    by {citation.author}
                    {citation.page && ` • p. ${citation.page}`}
                  </p>
                  {citation.quote && (
                    <p className="mt-2 text-sm text-gray-700 italic border-l-2 border-primary-200 pl-3">
                      "{citation.quote}"
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Error Display */}
      {reviewRequestError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <span className="text-red-500 text-xl">&#9888;</span>
            <div className="flex-1">
              <p className="text-red-700 font-medium">Failed to request review</p>
              <p className="text-red-600 text-sm mt-1">{reviewRequestError}</p>
            </div>
            <button
              onClick={() => setReviewRequestError(null)}
              className="text-red-400 hover:text-red-600"
              aria-label="Dismiss error"
            >
              &#10005;
            </button>
          </div>
        </div>
      )}

      {/* Scholar Review Section */}
      {dream.reviews && dream.reviews.length > 0 && (
        <Card padding="lg" className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Scholar Review
          </h2>
          {dream.reviews.map((review: ScholarReview) => (
            <div key={review.id} className="border-l-4 border-primary-500 pl-4">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="success">
                  Reviewed by {review.scholar?.display_name || "Scholar"}
                </Badge>
                {review.reviewed_at && (
                  <span className="text-sm text-gray-500">
                    {formatDate(review.reviewed_at, language)}
                  </span>
                )}
              </div>
              {review.scholar_notes && (
                <p className="text-gray-700">{review.scholar_notes}</p>
              )}
              {review.revised_interpretation && (
                <div className="mt-3 p-3 bg-green-50 rounded-lg">
                  <h4 className="text-sm font-medium text-green-800 mb-1">
                    Revised Interpretation
                  </h4>
                  <p className="text-green-700">
                    {review.revised_interpretation}
                  </p>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      {/* Scholar Review Purchase/Request Section */}
      {!dream.review_requested &&
        dream.ai_interpretation &&
        dream.review_status !== "approved" &&
        dream.review_status !== "revised" && (
          <Card padding="md" className="bg-primary-50 border-primary-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-primary-900">
                  Want a Scholar Review?
                </h3>
                <p className="text-sm text-primary-700">
                  {canRequest
                    ? `You have ${creditsRemaining} credit${creditsRemaining !== 1 ? "s" : ""} available`
                    : "Purchase a review to have a qualified scholar verify this interpretation"}
                </p>
              </div>
              {creditsLoading ? (
                <Spinner size="sm" />
              ) : canRequest ? (
                <Button
                  variant="primary"
                  onClick={handleRequestReview}
                  isLoading={requestReview.isPending}
                >
                  Request Review ({creditsRemaining} credit{creditsRemaining !== 1 ? "s" : ""})
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={handlePurchaseScholarReview}
                  isLoading={isPurchasing}
                >
                  Purchase Scholar Review
                </Button>
              )}
            </div>
          </Card>
        )}

      {dream.review_requested && dream.review_status === "pending" && (
        <Card padding="md" className="bg-yellow-50 border-yellow-200">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⏳</span>
            <div>
              <h3 className="font-medium text-yellow-900">
                Awaiting Scholar Review
              </h3>
              <p className="text-sm text-yellow-700">
                A qualified scholar will review your interpretation soon
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
