"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useSymbolSearch, useSymbolCategories } from "@islamic-dream/api-client";
import { Input, Card, SymbolCard, Spinner } from "@islamic-dream/ui";
import { useLanguage } from "@islamic-dream/i18n";
import { useDebounce } from "@/hooks/useDebounce";

export default function DictionaryPage() {
  const { language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const debouncedQuery = useDebounce(searchQuery, 300);

  const {
    data: symbolsData,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSymbolSearch({
    query: debouncedQuery || undefined,
    category: selectedCategory || undefined,
  });

  const { data: categories } = useSymbolCategories();

  const symbols = symbolsData?.pages.flatMap((page) => page.symbols) || [];

  const handleCategoryClick = (category: string | null) => {
    setSelectedCategory(category === selectedCategory ? null : category);
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dream Dictionary</h1>
        <p className="text-gray-600 mt-2">
          Explore Islamic dream symbols and their interpretations
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <Input
          placeholder="Search for a symbol..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-md"
        />
      </div>

      {/* Categories */}
      {categories && categories.length > 0 && (
        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleCategoryClick(null)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                !selectedCategory
                  ? "bg-primary-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => handleCategoryClick(category)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors capitalize ${
                  selectedCategory === category
                    ? "bg-primary-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : symbols.length === 0 ? (
        <Card padding="lg" className="text-center">
          <div className="text-5xl mb-4">🔍</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No symbols found
          </h3>
          <p className="text-gray-600">
            {searchQuery
              ? `No symbols found for "${searchQuery}"`
              : "No symbols available in this category"}
          </p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="mt-4 text-primary-600 hover:underline"
            >
              Clear search
            </button>
          )}
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {symbols.map((symbol) => (
              <Link
                key={symbol.id}
                href={`/dictionary/${symbol.slug}`}
              >
                <SymbolCard
                  symbol={symbol}
                  language={language as "en" | "ar" | "ur"}
                />
              </Link>
            ))}
          </div>

          {/* Load More */}
          {hasNextPage && (
            <div className="mt-8 text-center">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="btn-outline"
              >
                {isFetchingNextPage ? (
                  <span className="flex items-center gap-2">
                    <Spinner size="sm" />
                    Loading...
                  </span>
                ) : (
                  "Load More"
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
