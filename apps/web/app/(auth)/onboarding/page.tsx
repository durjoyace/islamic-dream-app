"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  useCompleteOnboarding,
  useSchoolsOfThought,
  useEntitlements,
} from "@islamic-dream/api-client";
import { Button, Card, SchoolSelector } from "@islamic-dream/ui";
import type { SchoolOfThought, Language } from "@islamic-dream/types";

const languages = [
  { code: "en" as Language, name: "English", nativeName: "English" },
  { code: "ar" as Language, name: "Arabic", nativeName: "العربية", rtl: true },
  { code: "ur" as Language, name: "Urdu", nativeName: "اردو", rtl: true },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: schools, isLoading: schoolsLoading } = useSchoolsOfThought();
  const { data: entitlements } = useEntitlements();
  const completeOnboarding = useCompleteOnboarding();

  const [step, setStep] = useState<"welcome" | "school" | "language">("welcome");
  const [selectedSchool, setSelectedSchool] = useState<SchoolOfThought | null>(
    null
  );
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("en");

  const handleComplete = async () => {
    try {
      // Find the school ID from the selected slug
      const school = selectedSchool
        ? schools?.find((s) => s.slug === selectedSchool)
        : null;
      await completeOnboarding.mutateAsync({
        preferredSchool: school ? { id: school.id } : null,
        preferredLanguage: selectedLanguage,
      });
      router.push("/dictionary");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to complete onboarding";
      console.error("Failed to complete onboarding:", message);
    }
  };

  if (schoolsLoading) {
    return (
      <Card className="w-full max-w-2xl p-8">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl p-8">
      {/* Progress indicator */}
      <div className="flex items-center justify-center gap-2 mb-8">
        <div
          className={`w-3 h-3 rounded-full ${
            step === "welcome" ? "bg-primary-600" : "bg-primary-200"
          }`}
        />
        <div
          className={`w-3 h-3 rounded-full ${
            step === "school" ? "bg-primary-600" : "bg-primary-200"
          }`}
        />
        <div
          className={`w-3 h-3 rounded-full ${
            step === "language" ? "bg-primary-600" : "bg-primary-200"
          }`}
        />
      </div>

      {/* Welcome Step */}
      {step === "welcome" && (
        <>
          <div className="text-center mb-8">
            <div className="text-6xl mb-6">&#x1F319;</div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Assalamu Alaikum
            </h1>
            <p className="text-xl text-gray-700 mb-2">
              Welcome to Islamic Dream Interpretation
            </p>
            <p className="text-gray-600">
              Discover the meaning of your dreams through the wisdom of Islamic
              scholarship
            </p>
          </div>

          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-3 p-4 bg-primary-50 rounded-lg">
              <span className="text-primary-600 text-xl">&#x1F4D6;</span>
              <div>
                <h3 className="font-medium text-gray-900">
                  Scholarly Interpretations
                </h3>
                <p className="text-sm text-gray-600">
                  Based on classical works by Ibn Sirin, Al-Nabulsi, and other
                  scholars
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 bg-primary-50 rounded-lg">
              <span className="text-primary-600 text-xl">&#x1F3DB;</span>
              <div>
                <h3 className="font-medium text-gray-900">
                  Your School of Thought
                </h3>
                <p className="text-sm text-gray-600">
                  Interpretations aligned with your Islamic tradition
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 bg-primary-50 rounded-lg">
              <span className="text-primary-600 text-xl">&#x1F381;</span>
              <div>
                <h3 className="font-medium text-gray-900">
                  Your First Interpretation is Free
                </h3>
                <p className="text-sm text-gray-600">
                  Experience the value before purchasing more credits
                </p>
              </div>
            </div>
          </div>

          {entitlements && entitlements.interpretation_credits > 0 && (
            <div className="text-center mb-6 text-sm text-green-600 bg-green-50 py-2 px-4 rounded-lg">
              You have {entitlements.interpretation_credits} free credit ready
              to use!
            </div>
          )}

          <Button
            variant="primary"
            className="w-full"
            onClick={() => setStep("school")}
          >
            Get Started
          </Button>
        </>
      )}

      {/* School Step */}
      {step === "school" && (
        <>
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900">
              Select Your School of Thought
            </h1>
            <p className="text-gray-600 mt-2">
              Choose the Islamic tradition you follow. This helps us provide
              interpretations aligned with your beliefs.
            </p>
          </div>

          <SchoolSelector
            schools={schools || []}
            selectedSchool={selectedSchool}
            onSelect={setSelectedSchool}
            showBranches={true}
          />

          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setSelectedSchool(null);
                setStep("language");
              }}
              className="text-gray-500 hover:text-gray-700"
            >
              I prefer general interpretations
            </button>
            <Button
              variant="primary"
              onClick={() => setStep("language")}
              disabled={!selectedSchool}
            >
              Next
            </Button>
          </div>
        </>
      )}

      {/* Language Step */}
      {step === "language" && (
        <>
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900">
              Preferred Language
            </h1>
            <p className="text-gray-600 mt-2">
              Select your preferred language for the app
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLanguage(lang.code)}
                className={`p-4 rounded-lg border-2 text-center transition-all ${
                  selectedLanguage === lang.code
                    ? "border-primary-600 bg-primary-50"
                    : "border-gray-200 hover:border-primary-300"
                }`}
              >
                <span
                  className={`block text-lg font-medium ${
                    selectedLanguage === lang.code
                      ? "text-primary-700"
                      : "text-gray-900"
                  }`}
                >
                  {lang.nativeName}
                </span>
                <span className="block text-sm text-gray-500 mt-1">
                  {lang.name}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <Button variant="ghost" onClick={() => setStep("school")}>
              Back
            </Button>
            <Button
              variant="primary"
              onClick={handleComplete}
              isLoading={completeOnboarding.isPending}
            >
              Complete Setup
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
