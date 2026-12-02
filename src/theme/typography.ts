// Typography tokens. The designs use Nunito; sizes come from measured
// cap heights in the hi-fi designs.
//
// Keep lineHeight at least ~1.15x fontSize. Nunito's glyphs need 1.36x;
// iOS takes any shortfall off the top of the line, which clips tall
// letters. Titles that show API text (accented capitals) need ~1.3x.

import type { TextStyle } from 'react-native';

export const fonts = {
  regular: 'Nunito_400Regular',
  semiBold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
} as const;

export const typography = {
  // "Shelf Help" on Welcome
  display: { fontFamily: fonts.extraBold, fontSize: 40, lineHeight: 48 },
  // "What's cooking, good looking!"
  headline: { fontFamily: fonts.extraBold, fontSize: 32, lineHeight: 36 },
  // Onboarding questions ("What are your dietary preferences?")
  title: { fontFamily: fonts.extraBold, fontSize: 26, lineHeight: 31 },
  // Recipe, dish and scan result titles; may wrap and show accented API text
  pageTitle: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34 },
  // Title in the green header bar
  headerTitle: { fontFamily: fonts.extraBold, fontSize: 25, lineHeight: 32 },
  // Paragraph text under headlines
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  // "USE SOON"
  sectionLabel: { fontFamily: fonts.extraBold, fontSize: 15, lineHeight: 20, letterSpacing: 1.5 },
  // Rows in grouped lists (Use Soon, Settings)
  rowTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  // Standalone item cards (Pantry)
  cardTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  // "exp: 10-11" under a card title
  subtitle: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 },
  // Status chips and "Remove?"
  chip: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  // Small chips on recipe cards ("Uses your eggs + bacon")
  smallChip: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  // Pantry summary pills ("2 expired items")
  summary: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  // Large buttons
  button: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
  // Segmented control options
  segment: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  // Profile tile labels
  tileLabel: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 },
  // "Advanced" under a tile label
  tileSubtitle: { fontFamily: fonts.semiBold, fontSize: 13, lineHeight: 18 },
  // Bottom bar labels
  navLabel: { fontFamily: fonts.semiBold, fontSize: 14, lineHeight: 19 },
  // "Pro Plan" under the header crown
  smallLabel: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  // "ShelfHelp v1.0", "Free"
  caption: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19 },
} as const satisfies Record<string, TextStyle>;

export type TypographyName = keyof typeof typography;
