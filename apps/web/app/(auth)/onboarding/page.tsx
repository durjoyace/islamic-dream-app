"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  useCompleteOnboarding,
  useSchoolsOfThought,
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
  const completeOnboarding = useCompleteOnboarding();

  const [step, setStep] = useState<"school" | "language">("school");
  const [selectedSchool, setSelectedSchool] = useState<SchoolOfThought | null>(
    null
  );
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("en");

  const handleComplete = async () => {
    try {
      // Find the school ID from the selected slug
      const school = selectedSchool
        ? schools?.find(s => s.slug === selectedSchool)
        : null;
      await completeOnboarding.mutateAsync({
        preferredSchool: school ? { id: school.id } : null,
        preferredLanguage: selectedLanguage,
      });
      router.push("/dictionary");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to complete onboarding";
      console.error("Failed to complete onboarding:", message);
    }
  };

  const handleSkipSchool = () => {
    setStep("language");
  };

  const handleSchoolNext = () => {
    if (selectedSchool) {
      setStep("language");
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
            step === "school" ? "bg-primary-600" : "bg-primary-200"
          }`}
        />
        <div
          className={`w-3 h-3 rounded-full ${
            step === "language" ? "bg-primary-600" : "bg-primary-200"
          }`}
        />
      </div>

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
              onClick={handleSkipSchool}
              className="text-gray-500 hover:text-gray-700"
            >
              I prefer general interpretations
            </button>
            <Button
              variant="primary"
              onClick={handleSchoolNext}
              disabled={!selectedSchool}
            >
              Next
            </Button>
          </div>
        </>
      )}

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
            <Button
              variant="ghost"
              onClick={() => setStep("school")}
            >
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
