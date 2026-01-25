export * from "./colors";
export * from "./spacing";
export * from "./typography";

// Convenience re-export of all theme values
import { colors, lightSemanticColors, darkSemanticColors } from "./colors";
import { spacing, borderRadius, shadows } from "./spacing";
import { fontFamily, fontSize, fontWeight, lineHeight } from "./typography";

export const theme = {
  colors,
  lightSemanticColors,
  darkSemanticColors,
  spacing,
  borderRadius,
  shadows,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
} as const;
