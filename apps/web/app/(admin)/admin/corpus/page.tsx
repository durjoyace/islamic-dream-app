"use client";

import { useState } from "react";
import {
  useSources,
  useCreateSource,
  useSchoolsOfThought,
} from "@islamic-dream/api-client";
import { Card, Button, Input, Spinner, Badge } from "@islamic-dream/ui";

export default function CorpusManagementPage() {
  const { data: sources, isLoading } = useSources();
  const { data: schools } = useSchoolsOfThought();
  const createSource = useCreateSource();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title_en: "",
    title_ar: "",
    author_en: "",
    author_ar: "",
    school_id: "",
    publication_year: "",
    description: "",
    is_primary_source: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createSource.mutateAsync({
        ...formData,
        publication_year: formData.publication_year
          ? parseInt(formData.publication_year)
          : null,
        school_id: formData.school_id || null,
      } as any);
      setFormData({
        title_en: "",
        title_ar: "",
        author_en: "",
        author_ar: "",
        school_id: "",
        publication_year: "",
        description: "",
        is_primary_source: false,
      });
      setShowForm(false);
    } catch (error) {
      console.error("Failed to create source:", error);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Source Management</h1>
          <p className="text-gray-600">
            Manage books, texts, and scholarly works
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancel" : "+ Add Source"}
        </Button>
      </div>

      {/* Add Source Form */}
      {showForm && (
        <Card padding="lg" className="mb-6">
          <h2 className="text-lg font-semibold mb-4">Add New Source</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Title (English)"
                value={formData.title_en}
                onChange={(e) =>
                  setFormData({ ...formData, title_en: e.target.value })
                }
                required
              />
              <Input
                label="Title (Arabic)"
                value={formData.title_ar}
                onChange={(e) =>
                  setFormData({ ...formData, title_ar: e.target.value })
                }
                className="font-arabic"
                dir="rtl"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Author (English)"
                value={formData.author_en}
                onChange={(e) =>
                  setFormData({ ...formData, author_en: e.target.value })
                }
                required
              />
              <Input
                label="Author (Arabic)"
                value={formData.author_ar}
                onChange={(e) =>
                  setFormData({ ...formData, author_ar: e.target.value })
                }
                className="font-arabic"
                dir="rtl"
              />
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
              <Input
                label="Publication Year"
                type="number"
                value={formData.publication_year}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    publication_year: e.target.value,
                  })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[100px]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_primary"
                checked={formData.is_primary_source}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    is_primary_source: e.target.checked,
                  })
                }
                className="h-4 w-4 text-primary-600 rounded"
              />
              <label
                htmlFor="is_primary"
                className="text-sm text-gray-700"
              >
                This is a primary classical source
              </label>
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
                isLoading={createSource.isPending}
              >
                Add Source
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Sources List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="space-y-4">
          {sources?.map((source: any) => (
            <Card key={source.id} padding="md">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {source.title_en}
                    {source.title_ar && (
                      <span className="ml-2 font-arabic text-gray-600">
                        ({source.title_ar})
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-gray-600">
                    by {source.author_en}
                    {source.publication_year && ` (${source.publication_year})`}
                  </p>
                  {source.description && (
                    <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                      {source.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {source.is_primary_source && (
                    <Badge variant="gold">Primary Source</Badge>
                  )}
                  {source.school && (
                    <Badge variant="default">{source.school.name_en}</Badge>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
