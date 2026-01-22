// Standardized error types for the application
export type ApiErrorCode =
  | "NETWORK_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "UNKNOWN_ERROR";

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  status?: number;
  details?: Record<string, any>;
  originalError?: unknown;
}

// Error messages for user display
const errorMessages: Record<ApiErrorCode, string> = {
  NETWORK_ERROR: "Unable to connect. Please check your internet connection.",
  UNAUTHORIZED: "Please sign in to continue.",
  FORBIDDEN: "You don't have permission to perform this action.",
  NOT_FOUND: "The requested resource was not found.",
  VALIDATION_ERROR: "Please check your input and try again.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  SERVER_ERROR: "Something went wrong on our end. Please try again later.",
  UNKNOWN_ERROR: "An unexpected error occurred. Please try again.",
};

// Parse error from various sources into standardized format
export function parseError(error: unknown): ApiError {
  // Handle network errors
  if (error instanceof TypeError && error.message === "Failed to fetch") {
    return {
      code: "NETWORK_ERROR",
      message: errorMessages.NETWORK_ERROR,
      originalError: error,
    };
  }

  // Handle Supabase errors
  if (isSupabaseError(error)) {
    return parseSupabaseError(error);
  }

  // Handle fetch Response errors
  if (error instanceof Response) {
    return parseResponseError(error);
  }

  // Handle errors with status codes
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as any).status;
    const message = (error as any).message || (error as any).error_description;
    return parseStatusError(status, message, error);
  }

  // Handle standard Error objects
  if (error instanceof Error) {
    return {
      code: "UNKNOWN_ERROR",
      message: error.message || errorMessages.UNKNOWN_ERROR,
      originalError: error,
    };
  }

  // Fallback for unknown error types
  return {
    code: "UNKNOWN_ERROR",
    message: errorMessages.UNKNOWN_ERROR,
    originalError: error,
  };
}

function isSupabaseError(error: unknown): error is { code: string; message: string; details?: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error
  );
}

function parseSupabaseError(error: { code: string; message: string; details?: string }): ApiError {
  // Map Supabase error codes to our codes
  const supabaseCodeMap: Record<string, ApiErrorCode> = {
    "PGRST301": "UNAUTHORIZED",
    "42501": "FORBIDDEN",
    "23505": "VALIDATION_ERROR", // Unique constraint violation
    "23503": "VALIDATION_ERROR", // Foreign key violation
    "22P02": "VALIDATION_ERROR", // Invalid input syntax
  };

  const code = supabaseCodeMap[error.code] || "SERVER_ERROR";

  return {
    code,
    message: error.message || errorMessages[code],
    details: error.details ? { details: error.details } : undefined,
    originalError: error,
  };
}

function parseResponseError(response: Response): ApiError {
  return parseStatusError(response.status, response.statusText, response);
}

function parseStatusError(status: number, message?: string, originalError?: unknown): ApiError {
  let code: ApiErrorCode;

  if (status === 401) {
    code = "UNAUTHORIZED";
  } else if (status === 403) {
    code = "FORBIDDEN";
  } else if (status === 404) {
    code = "NOT_FOUND";
  } else if (status === 422 || status === 400) {
    code = "VALIDATION_ERROR";
  } else if (status === 429) {
    code = "RATE_LIMITED";
  } else if (status >= 500) {
    code = "SERVER_ERROR";
  } else {
    code = "UNKNOWN_ERROR";
  }

  return {
    code,
    message: message || errorMessages[code],
    status,
    originalError,
  };
}

// Get user-friendly error message
export function getErrorMessage(error: unknown): string {
  const apiError = parseError(error);
  return apiError.message;
}

// Check if error is retryable
export function isRetryableError(error: unknown): boolean {
  const apiError = parseError(error);
  return (
    apiError.code === "NETWORK_ERROR" ||
    apiError.code === "RATE_LIMITED" ||
    apiError.code === "SERVER_ERROR"
  );
}

// Check if user needs to re-authenticate
export function isAuthError(error: unknown): boolean {
  const apiError = parseError(error);
  return apiError.code === "UNAUTHORIZED" || apiError.code === "FORBIDDEN";
}

// Hook for mutation error handling
export function handleMutationError(
  error: unknown,
  options?: {
    onAuthError?: () => void;
    onValidationError?: (details?: Record<string, any>) => void;
    onNetworkError?: () => void;
  }
): string {
  const apiError = parseError(error);

  switch (apiError.code) {
    case "UNAUTHORIZED":
    case "FORBIDDEN":
      options?.onAuthError?.();
      break;
    case "VALIDATION_ERROR":
      options?.onValidationError?.(apiError.details);
      break;
    case "NETWORK_ERROR":
      options?.onNetworkError?.();
      break;
  }

  return apiError.message;
}
