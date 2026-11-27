// Shelf Help design tokens (sampled from the hi-fi designs in docs/uiux.pdf)

export const colors = {
  // Brand
  primary: '#1D6B50', // Deep Green: nav bars, headers, main buttons
  secondary: '#F28C28', // Warm Orange: accents, highlights
  background: '#F7F1E3', // Cream: screen backgrounds

  // Status
  danger: '#C62828', // Red: expired items, allergy warnings, destructive actions
  dangerSoft: '#FFF6F4', // Background of expired / allergy cards
  warning: '#F28C28', // Expiring soon (reuses the orange)
  success: '#1D6B50', // Fresh (reuses the green)

  // Neutrals
  text: '#12332A', // Main text
  textMuted: '#4A6159', // Secondary text, captions, section labels
  surface: '#FFFBF2', // Cards, list rows, tiles
  border: '#E6DCC6', // Dividers, card outlines
  primarySoft: '#DDEBE3', // Mint: icon boxes, letter avatars, "Fresh" chip
  selectedSurface: '#EEF5F0', // Selected selection tile

  // Icon box tints behind the onboarding illustrations
  tintOrange: '#FCE3C8',
  tintBlue: '#E2EDF4',
  tintTan: '#E9DFC8',
  tintPink: '#F7DADA',
  plate: '#FFFFFF', // White plate behind recipe pictures
  lockedTint: '#EDE6D3', // Icon box on locked milestones

  // Camera
  viewfinder: '#12332A', // Frame behind the camera preview
  viewfinderOverlay: 'rgba(18, 51, 42, 0.85)', // Hint pill over the preview

  // Content on colored backgrounds
  onPrimary: '#F7F1E3', // Text/icons on green (cream, not pure white)
  onSecondary: '#12332A', // Text/icons on orange (dark, not white)
  onDanger: '#FFFFFF', // Text/icons on solid red
} as const;

export type ColorName = keyof typeof colors;
