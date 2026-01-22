import { QueryClient, type QueryClientConfig } from "@tanstack/react-query";

const defaultQueryConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      // Data freshness
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes (garbage collection)

      // Retry configuration
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors (client errors)
        if (error?.status >= 400 && error?.status < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

      // Refetch behavior
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: true,

      // Network mode
      networkMode: "offlineFirst",
    },
    mutations: {
      // Retry mutations once for network errors
      retry: 1,
      retryDelay: 1000,
      networkMode: "offlineFirst",
    },
  },
};

// Singleton query client for the app
let queryClient: QueryClient | null = null;

export function getQueryClient(): QueryClient {
  if (!queryClient) {
    queryClient = new QueryClient(defaultQueryConfig);
  }
  return queryClient;
}

// Create a new query client (useful for testing or SSR)
export function createQueryClient(): QueryClient {
  return new QueryClient(defaultQueryConfig);
}

// Query key factory for consistent key management
export const queryKeys = {
  // Auth
  auth: {
    user: ["auth", "user"] as const,
    profile: ["auth", "profile"] as const,
  },

  // Dictionary
  dictionary: {
    all: ["dictionary"] as const,
    search: (query: string, filters?: Record<string, any>) =>
      ["dictionary", "search", query, filters] as const,
    symbol: (slug: string) => ["dictionary", "symbol", slug] as const,
    categories: ["dictionary", "categories"] as const,
  },

  // Dreams
  dreams: {
    all: ["dreams"] as const,
    list: (page?: number) => ["dreams", "list", page] as const,
    history: ["dreams", "history"] as const,
    detail: (id: string) => ["dreams", "detail", id] as const,
    stats: ["dreams", "stats"] as const,
    bookmarks: ["dreams", "bookmarks"] as const,
  },

  // Schools
  schools: {
    all: ["schools"] as const,
    detail: (id: string) => ["schools", "detail", id] as const,
  },

  // Sources
  sources: {
    all: ["sources"] as const,
    detail: (id: string) => ["sources", "detail", id] as const,
  },

  // Admin
  admin: {
    stats: ["admin", "stats"] as const,
    users: (page?: number) => ["admin", "users", page] as const,
    symbols: (page?: number) => ["admin", "symbols", page] as const,
  },

  // Scholar
  scholar: {
    queue: (filters?: Record<string, any>) =>
      ["scholar", "queue", filters] as const,
    reviews: (page?: number) => ["scholar", "reviews", page] as const,
  },
} as const;

// Utility to invalidate related queries
export function invalidateRelatedQueries(
  client: QueryClient,
  type: "dream" | "symbol" | "review"
) {
  switch (type) {
    case "dream":
      client.invalidateQueries({ queryKey: queryKeys.dreams.all });
      client.invalidateQueries({ queryKey: queryKeys.dreams.stats });
      client.invalidateQueries({ queryKey: queryKeys.admin.stats });
      break;
    case "symbol":
      client.invalidateQueries({ queryKey: queryKeys.dictionary.all });
      client.invalidateQueries({ queryKey: queryKeys.admin.stats });
      break;
    case "review":
      client.invalidateQueries({ queryKey: queryKeys.scholar.queue() });
      client.invalidateQueries({ queryKey: queryKeys.dreams.all });
      client.invalidateQueries({ queryKey: queryKeys.admin.stats });
      break;
  }
}
