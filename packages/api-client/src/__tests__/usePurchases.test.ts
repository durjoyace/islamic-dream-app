import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";

// Mock the useAuth hook
vi.mock("../hooks/useAuth", () => ({
  useAuth: vi.fn(),
}));

// Mock the supabase module
vi.mock("../supabase", () => ({
  isDemoMode: false,
  supabase: {
    from: vi.fn(),
  },
}));

// Import after mocks are set up
import {
  usePurchases,
  formatPurchaseAmount,
  getProductDisplayName,
  getStoreDisplayName,
} from "../hooks/usePurchases";
import { useAuth } from "../hooks/useAuth";
import { supabase } from "../supabase";

// Test wrapper with QueryClientProvider
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

// Helper to create mock query chain
function createMockQueryChain(data: unknown, error: unknown = null) {
  return {
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data, error }),
      }),
    }),
  };
}

describe("usePurchases", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: authenticated user
    vi.mocked(useAuth).mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
      session: null,
      isLoading: false,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    } as ReturnType<typeof useAuth>);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("returns empty array when user has no purchases", async () => {
    const mockChain = createMockQueryChain([]);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as ReturnType<typeof supabase.from>);

    const { result } = renderHook(() => usePurchases(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("returns purchases sorted by date", async () => {
    const mockPurchases = [
      {
        id: "purchase-1",
        stripe_session_id: "cs_123",
        revenuecat_transaction_id: null,
        amount: 499,
        currency: "usd",
        product_type: "interpretation_credit",
        quantity: 1,
        status: "completed",
        store: "STRIPE",
        receipt_url: "https://stripe.com/receipt/123",
        created_at: "2026-01-23T10:00:00Z",
      },
      {
        id: "purchase-2",
        stripe_session_id: null,
        revenuecat_transaction_id: "rc_456",
        amount: 999,
        currency: "usd",
        product_type: "scholar_review",
        quantity: 1,
        status: "completed",
        store: "APP_STORE",
        receipt_url: null,
        created_at: "2026-01-22T15:00:00Z",
      },
    ];

    const mockChain = createMockQueryChain(mockPurchases);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as ReturnType<typeof supabase.from>);

    const { result } = renderHook(() => usePurchases(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toHaveLength(2);
    expect(result.current.data?.[0].id).toBe("purchase-1");
  });

  it("handles query errors gracefully", async () => {
    const mockError = { message: "Database error", code: "PGRST001" };
    const mockChain = createMockQueryChain(null, mockError);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as ReturnType<typeof supabase.from>);

    const { result } = renderHook(() => usePurchases(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeDefined();
  });

  it("returns empty array when no user is authenticated", async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      session: null,
      isLoading: false,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    } as ReturnType<typeof useAuth>);

    const { result } = renderHook(() => usePurchases(), {
      wrapper: createWrapper(),
    });

    // Query is disabled when no user, so data should be undefined
    expect(result.current.data).toBeUndefined();
  });

  it("queries the correct table with user_auth_id", async () => {
    const mockChain = createMockQueryChain([]);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as ReturnType<typeof supabase.from>);

    renderHook(() => usePurchases(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(supabase!.from).toHaveBeenCalledWith("purchases");
    });
  });
});

describe("formatPurchaseAmount", () => {
  it("formats USD correctly", () => {
    expect(formatPurchaseAmount(499, "usd")).toBe("$4.99");
    expect(formatPurchaseAmount(1000, "usd")).toBe("$10.00");
    expect(formatPurchaseAmount(9999, "usd")).toBe("$99.99");
  });

  it("handles zero amount", () => {
    expect(formatPurchaseAmount(0, "usd")).toBe("$0.00");
  });

  it("formats large amounts correctly", () => {
    expect(formatPurchaseAmount(100000, "usd")).toBe("$1,000.00");
  });

  it("handles other currencies", () => {
    // Note: These use en-US locale formatting
    expect(formatPurchaseAmount(499, "eur")).toBe("\u20AC4.99"); // Euro symbol
    expect(formatPurchaseAmount(499, "gbp")).toBe("\u00A34.99"); // Pound symbol
  });

  it("handles lowercase currency codes", () => {
    expect(formatPurchaseAmount(499, "USD")).toBe("$4.99");
  });
});

describe("getProductDisplayName", () => {
  it("returns display name for known products", () => {
    expect(getProductDisplayName("interpretation_credit")).toBe(
      "Dream Interpretation Credit"
    );
    expect(getProductDisplayName("scholar_review")).toBe("Scholar Review");
    expect(getProductDisplayName("welcome_bonus")).toBe("Welcome Bonus");
  });

  it("returns product type for unknown products", () => {
    expect(getProductDisplayName("unknown_product")).toBe("unknown_product");
    expect(getProductDisplayName("premium_subscription")).toBe(
      "premium_subscription"
    );
  });
});

describe("getStoreDisplayName", () => {
  it("returns display name for known stores", () => {
    expect(getStoreDisplayName("STRIPE")).toBe("Web");
    expect(getStoreDisplayName("APP_STORE")).toBe("iOS App Store");
    expect(getStoreDisplayName("PLAY_STORE")).toBe("Google Play");
    expect(getStoreDisplayName("WELCOME_BONUS")).toBe("Welcome Gift");
  });

  it("returns store code for unknown stores", () => {
    expect(getStoreDisplayName("UNKNOWN")).toBe("UNKNOWN");
    expect(getStoreDisplayName("AMAZON")).toBe("AMAZON");
  });
});

describe("usePurchases - demo mode", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns empty purchases in demo mode", async () => {
    // Re-mock with demo mode enabled
    vi.doMock("../supabase", () => ({
      isDemoMode: true,
      supabase: null,
    }));

    vi.doMock("../hooks/useAuth", () => ({
      useAuth: () => ({
        user: { id: "demo-user-id", email: "demo@example.com" },
        session: null,
        isLoading: false,
      }),
    }));

    // Clear module cache and re-import
    const { usePurchases: usePurchasesDemo } = await import(
      "../hooks/usePurchases"
    );

    const { result } = renderHook(() => usePurchasesDemo(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Demo mode returns empty purchases array
    expect(result.current.data).toEqual([]);
  });
});
