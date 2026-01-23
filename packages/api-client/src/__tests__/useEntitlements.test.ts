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
import { useEntitlements, useCanInterpret } from "../hooks/useEntitlements";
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
function createMockQueryChain(data: any, error: any = null) {
  return {
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data, error }),
      }),
    }),
  };
}

describe("useEntitlements", () => {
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
    } as any);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("returns entitlements for authenticated user", async () => {
    const mockEntitlements = [
      {
        id: "ent-1",
        user_auth_id: "user-123",
        entitlement_id: "premium_access",
        is_active: true,
        expires_at: "2025-12-31T00:00:00Z",
      },
      {
        id: "ent-2",
        user_auth_id: "user-123",
        entitlement_id: "interpretation_credit",
        is_active: true,
        expires_at: null,
      },
    ];

    const mockChain = createMockQueryChain(mockEntitlements);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as any);

    const { result } = renderHook(() => useEntitlements(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data?.has_premium).toBe(true);
    expect(result.current.data?.interpretation_credits).toBe(1);
  });

  it("returns no entitlements for user without premium", async () => {
    const mockEntitlements = [
      {
        id: "ent-1",
        user_auth_id: "user-123",
        entitlement_id: "interpretation_credit",
        is_active: true,
        expires_at: null,
      },
    ];

    const mockChain = createMockQueryChain(mockEntitlements);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as any);

    const { result } = renderHook(() => useEntitlements(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data?.has_premium).toBe(false);
    expect(result.current.data?.interpretation_credits).toBe(1);
  });

  it("returns empty entitlements when user has none", async () => {
    const mockChain = createMockQueryChain([]);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as any);

    const { result } = renderHook(() => useEntitlements(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data?.has_premium).toBe(false);
    expect(result.current.data?.interpretation_credits).toBe(0);
  });

  it("handles query errors gracefully", async () => {
    const mockError = { message: "Database error", code: "PGRST001" };
    const mockChain = createMockQueryChain(null, mockError);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as any);

    const { result } = renderHook(() => useEntitlements(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeDefined();
  });

  it("returns demo entitlements when no user", async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      session: null,
      isLoading: false,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    } as any);

    const { result } = renderHook(() => useEntitlements(), {
      wrapper: createWrapper(),
    });

    // Query is disabled when no user, so data should be undefined
    expect(result.current.data).toBeUndefined();
  });
});

describe("useEntitlements - demo mode", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns demo entitlements in demo mode", async () => {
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
    const { useEntitlements: useEntitlementsDemo } = await import(
      "../hooks/useEntitlements"
    );

    const { result } = renderHook(() => useEntitlementsDemo(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Demo mode provides 1 free credit, no premium
    expect(result.current.data?.has_premium).toBe(false);
    expect(result.current.data?.interpretation_credits).toBe(1);
  });
});

describe("useCanInterpret", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
      session: null,
      isLoading: false,
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      signInWithGoogle: vi.fn(),
    } as any);
  });

  it("returns true when user has credits", async () => {
    const mockEntitlements = [
      {
        id: "ent-1",
        user_auth_id: "user-123",
        entitlement_id: "interpretation_credit",
        is_active: true,
        expires_at: null,
      },
    ];

    const mockChain = createMockQueryChain(mockEntitlements);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as any);

    const { result } = renderHook(() => useCanInterpret(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.canInterpret).toBe(true);
  });

  it("returns true when user has premium", async () => {
    const mockEntitlements = [
      {
        id: "ent-1",
        user_auth_id: "user-123",
        entitlement_id: "premium_access",
        is_active: true,
        expires_at: "2025-12-31T00:00:00Z",
      },
    ];

    const mockChain = createMockQueryChain(mockEntitlements);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as any);

    const { result } = renderHook(() => useCanInterpret(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.canInterpret).toBe(true);
  });

  it("returns false when user has no entitlements", async () => {
    const mockChain = createMockQueryChain([]);
    vi.mocked(supabase!.from).mockReturnValue(mockChain as any);

    const { result } = renderHook(() => useCanInterpret(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.canInterpret).toBe(false);
  });
});
