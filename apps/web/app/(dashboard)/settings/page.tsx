"use client";

import { useState, useEffect } from "react";
import {
  useUserProfile,
  useUpdateProfile,
  useSchoolsOfThought,
} from "@islamic-dream/api-client";
import { Button, Input, Card, SchoolSelector } from "@islamic-dream/ui";
import type { SchoolOfThought, Language } from "@islamic-dream/types";

const languages = [
  { code: "en" as Language, name: "English", nativeName: "English" },
  { code: "ar" as Language, name: "Arabic", nativeName: "العربية" },
  { code: "ur" as Language, name: "Urdu", nativeName: "اردو" },
];

export default function SettingsPage() {
  const { data: profile, isLoading: profileLoading } = useUserProfile();
  const { data: schools, isLoading: schoolsLoading } = useSchoolsOfThought();
  const updateProfile = useUpdateProfile();

  const [displayName, setDisplayName] = useState("");
  const [selectedSchool, setSelectedSchool] = useState<SchoolOfThought | null>(
    null
  );
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("en");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (profile && schools) {
      setDisplayName(profile.display_name || "");
      // Find the matching school by ID to get its slug
      const matchingSchool = schools.find(s => s.id === profile.preferred_school_id);
      setSelectedSchool((matchingSchool?.slug as SchoolOfThought) || null);
      setSelectedLanguage((profile.preferred_language as Language) || "en");
    }
  }, [profile, schools]);

  const handleSave = async () => {
    setSaveError(null);
    try {
      // Find the school ID from the selected slug
      const school = schools?.find(s => s.slug === selectedSchool);
      await updateProfile.mutateAsync({
        display_name: displayName,
        preferred_school_id: school?.id || null,
        preferred_language: selectedLanguage,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save settings";
      setSaveError(message);
    }
  };

  if (profileLoading || schoolsLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      {saved && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          Settings saved successfully!
        </div>
      )}

      {saveError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
          {saveError}
        </div>
      )}

      <div className="space-y-6">
        {/* Profile Section */}
        <Card padding="lg">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile</h2>

          <Input
            label="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your display name"
          />

          <div className="mt-4">
            <p className="text-sm text-gray-500">
              Email: {profile?.email}
            </p>
          </div>
        </Card>

        {/* School of Thought Section */}
        <Card padding="lg">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            School of Thought
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Select your preferred Islamic tradition for dream interpretations
          </p>

          <SchoolSelector
            schools={schools || []}
            selectedSchool={selectedSchool}
            onSelect={setSelectedSchool}
            showBranches={true}
          />
        </Card>

        {/* Language Section */}
        <Card padding="lg">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Language
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Select your preferred language for the app
          </p>

          <div className="grid grid-cols-3 gap-4">
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLanguage(lang.code)}
                className={`p-3 rounded-lg border-2 text-center transition-all ${
                  selectedLanguage === lang.code
                    ? "border-primary-600 bg-primary-50"
                    : "border-gray-200 hover:border-primary-300"
                }`}
              >
                <span
                  className={`block font-medium ${
                    selectedLanguage === lang.code
                      ? "text-primary-700"
                      : "text-gray-900"
                  }`}
                >
                  {lang.nativeName}
                </span>
                <span className="block text-xs text-gray-500 mt-1">
                  {lang.name}
                </span>
              </button>
            ))}
          </div>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            variant="primary"
            onClick={handleSave}
            isLoading={updateProfile.isPending}
          >
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
