// Corner radius tokens (pt), measured from the hi-fi designs.

export const radius = {
  sm: 10, // Settings row icon boxes
  md: 18, // Buttons, tile icon boxes
  lg: 20, // Standalone item cards (Pantry rows)
  xl: 22, // Grouped lists, tiles
  nav: 28, // Top corners of the bottom bars
  pill: 999, // Chips, segmented control, round buttons
} as const;

export type RadiusName = keyof typeof radius;
