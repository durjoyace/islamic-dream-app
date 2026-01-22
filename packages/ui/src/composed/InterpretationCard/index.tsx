import React from "react";
import { cn } from "../../utils";
import { Card } from "../../primitives/Card";
import { FidelityBadge } from "../FidelityBadge";
import type { Interpretation, Source, FidelityLevel } from "@islamic-dream/types";

interface InterpretationCardProps {
  interpretation: Interpretation & { source?: Source };
  schoolName?: string;
  language?: "en" | "ar" | "ur";
  expanded?: boolean;
  onToggle?: () => void;
  className?: string;
}

export function InterpretationCard({
  interpretation,
  schoolName,
  language = "en",
  expanded = false,
  onToggle,
  className,
}: InterpretationCardProps) {
  const getText = () => {
    if (language === "ar" && interpretation.interpretation_ar) {
      return interpretation.interpretation_ar;
    }
    if (language === "ur" && interpretation.interpretation_ur) {
      return interpretation.interpretation_ur;
    }
    return interpretation.interpretation_en;
  };

  const getSourceTitle = () => {
    if (!interpretation.source) return null;
    if (language === "ar" && interpretation.source.title_ar) {
      return interpretation.source.title_ar;
    }
    if (language === "ur" && interpretation.source.title_ur) {
      return interpretation.source.title_ur;
    }
    return interpretation.source.title_en;
  };

  const getAuthorName = () => {
    if (!interpretation.source) return null;
    if (language === "ar" && interpretation.source.author_ar) {
      return interpretation.source.author_ar;
    }
    if (language === "ur" && interpretation.source.author_ur) {
      return interpretation.source.author_ur;
    }
    return interpretation.source.author_en;
  };

  const isRTL = language === "ar" || language === "ur";

  return (
    <Card
      variant="outlined"
      padding="md"
      className={cn(
        "transition-all",
        isRTL && "text-right",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {schoolName && (
            <span className="text-sm font-medium text-primary-700 bg-primary-50 px-2 py-1 rounded">
              {schoolName}
            </span>
          )}
          <FidelityBadge
            fidelity={interpretation.fidelity as FidelityLevel}
            size="sm"
          />
          {interpretation.scholar_verified && (
            <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
              Scholar Verified
            </span>
          )}
        </div>
        {onToggle && (
          <button
            onClick={onToggle}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg
              className={cn(
                "w-5 h-5 transition-transform",
                expanded && "rotate-180"
              )}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Interpretation Text */}
      <p
        className={cn(
          "text-gray-800 leading-relaxed",
          !expanded && "line-clamp-3",
          isRTL && "font-arabic"
        )}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {getText()}
      </p>

      {/* Source Citation */}
      {interpretation.source && (
        <div
          className={cn(
            "mt-4 pt-3 border-t border-gray-100",
            isRTL && "text-right"
          )}
        >
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <svg
              className="w-4 h-4 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
            <span className={cn(isRTL && "font-arabic")}>
              {getSourceTitle()}
            </span>
            <span className="text-gray-400">•</span>
            <span className={cn(isRTL && "font-arabic")}>
              {getAuthorName()}
            </span>
            {interpretation.page_reference && (
              <>
                <span className="text-gray-400">•</span>
                <span>p. {interpretation.page_reference}</span>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
