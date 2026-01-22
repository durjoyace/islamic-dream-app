import React from "react";
import { cn } from "../../utils";
import type { DreamSymbol } from "@islamic-dream/types";

interface SymbolCardProps {
  symbol: DreamSymbol;
  language?: "en" | "ar" | "ur";
  onClick?: () => void;
  className?: string;
}

export function SymbolCard({
  symbol,
  language = "en",
  onClick,
  className,
}: SymbolCardProps) {
  const getName = () => {
    if (language === "ar" && symbol.name_ar) return symbol.name_ar;
    if (language === "ur" && symbol.name_ur) return symbol.name_ur;
    return symbol.name_en;
  };

  const getDescription = () => {
    if (language === "ar" && symbol.description_ar) return symbol.description_ar;
    if (language === "ur" && symbol.description_ur) return symbol.description_ur;
    return symbol.description_en;
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        "p-4 bg-white rounded-xl shadow-sm border border-gray-100",
        "hover:shadow-md hover:border-primary-200 transition-all cursor-pointer",
        language === "ar" || language === "ur" ? "text-right" : "text-left",
        className
      )}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <h3
        className={cn(
          "text-lg font-semibold text-gray-900 mb-1",
          (language === "ar" || language === "ur") && "font-arabic"
        )}
      >
        {getName()}
      </h3>

      {symbol.category && (
        <span className="inline-block px-2 py-0.5 bg-gold-100 text-gold-800 text-xs rounded-full mb-2">
          {symbol.category}
        </span>
      )}

      {getDescription() && (
        <p
          className={cn(
            "text-sm text-gray-600 line-clamp-2",
            (language === "ar" || language === "ur") && "font-arabic"
          )}
        >
          {getDescription()}
        </p>
      )}

      {/* Show alternate names if available */}
      {language === "en" && (symbol.name_ar || symbol.name_ur) && (
        <div className="mt-2 flex gap-2 text-xs text-gray-500">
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
    </div>
  );
}
