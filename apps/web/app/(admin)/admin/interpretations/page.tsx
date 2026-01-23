"use client";

import { useState } from "react";
import {
  useSymbolSearch,
  useSources,
  useSchoolsOfThought,
  useCreateInterpretation,
} from "@islamic-dream/api-client";
import { Card, Button, Input, Spinner } from "@islamic-dream/ui";

interface InterpretationFormData {
  symbol_id: string;
  source_id: string;
  school_id: string;
  interpretation_en: string;
  interpretation_ar: string;
  page_reference: string;
  hadith_reference: string;
  fidelity_level: string;
}

interface Symbol {
  id: string;
  name_en: string;
  name_ar: string | null;
}

interface Source {
  id: string;
  title_en: string;
  author_en: string;
}

export default function InterpretationsManagementPage() {
  const { data: symbolsData, isLoading: symbolsLoading } = useSymbolSearch({ query: "" });
  const { data: sources, isLoading: sourcesLoading } = useSources();
  const { data: schools } = useSchoolsOfThought();
  const createInterpretation = useCreateInterpretation();

  const [showForm, setShowForm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState<InterpretationFormData>({
    symbol_id: "",
    source_id: "",
    school_id: "",
    interpretation_en: "",
    interpretation_ar: "",
    page_reference: "",
    hadith_reference: "",
    fidelity_level: "scholarly",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    try {
      await createInterpretation.mutateAsync({
        symbol_id: formData.symbol_id,
        source_id: formData.source_id || null,
        school_id: formData.school_id || null,
        interpretation_en: formData.interpretation_en,
        interpretation_ar: formData.interpretation_ar || null,
        page_reference: formData.page_reference || null,
        hadith_reference: formData.hadith_reference || null,
        fidelity_level: formData.fidelity_level as "verified" | "scholarly" | "interpreted" | "speculative",
      });
      setFormData({
        symbol_id: "",
        source_id: "",
        school_id: "",
        interpretation_en: "",
        interpretation_ar: "",
        page_reference: "",
        hadith_reference: "",
        fidelity_level: "scholarly",
      });
      setShowForm(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create interpretation";
      setSubmitError(message);
    }
  };

  const symbols = symbolsData?.pages.flatMap((page) => page.symbols) || [];
  const isLoading = symbolsLoading || sourcesLoading;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Interpretation Management
          </h1>
          <p className="text-gray-600">
            Link symbols to sources with scholarly interpretations
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ Add Interpretation"}
        </Button>
      </div>

      {/* Error Display */}
      {submitError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <span className="text-red-500 text-xl">&#9888;</span>
            <div className="flex-1">
              <p className="text-red-700 font-medium">Failed to create interpretation</p>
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

      {/* Add Interpretation Form */}
      {showForm && (
        <Card padding="lg" className="mb-6">
          <h2 className="text-lg font-semibold mb-4">Add New Interpretation</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Symbol *
                </label>
                <select
                  value={formData.symbol_id}
                  onChange={(e) =>
                    setFormData({ ...formData, symbol_id: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  required
                >
                  <option value="">Select symbol</option>
                  {symbols.map((symbol: Symbol) => (
                    <option key={symbol.id} value={symbol.id}>
                      {symbol.name_en}
                      {symbol.name_ar ? ` (${symbol.name_ar})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Source
                </label>
                <select
                  value={formData.source_id}
                  onChange={(e) =>
                    setFormData({ ...formData, source_id: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="">No specific source</option>
                  {sources?.map((source: Source) => (
                    <option key={source.id} value={source.id}>
                      {source.title_en} - {source.author_en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  School of Thought
                </label>
                <select
                  value={formData.school_id}
                  onChange={(e) =>
                    setFormData({ ...formData, school_id: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="">General (All Schools)</option>
                  {schools?.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fidelity Level
                </label>
                <select
                  value={formData.fidelity_level}
                  onChange={(e) =>
                    setFormData({ ...formData, fidelity_level: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="verified">Verified - Direct citation</option>
                  <option value="scholarly">Scholarly - Based on classical sources</option>
                  <option value="interpreted">Interpreted - Derived interpretation</option>
                  <option value="speculative">Speculative - No direct source</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Interpretation (English) *
              </label>
              <textarea
                value={formData.interpretation_en}
                onChange={(e) =>
                  setFormData({ ...formData, interpretation_en: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[120px]"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Interpretation (Arabic)
              </label>
              <textarea
                value={formData.interpretation_ar}
                onChange={(e) =>
                  setFormData({ ...formData, interpretation_ar: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[120px] font-arabic"
                dir="rtl"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Page Reference"
                value={formData.page_reference}
                onChange={(e) =>
                  setFormData({ ...formData, page_reference: e.target.value })
                }
                placeholder="e.g., p. 45-47"
              />
              <Input
                label="Hadith Reference"
                value={formData.hadith_reference}
                onChange={(e) =>
                  setFormData({ ...formData, hadith_reference: e.target.value })
                }
                placeholder="e.g., Bukhari 6983"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={createInterpretation.isPending}
              >
                Add Interpretation
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Instructions */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : (
        <Card padding="lg">
          <div className="text-center py-8">
            <div className="text-6xl mb-4">📝</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Add Interpretations
            </h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Use the form above to add scholarly interpretations for dream symbols.
              Link them to classical sources and specify the school of thought for
              accurate attribution.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-4 max-w-lg mx-auto text-center">
              <div>
                <div className="text-2xl font-bold text-primary-600">
                  {symbols.length}
                </div>
                <div className="text-sm text-gray-500">Symbols</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary-600">
                  {sources?.length || 0}
                </div>
                <div className="text-sm text-gray-500">Sources</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary-600">
                  {schools?.length || 0}
                </div>
                <div className="text-sm text-gray-500">Schools</div>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
