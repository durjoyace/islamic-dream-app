import React, { useState } from "react";
import { cn } from "../../utils";
import { Button } from "../../primitives/Button";
import { TextArea } from "../../primitives/TextArea";
import { Input } from "../../primitives/Input";
import { SchoolSelector } from "../SchoolSelector";
import type { SchoolOfThought, DreamSubmissionInput } from "@islamic-dream/types";

interface School {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string | null;
  branch: string;
}

interface DreamFormProps {
  schools: School[];
  defaultSchool?: SchoolOfThought | null;
  language?: "en" | "ar" | "ur";
  onSubmit: (data: DreamSubmissionInput) => void;
  isSubmitting?: boolean;
  className?: string;
}

export function DreamForm({
  schools,
  defaultSchool,
  language = "en",
  onSubmit,
  isSubmitting = false,
  className,
}: DreamFormProps) {
  const [dreamText, setDreamText] = useState("");
  const [context, setContext] = useState("");
  const [selectedSchool, setSelectedSchool] = useState<SchoolOfThought | null>(
    defaultSchool || null
  );
  const [requestReview, setRequestReview] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isRTL = language === "ar" || language === "ur";

  const labels = {
    en: {
      dreamLabel: "Describe your dream",
      dreamPlaceholder:
        "Share the details of your dream. Include as much detail as you remember...",
      contextLabel: "Context (optional)",
      contextPlaceholder:
        "Any relevant life context that might help with interpretation...",
      schoolLabel: "School of Thought",
      reviewLabel: "Request Scholar Review",
      reviewDescription:
        "A qualified scholar will review the AI interpretation",
      submit: "Get Interpretation",
      submitting: "Processing...",
    },
    ar: {
      dreamLabel: "صف حلمك",
      dreamPlaceholder: "شارك تفاصيل حلمك. اذكر أكبر قدر تتذكره...",
      contextLabel: "السياق (اختياري)",
      contextPlaceholder: "أي سياق حياتي قد يساعد في التفسير...",
      schoolLabel: "المذهب",
      reviewLabel: "طلب مراجعة عالم",
      reviewDescription: "سيراجع عالم مؤهل تفسير الذكاء الاصطناعي",
      submit: "احصل على التفسير",
      submitting: "جاري المعالجة...",
    },
    ur: {
      dreamLabel: "اپنا خواب بیان کریں",
      dreamPlaceholder:
        "اپنے خواب کی تفصیلات شیئر کریں۔ جتنا یاد ہے سب لکھیں...",
      contextLabel: "سیاق و سباق (اختیاری)",
      contextPlaceholder:
        "کوئی متعلقہ زندگی کا سیاق و سباق جو تعبیر میں مدد کر سکے...",
      schoolLabel: "مسلک",
      reviewLabel: "عالم کا جائزہ درخواست کریں",
      reviewDescription: "ایک اہل عالم AI تعبیر کا جائزہ لیں گے",
      submit: "تعبیر حاصل کریں",
      submitting: "پروسیسنگ...",
    },
  };

  const t = labels[language];

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (dreamText.length < 10) {
      newErrors.dreamText =
        language === "en"
          ? "Please describe your dream in more detail (at least 10 characters)"
          : "يرجى وصف حلمك بمزيد من التفصيل";
    }

    if (dreamText.length > 5000) {
      newErrors.dreamText =
        language === "en"
          ? "Dream description is too long (max 5000 characters)"
          : "وصف الحلم طويل جدًا";
    }

    if (!selectedSchool) {
      newErrors.school =
        language === "en"
          ? "Please select a school of thought"
          : "يرجى اختيار المذهب";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    onSubmit({
      dream_text: dreamText,
      context: context || undefined,
      preferred_school: selectedSchool!,
      review_requested: requestReview,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn("space-y-6", isRTL && "text-right", className)}
      dir={isRTL ? "rtl" : "ltr"}
    >
      {/* Dream Text */}
      <TextArea
        label={t.dreamLabel}
        placeholder={t.dreamPlaceholder}
        value={dreamText}
        onChange={(e) => setDreamText(e.target.value)}
        error={errors.dreamText}
        className={cn("min-h-[200px]", isRTL && "font-arabic")}
        required
      />

      {/* Context */}
      <Input
        label={t.contextLabel}
        placeholder={t.contextPlaceholder}
        value={context}
        onChange={(e) => setContext(e.target.value)}
        className={cn(isRTL && "font-arabic")}
      />

      {/* School Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t.schoolLabel}
        </label>
        <SchoolSelector
          schools={schools}
          selectedSchool={selectedSchool}
          onSelect={setSelectedSchool}
          language={language}
        />
        {errors.school && (
          <p className="mt-1 text-sm text-red-600">{errors.school}</p>
        )}
      </div>

      {/* Request Review Toggle */}
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          id="requestReview"
          checked={requestReview}
          onChange={(e) => setRequestReview(e.target.checked)}
          className="mt-1 h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
        />
        <div>
          <label
            htmlFor="requestReview"
            className="text-sm font-medium text-gray-700"
          >
            {t.reviewLabel}
          </label>
          <p className="text-xs text-gray-500">{t.reviewDescription}</p>
        </div>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isSubmitting}
        className="w-full"
      >
        {isSubmitting ? t.submitting : t.submit}
      </Button>
    </form>
  );
}
