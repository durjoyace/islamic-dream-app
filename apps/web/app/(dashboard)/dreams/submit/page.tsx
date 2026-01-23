"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useSubmitDream,
  useSchoolsOfThought,
  useUserProfile,
  useCanInterpret,
} from "@islamic-dream/api-client";
import { Card, DreamForm, Spinner } from "@islamic-dream/ui";
import { useLanguage } from "@islamic-dream/i18n";
import type { DreamSubmissionInput } from "@islamic-dream/types";

export default function SubmitDreamPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const { data: schools, isLoading: schoolsLoading } = useSchoolsOfThought();
  const { data: profile } = useUserProfile();
  const submitDream = useSubmitDream();
  const { canInterpret, isLoading: creditsLoading, entitlements } = useCanInterpret();

  const [submitted, setSubmitted] = useState(false);
  const [, setDreamId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Redirect to purchase page if user has no credits
  useEffect(() => {
    if (!creditsLoading && !canInterpret) {
      router.push('/purchase');
    }
  }, [creditsLoading, canInterpret, router]);

  const handleSubmit = async (data: DreamSubmissionInput) => {
    setSubmitError(null);
    try {
      const result = await submitDream.mutateAsync(data);
      setDreamId(result.id);
      setSubmitted(true);

      // Redirect to dream detail after a short delay
      setTimeout(() => {
        router.push(`/dreams/${result.id}`);
      }, 2000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to submit dream";
      setSubmitError(message);
    }
  };

  if (schoolsLoading || creditsLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  // Don't render form if no credits (will redirect)
  if (!canInterpret) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card padding="lg" className="text-center">
          <div className="text-6xl mb-4">✨</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Dream Submitted
          </h2>
          <p className="text-gray-600 mb-4">
            Your interpretation is being generated...
          </p>
          <div className="flex items-center justify-center gap-2 text-primary-600">
            <Spinner size="sm" />
            <span>Processing your dream</span>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Share Your Dream</h1>
        <p className="text-gray-600 mt-2">
          Receive an AI-powered interpretation based on classical Islamic sources
        </p>
      </div>

      {/* Error Display */}
      {submitError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <span className="text-red-500 text-xl">&#9888;</span>
            <div className="flex-1">
              <p className="text-red-700 font-medium">Failed to submit dream</p>
              <p className="text-red-600 text-sm mt-1">{submitError}</p>
            </div>
            <button
              onClick={() => setSubmitError(null)}
              className="text-red-400 hover:text-red-600"
              aria-label="Dismiss error"
            >
              &#10005;
            </button>
          </div>
        </div>
      )}

      {/* Submission Form */}
      <Card padding="lg">
        <DreamForm
          schools={schools || []}
          defaultSchool={profile?.preferred_school as any}
          language={language as "en" | "ar" | "ur"}
          onSubmit={handleSubmit}
          isSubmitting={submitDream.isPending}
        />
        {entitlements?.interpretation_credits === 1 && (
          <p className="text-sm text-amber-600 mt-4 text-center">
            This will use your last credit
          </p>
        )}
      </Card>

      {/* Guidelines */}
      <Card padding="md" className="mt-6 bg-gold-50 border-gold-200">
        <h3 className="font-semibold text-gold-900 mb-2">
          Tips for Better Interpretations
        </h3>
        <ul className="text-sm text-gold-800 space-y-1">
          <li>• Include as many details as you can remember</li>
          <li>• Mention any emotions you felt during the dream</li>
          <li>• Describe the setting and any significant objects</li>
          <li>• Note any people who appeared in your dream</li>
          <li>• Add context about your current life situation if relevant</li>
        </ul>
      </Card>
    </div>
  );
}
