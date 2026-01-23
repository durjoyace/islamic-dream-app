import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";

// Mock the supabase module
vi.mock("../supabase", () => ({
  isDemoMode: false,
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(),
      signInWithPassword: vi.fn(),
      signInWithOAuth: vi.fn(),
      signOut: vi.fn(),
      signUp: vi.fn(),
    },
  },
}));

// Import after mock is set up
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

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default mock for onAuthStateChange - returns unsubscribe function
    vi.mocked(supabase!.auth.onAuthStateChange).mockReturnValue({
      data: {
        subscription: {
          unsubscribe: vi.fn(),
        },
      },
    } as any);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("starts in loading state", async () => {
    // Mock getSession to resolve after a delay
    vi.mocked(supabase!.auth.getSession).mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () => resolve({ data: { session: null }, error: null }),
            100
          )
        )
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    // Initially should be loading
    expect(result.current.isLoading).toBe(true);
  });

  it("returns user after session load", async () => {
    const mockUser = {
      id: "user-123",
      email: "test@example.com",
      created_at: "2024-01-01T00:00:00Z",
    };

    const mockSession = {
      user: mockUser,
      access_token: "test-token",
    };

    vi.mocked(supabase!.auth.getSession).mockResolvedValue({
      data: { session: mockSession as any },
      error: null,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeDefined();
    expect(result.current.user?.email).toBe("test@example.com");
  });

  it("returns null user when no session", async () => {
    vi.mocked(supabase!.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeNull();
  });

  it("signs out and clears user", async () => {
    vi.mocked(supabase!.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    });
    vi.mocked(supabase!.auth.signOut).mockResolvedValue({ error: null });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.signOut();
    });

    expect(supabase!.auth.signOut).toHaveBeenCalled();
  });

  it("signInWithGoogle calls OAuth provider", async () => {
    vi.mocked(supabase!.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    });
    vi.mocked(supabase!.auth.signInWithOAuth).mockResolvedValue({
      data: { provider: "google", url: "https://google.com/oauth" },
      error: null,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.signInWithGoogle();
    });

    expect(supabase!.auth.signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: "google",
      })
    );
  });

  it("signIn calls signInWithPassword", async () => {
    vi.mocked(supabase!.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    });
    vi.mocked(supabase!.auth.signInWithPassword).mockResolvedValue({
      data: { user: null as any, session: null },
      error: null,
    } as any);

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.signIn("test@example.com", "password123");
    });

    expect(supabase!.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password123",
    });
  });

  it("throws on signIn error", async () => {
    vi.mocked(supabase!.auth.getSession).mockResolvedValue({
      data: { session: null },
      error: null,
    });
    vi.mocked(supabase!.auth.signInWithPassword).mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Invalid credentials", status: 401 } as any,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await expect(
      act(async () => {
        await result.current.signIn("test@example.com", "wrongpassword");
      })
    ).rejects.toThrow("Invalid credentials");
  });
});

describe("useAuth - demo mode", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("handles demo mode with demo user", async () => {
    // Re-mock with demo mode enabled
    vi.doMock("../supabase", () => ({
      isDemoMode: true,
      supabase: null,
    }));

    // Clear module cache and re-import
    const { useAuth: useAuthDemo } = await import("../hooks/useAuth");

    const { result } = renderHook(() => useAuthDemo(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.user).toBeDefined();
    expect(result.current.user?.email).toBe("demo@example.com");
  });
});
