import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";

// Demo data for development
const DEMO_SYMBOLS = [
  {
    id: "1",
    slug: "water",
    name_en: "Water",
    name_ar: "ماء",
    name_ur: "پانی",
    category: "nature",
    emoji: "💧",
    description: "Water in dreams often represents life, purification, and spiritual cleansing.",
  },
  {
    id: "2",
    slug: "snake",
    name_en: "Snake",
    name_ar: "ثعبان",
    name_ur: "سانپ",
    category: "animals",
    emoji: "🐍",
    description: "Snakes can represent enemies, hidden dangers, or transformation.",
  },
  {
    id: "3",
    slug: "flying",
    name_en: "Flying",
    name_ar: "طيران",
    name_ur: "اڑنا",
    category: "actions",
    emoji: "🕊️",
    description: "Flying in dreams often symbolizes freedom, spiritual elevation, or ambition.",
  },
  {
    id: "4",
    slug: "moon",
    name_en: "Moon",
    name_ar: "قمر",
    name_ur: "چاند",
    category: "celestial",
    emoji: "🌙",
    description: "The moon represents guidance, Islam, and leadership in dream interpretation.",
  },
  {
    id: "5",
    slug: "lion",
    name_en: "Lion",
    name_ar: "أسد",
    name_ur: "شیر",
    category: "animals",
    emoji: "🦁",
    description: "Lions symbolize power, authority, and sometimes a tyrannical ruler.",
  },
];

const DEMO_INTERPRETATIONS = [
  {
    id: "1",
    symbol_id: "1",
    interpretation_en: "Clean water indicates good tidings, blessings, and spiritual purity. According to Ibn Sirin, drinking clean water in a dream represents lawful earnings.",
    interpretation_ar: "الماء النظيف يدل على البشارة والبركة والطهارة الروحية",
    fidelity_level: "verified",
    source: {
      id: "1",
      title_en: "Tafsir al-Ahlam",
      author_en: "Ibn Sirin",
    },
    school: {
      id: "1",
      name_en: "Sunni - General",
    },
  },
  {
    id: "2",
    symbol_id: "1",
    interpretation_en: "Murky or dirty water suggests trials, difficulties, or unlawful wealth. One should seek repentance and purification.",
    fidelity_level: "scholarly",
    source: {
      id: "2",
      title_en: "Dreams and Interpretations",
      author_en: "Al-Nabulsi",
    },
    school: {
      id: "1",
      name_en: "Sunni - General",
    },
  },
];

const DEMO_CATEGORIES = ["nature", "animals", "actions", "celestial", "objects", "people"];

interface SymbolSearchParams {
  query?: string;
  category?: string;
  school?: string;
  limit?: number;
}

export function useSymbolSearch(params: SymbolSearchParams) {
  const { query, category, limit = 20 } = params;

  return useInfiniteQuery({
    queryKey: ["symbols", "search", params],
    queryFn: async ({ pageParam = 0 }) => {
      if (isDemoMode || !supabase) {
        let filtered = [...DEMO_SYMBOLS];

        if (query) {
          const q = query.toLowerCase();
          filtered = filtered.filter(
            (s) =>
              s.name_en.toLowerCase().includes(q) ||
              s.name_ar?.includes(query) ||
              s.name_ur?.includes(query)
          );
        }

        if (category) {
          filtered = filtered.filter((s) => s.category === category);
        }

        return {
          symbols: filtered.slice(pageParam, pageParam + limit),
          nextPage: filtered.length > pageParam + limit ? pageParam + limit : undefined,
        };
      }

      let queryBuilder = supabase
        .from("dream_symbols")
        .select("*")
        .order("name_en")
        .range(pageParam, pageParam + limit - 1);

      if (query) {
        queryBuilder = queryBuilder.or(
          `name_en.ilike.%${query}%,name_ar.ilike.%${query}%,name_ur.ilike.%${query}%`
        );
      }

      if (category) {
        queryBuilder = queryBuilder.eq("category", category);
      }

      const { data, error } = await queryBuilder;

      if (error) throw error;
      return {
        symbols: data,
        nextPage: data.length === limit ? pageParam + limit : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 0,
  });
}

export function useSymbolBySlug(slug: string) {
  return useQuery({
    queryKey: ["symbol", slug],
    queryFn: async () => {
      if (isDemoMode || !supabase) {
        const symbol = DEMO_SYMBOLS.find((s) => s.slug === slug);
        if (!symbol) throw new Error("Symbol not found");

        const interpretations = DEMO_INTERPRETATIONS.filter(
          (i) => i.symbol_id === symbol.id
        );

        return { ...symbol, interpretations };
      }

      const { data: symbol, error: symbolError } = await supabase
        .from("dream_symbols")
        .select("*")
        .eq("slug", slug)
        .single();

      if (symbolError) throw symbolError;

      const { data: interpretations, error: interpError } = await supabase
        .from("interpretations")
        .select(`*, source:sources(*), school:schools_of_thought(*)`)
        .eq("symbol_id", symbol.id);

      if (interpError) throw interpError;

      return { ...symbol, interpretations };
    },
    enabled: !!slug,
  });
}

export function useSymbolCategories() {
  return useQuery({
    queryKey: ["symbolCategories"],
    queryFn: async () => {
      if (isDemoMode || !supabase) {
        return DEMO_CATEGORIES;
      }

      const { data, error } = await supabase
        .from("dream_symbols")
        .select("category")
        .not("category", "is", null);

      if (error) throw error;

      const categories = [...new Set(data.map((d) => d.category))].filter(
        Boolean
      ) as string[];
      return categories.sort();
    },
  });
}

export function useSources() {
  return useQuery({
    queryKey: ["sources"],
    queryFn: async () => {
      if (isDemoMode || !supabase) {
        return [
          {
            id: "1",
            title_en: "Tafsir al-Ahlam",
            title_ar: "تفسير الأحلام",
            author_en: "Ibn Sirin",
            author_ar: "ابن سيرين",
            is_primary_source: true,
          },
          {
            id: "2",
            title_en: "Dreams and Interpretations",
            author_en: "Al-Nabulsi",
            is_primary_source: true,
          },
        ];
      }

      const { data, error } = await supabase
        .from("sources")
        .select("*, school:schools_of_thought(*)")
        .order("title_en");

      if (error) throw error;
      return data;
    },
  });
}
