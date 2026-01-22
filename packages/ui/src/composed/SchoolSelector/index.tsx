import React from "react";
import { cn } from "../../utils";
import type { SchoolOfThought } from "@islamic-dream/types";

interface School {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string | null;
  branch: string;
}

interface SchoolSelectorProps {
  schools: School[];
  selectedSchool: SchoolOfThought | null;
  onSelect: (school: SchoolOfThought) => void;
  language?: "en" | "ar" | "ur";
  showBranches?: boolean;
  className?: string;
}

export function SchoolSelector({
  schools,
  selectedSchool,
  onSelect,
  language = "en",
  showBranches = true,
  className,
}: SchoolSelectorProps) {
  // Group schools by branch
  const groupedSchools = schools.reduce(
    (acc, school) => {
      const branch = school.branch;
      if (!acc[branch]) {
        acc[branch] = [];
      }
      acc[branch].push(school);
      return acc;
    },
    {} as Record<string, School[]>
  );

  const branchLabels: Record<string, { en: string; ar: string }> = {
    sunni: { en: "Sunni", ar: "السنة" },
    shia: { en: "Shia", ar: "الشيعة" },
    south_asian: { en: "South Asian", ar: "جنوب آسيا" },
  };

  const getName = (school: School) => {
    if (language === "ar" && school.name_ar) {
      return school.name_ar;
    }
    return school.name_en;
  };

  return (
    <div className={cn("space-y-4", className)}>
      {showBranches ? (
        Object.entries(groupedSchools).map(([branch, branchSchools]) => (
          <div key={branch}>
            <h4 className="text-sm font-semibold text-gray-600 mb-2">
              {language === "ar"
                ? branchLabels[branch]?.ar
                : branchLabels[branch]?.en}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {branchSchools.map((school) => (
                <button
                  key={school.id}
                  type="button"
                  onClick={() => onSelect(school.slug as SchoolOfThought)}
                  className={cn(
                    "p-3 rounded-lg border-2 text-left transition-all",
                    selectedSchool === school.slug
                      ? "border-primary-600 bg-primary-50"
                      : "border-gray-200 hover:border-primary-300 hover:bg-gray-50"
                  )}
                >
                  <span
                    className={cn(
                      "font-medium",
                      selectedSchool === school.slug
                        ? "text-primary-700"
                        : "text-gray-900"
                    )}
                  >
                    {getName(school)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {schools.map((school) => (
            <button
              key={school.id}
              type="button"
              onClick={() => onSelect(school.slug as SchoolOfThought)}
              className={cn(
                "p-3 rounded-lg border-2 text-left transition-all",
                selectedSchool === school.slug
                  ? "border-primary-600 bg-primary-50"
                  : "border-gray-200 hover:border-primary-300 hover:bg-gray-50"
              )}
            >
              <span
                className={cn(
                  "font-medium",
                  selectedSchool === school.slug
                    ? "text-primary-700"
                    : "text-gray-900"
                )}
              >
                {getName(school)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
