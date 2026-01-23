"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  useSymbolBySlug,
  useSchoolsOfThought,
  useUserProfile,
} from "@islamic-dream/api-client";
import {
  Card,
  Badge,
  Spinner,
  InterpretationCard,
} from "@islamic-dream/ui";
import { useLanguage } from "@islamic-dream/i18n";
import type { SchoolOfThought, Interpretation, Source } from "@islamic-dream/types";

// Type for interpretation with joined data from the API
interface InterpretationWithJoins {
  id: string;
  symbol_id: string;
  school_id: string | null;
  interpretation_en: string;
  interpretation_ar?: string | null;
  interpretation_ur?: string | null;
  fidelity_level: string;
  source: {
    id: string;
    title_en: string;
    author_en: string;
  };
  school?: {
    id: string;
    name_en: string;
    name_ar?: string | null;
    name_ur?: string | null;
  };
}

// Type expected by InterpretationCard
type InterpretationCardData = Interpretation & { source?: Source };

export default function SymbolDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { language } = useLanguage();

  const { data: symbol, isLoading } = useSymbolBySlug(slug);
  const { data: schools } = useSchoolsOfThought();
  const { data: profile } = useUserProfile();

  const [selectedSchool, setSelectedSchool] = useState<SchoolOfThought | null>(
    null
  );
  const [expandedInterpretation, setExpandedInterpretation] = useState<
    string | null
  >(null);

  // Use user's preferred school as default filter
  const effectiveSchool = selectedSchool || profile?.preferred_school;

  const getName = () => {
    if (!symbol) return "";
    if (language === "ar" && symbol.name_ar) return symbol.name_ar;
    if (language === "ur" && symbol.name_ur) return symbol.name_ur;
    return symbol.name_en;
  };

  const getDescription = () => {
    if (!symbol) return "";
    if (language === "ar" && symbol.description_ar) return symbol.description_ar;
    if (language === "ur" && symbol.description_ur) return symbol.description_ur;
    return symbol.description_en;
  };

  const getSchoolName = (schoolId: string | null) => {
    if (!schoolId) return "";
    const school = schools?.find((s) => s.id === schoolId);
    if (!school) return "";
    if (language === "ar" && school.name_ar) return school.name_ar;
    if (language === "ur" && school.name_ur) return school.name_ur;
    return school.name_en;
  };

  const filteredInterpretations = symbol?.interpretations?.filter(
    (interp: InterpretationWithJoins) =>
      !effectiveSchool || interp.school_id === effectiveSchool
  );

  const isRTL = language === "ar" || language === "ur";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!symbol) {
    return (
      <Card padding="lg" className="text-center">
        <div className="text-5xl mb-4">❓</div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Symbol not found
        </h3>
        <p className="text-gray-600">
          The symbol you&apos;re looking for doesn&apos;t exist.
        </p>
        <Link href="/dictionary" className="mt-4 inline-block text-primary-600 hover:underline">
          Back to Dictionary
        </Link>
      </Card>
    );
  }

  return (
    <div className={isRTL ? "text-right" : ""} dir={isRTL ? "rtl" : "ltr"}>
      {/* Breadcrumb */}
      <nav className="mb-6">
        <Link
          href="/dictionary"
          className="text-primary-600 hover:underline flex items-center gap-1"
        >
          <span>←</span>
          <span>Back to Dictionary</span>
        </Link>
      </nav>

      {/* Symbol Header */}
      <Card padding="lg" className="mb-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1
              className={`text-3xl font-bold text-gray-900 ${
                isRTL ? "font-arabic" : ""
              }`}
            >
              {getName()}
            </h1>

            {/* Multilingual names */}
            {language === "en" && (symbol.name_ar || symbol.name_ur) && (
              <div className="flex gap-3 mt-2 text-gray-500">
                {symbol.name_ar && (
                  <span className="font-arabic" dir="rtl">
                    {symbol.name_ar}
                  </span>
                )}
                {symbol.name_ur && (
                  <span className="font-urdu" dir="rtl">
                    {symbol.name_ur}
                  </span>
                )}
              </div>
            )}

            {symbol.category && (
              <Badge variant="gold" className="mt-3">
                {symbol.category}
              </Badge>
            )}
          </div>
        </div>

        {getDescription() && (
          <p
            className={`mt-4 text-gray-600 leading-relaxed ${
              isRTL ? "font-arabic" : ""
            }`}
          >
            {getDescription()}
          </p>
        )}
      </Card>

      {/* Interpretations */}
      <div className="mb-4 flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-xl font-semibold text-gray-900">Interpretations</h2>

        {/* School Filter */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Filter by school:</span>
          <select
            value={selectedSchool || ""}
            onChange={(e) =>
              setSelectedSchool(
                e.target.value ? (e.target.value as SchoolOfThought) : null
              )
            }
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="">All Schools</option>
            {schools?.map((school) => (
              <option key={school.id} value={school.id}>
                {school.name_en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interpretations List */}
      {filteredInterpretations && filteredInterpretations.length > 0 ? (
        <div className="space-y-4">
          {filteredInterpretations.map((interpretation: InterpretationWithJoins) => (
            <InterpretationCard
              key={interpretation.id}
              interpretation={interpretation as unknown as InterpretationCardData}
              schoolName={getSchoolName(interpretation.school_id || "")}
              language={language as "en" | "ar" | "ur"}
              expanded={expandedInterpretation === interpretation.id}
              onToggle={() =>
                setExpandedInterpretation(
                  expandedInterpretation === interpretation.id
                    ? null
                    : interpretation.id
                )
              }
            />
          ))}
        </div>
      ) : (
        <Card padding="lg" className="text-center">
          <p className="text-gray-600">
            No interpretations available
            {effectiveSchool && " for this school of thought"}.
          </p>
          {effectiveSchool && (
            <button
              onClick={() => setSelectedSchool(null)}
              className="mt-2 text-primary-600 hover:underline"
            >
              View all schools
            </button>
          )}
        </Card>
      )}
    </div>
  );
}
