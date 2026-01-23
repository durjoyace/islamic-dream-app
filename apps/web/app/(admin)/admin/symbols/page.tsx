"use client";

import { useState } from "react";
import {
  useSymbolSearch,
  useCreateSymbol,
  useSymbolCategories,
} from "@islamic-dream/api-client";
import { Card, Button, Input, Spinner, Badge } from "@islamic-dream/ui";

interface SymbolFormData {
  name_en: string;
  name_ar: string;
  slug: string;
  category: string;
  description_en: string;
  description_ar: string;
}

interface Symbol {
  id: string;
  name_en: string;
  name_ar: string | null;
  slug: string;
  category: string | null;
  description_en: string | null;
  description_ar: string | null;
}

export default function SymbolsManagementPage() {
  const { data: symbolsData, isLoading } = useSymbolSearch({ query: "" });
  const { data: categories } = useSymbolCategories();
  const createSymbol = useCreateSymbol();

  const [showForm, setShowForm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState<SymbolFormData>({
    name_en: "",
    name_ar: "",
    slug: "",
    category: "",
    description_en: "",
    description_ar: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    try {
      await createSymbol.mutateAsync({
        name_en: formData.name_en,
        name_ar: formData.name_ar || null,
        slug: formData.slug || formData.name_en.toLowerCase().replace(/\s+/g, "-"),
        category: formData.category || null,
        description_en: formData.description_en || null,
        description_ar: formData.description_ar || null,
      });
      setFormData({
        name_en: "",
        name_ar: "",
        slug: "",
        category: "",
        description_en: "",
        description_ar: "",
      });
      setShowForm(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create symbol";
      setSubmitError(message);
    }
  };

  const symbols = symbolsData?.pages.flatMap((page) => page.symbols) || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Symbol Management</h1>
          <p className="text-gray-600">
            Manage dream symbols and their categories
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ Add Symbol"}
        </Button>
      </div>

      {/* Error Display */}
      {submitError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-3">
            <span className="text-red-500 text-xl">&#9888;</span>
            <div className="flex-1">
              <p className="text-red-700 font-medium">Failed to create symbol</p>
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

      {/* Add Symbol Form */}
      {showForm && (
        <Card padding="lg" className="mb-6">
          <h2 className="text-lg font-semibold mb-4">Add New Symbol</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Name (English)"
                value={formData.name_en}
                onChange={(e) =>
                  setFormData({ ...formData, name_en: e.target.value })
                }
                required
              />
              <Input
                label="Name (Arabic)"
                value={formData.name_ar}
                onChange={(e) =>
                  setFormData({ ...formData, name_ar: e.target.value })
                }
                className="font-arabic"
                dir="rtl"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="URL Slug"
                value={formData.slug}
                onChange={(e) =>
                  setFormData({ ...formData, slug: e.target.value })
                }
                placeholder="auto-generated if empty"
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="">Select category</option>
                  {categories?.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (English)
                </label>
                <textarea
                  value={formData.description_en}
                  onChange={(e) =>
                    setFormData({ ...formData, description_en: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[100px]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Arabic)
                </label>
                <textarea
                  value={formData.description_ar}
                  onChange={(e) =>
                    setFormData({ ...formData, description_ar: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[100px] font-arabic"
                  dir="rtl"
                />
              </div>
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
                isLoading={createSymbol.isPending}
              >
                Add Symbol
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Symbols List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {symbols.map((symbol: Symbol) => (
            <Card key={symbol.id} padding="md">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {symbol.name_en}
                    {symbol.name_ar && (
                      <span className="ml-2 font-arabic text-gray-600">
                        ({symbol.name_ar})
                      </span>
                    )}
                  </h3>
                  {symbol.description_en && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                      {symbol.description_en}
                    </p>
                  )}
                </div>
              </div>
              {symbol.category && (
                <Badge variant="default" className="mt-2">
                  {symbol.category}
                </Badge>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
