// Premium wellness app color palette inspired by Calm/Headspace
// Soft, calming colors with good contrast

export const colors = {
  // Primary brand green (Islamic theme)
  primary: {
    50: "#f0fdf4",
    100: "#dcfce7",
    200: "#bbf7d0",
    300: "#86efac",
    400: "#4ade80",
    500: "#22c55e",
    600: "#16a34a",
    700: "#15803d",
    800: "#166534", // Main brand color
    900: "#14532d",
  },

  // Gold accent (Islamic calligraphy theme)
  gold: {
    50: "#fefce8",
    100: "#fef9c3",
    200: "#fef08a",
    300: "#fde047",
    400: "#facc15",
    500: "#eab308",
    600: "#ca8a04",
    700: "#a16207",
    800: "#854d0e",
    900: "#713f12",
  },

  // Neutral grays
  gray: {
    50: "#f9fafb",
    100: "#f3f4f6",
    200: "#e5e7eb",
    300: "#d1d5db",
    400: "#9ca3af",
    500: "#6b7280",
    600: "#4b5563",
    700: "#374151",
    800: "#1f2937",
    900: "#111827",
  },

  // Semantic colors
  success: "#16a34a",
  warning: "#d97706",
  error: "#dc2626",
  info: "#2563eb",
} as const;

// Light mode semantic colors
export const lightSemanticColors = {
  background: "#fafafa",
  surface: "#ffffff",
  surfaceElevated: "#ffffff",
  textPrimary: "#1f2937",
  textSecondary: "#6b7280",
  textTertiary: "#9ca3af",
  border: "#e5e7eb",
  borderFocused: "#166534",
  divider: "#f3f4f6",
} as const;

// Dark mode semantic colors
export const darkSemanticColors = {
  background: "#111827",
  surface: "#1f2937",
  surfaceElevated: "#374151",
  textPrimary: "#f9fafb",
  textSecondary: "#9ca3af",
  textTertiary: "#6b7280",
  border: "#374151",
  borderFocused: "#22c55e",
  divider: "#1f2937",
} as const;

export type SemanticColors = typeof lightSemanticColors;
