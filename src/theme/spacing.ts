// Spacing tokens (pt), measured from the hi-fi designs.

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 10,
  md: 12,
  lg: 14,
  xl: 16,
  xxl: 18,
  // Left/right margin used on every screen
  gutter: 20,
} as const;

export type SpacingName = keyof typeof spacing;
