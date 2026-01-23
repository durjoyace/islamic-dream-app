"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  useAuth,
  useDreamById,
  useSubmitScholarReview,
} from "@islamic-dream/api-client";
import {
  Card,
  Button,
  Spinner,
  FidelityBadge,
  Badge,
} from "@islamic-dream/ui";
import type { FidelityLevel, ReviewStatus, Citation } from "@islamic-dream/types";

export default function ScholarReviewPage() {
  const params = useParams();
  const router = useRouter();
  const dreamId = params.id as string;
  const { user } = useAuth();

  const { data: dream, isLoading } = useDreamById(dreamId);
  const submitReview = useSubmitScholarReview();

  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("approved");
  const [scholarNotes, setScholarNotes] = useState("");
  const [revisedInterpretation, setRevisedInterpretation] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setReviewError(null);
    try {
      await submitReview.mutateAsync({
        dreamId,
        scholarId: user!.id,
        status: reviewStatus,
        notes: scholarNotes || undefined,
        revisedInterpretation:
          reviewStatus === "revised" ? revisedInterpretation : undefined,
      });
      router.push("/scholar/queue");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to submit review";
      setReviewError(message);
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
      <Card padding="lg" className="text-center">
        <p className="text-gray-600">Dream not found</p>
        <Link
          href="/scholar/queue"
          className="mt-4 inline-block text-primary-600 hover:underline"
        >
          Back to Queue
        </Link>
      </Card>
    );
  }

  const citations = (dream.citations as Citation[]) || [];

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/scholar/queue"
          className="text-primary-600 hover:underline flex items-center gap-1 mb-4"
        >
          <span>←</span>
          <span>Back to Queue</span>
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Scholar Review</h1>
      </div>

      {/* Dream Content */}
      <Card padding="lg" className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Dream</h2>
          {dream.school && (
            <Badge variant="default">{dream.school.name_en}</Badge>
          )}
        </div>
        <p className="text-gray-700 whitespace-pre-wrap">{dream.dream_text}</p>
        {dream.context && (
          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500 font-medium mb-1">Context:</p>
            <p className="text-gray-600">{dream.context}</p>
          </div>
        )}
      </Card>

      {/* AI Interpretation */}
      <Card padding="lg" className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            AI Interpretation
          </h2>
          {dream.fidelity_level && (
            <FidelityBadge
              fidelity={dream.fidelity_level as FidelityLevel}
              score={dream.fidelity_score || undefined}
              showScore
            />
          )}
        </div>
        <div className="text-gray-700 whitespace-pre-wrap">
          {dream.ai_interpretation}
        </div>

        {/* Citations */}
        {citations.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-500 mb-2">
              Citations Used:
            </p>
            <div className="space-y-2">
              {citations.map((citation, index) => (
                <div
                  key={index}
                  className="text-sm text-gray-600 flex items-start gap-2"
                >
                  <span className="flex-shrink-0 bg-gray-100 px-2 py-0.5 rounded">
                    [{index + 1}]
                  </span>
                  <span>
                    {citation.source_title} by {citation.author}
                    {citation.page && ` (p. ${citation.page})`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Error Display */}
      {reviewError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <span className="text-red-500 text-xl">&#9888;</span>
            <div className="flex-1">
              <p className="text-red-700 font-medium">Failed to submit review</p>
              <p className="text-red-600 text-sm mt-1">{reviewError}</p>
            </div>
            <button
              onClick={() => setReviewError(null)}
              className="text-red-400 hover:text-red-600"
              aria-label="Dismiss error"
            >
              &#10005;
            </button>
          </div>
        </div>
      )}

      {/* Review Form */}
      <Card padding="lg">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Your Review
        </h2>

        {/* Review Decision */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Decision
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="status"
                value="approved"
                checked={reviewStatus === "approved"}
                onChange={() => setReviewStatus("approved")}
                className="h-4 w-4 text-green-600"
              />
              <span className="text-sm">
                <span className="font-medium text-green-700">Approve</span> - AI
                interpretation is accurate
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="status"
                value="revised"
                checked={reviewStatus === "revised"}
                onChange={() => setReviewStatus("revised")}
                className="h-4 w-4 text-yellow-600"
              />
              <span className="text-sm">
                <span className="font-medium text-yellow-700">Revise</span> -
                Needs correction
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="status"
                value="rejected"
                checked={reviewStatus === "rejected"}
                onChange={() => setReviewStatus("rejected")}
                className="h-4 w-4 text-red-600"
              />
              <span className="text-sm">
                <span className="font-medium text-red-700">Reject</span> -
                Cannot interpret
              </span>
            </label>
          </div>
        </div>

        {/* Scholar Notes */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes (optional)
          </label>
          <textarea
            value={scholarNotes}
            onChange={(e) => setScholarNotes(e.target.value)}
            placeholder="Add any notes or feedback..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[80px]"
          />
        </div>

        {/* Revised Interpretation */}
        {reviewStatus === "revised" && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Revised Interpretation <span className="text-red-500">*</span>
            </label>
            <textarea
              value={revisedInterpretation}
              onChange={(e) => setRevisedInterpretation(e.target.value)}
              placeholder="Provide the corrected interpretation..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[150px]"
              required
            />
          </div>
        )}

        {/* Submit */}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => router.push("/scholar/queue")}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            isLoading={submitReview.isPending}
            disabled={reviewStatus === "revised" && !revisedInterpretation}
          >
            Submit Review
          </Button>
        </div>
      </Card>
    </div>
  );
}
