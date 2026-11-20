// Shelf Help design tokens (from the UI/UX deliverable)

export const colors = {
  // Brand
  primary: '#1D6B50',      // Deep Green: nav bars, headers, main buttons
  secondary: '#F28C28',    // Warm Orange: accents, highlights
  background: '#F7F1E3',   // Cream: screen backgrounds

  // Status
  danger: '#C0392B',       // Red: expired items, destructive actions (delete)
  warning: '#F28C28',      // Expiring soon (reuses the orange)
  success: '#1D6B50',      // Fresh (reuses the green)

  // Neutrals
  text: '#1F2A24',         // Main text
  textMuted: '#6B7069',    // Secondary text, captions
  surface: '#FFFFFF',      // Cards, list rows
  border: '#E3DCCB',       // Dividers, card outlines
  onPrimary: '#FFFFFF',    // Text/icons on green or orange
} as const;

export type ColorName = keyof typeof colors;
