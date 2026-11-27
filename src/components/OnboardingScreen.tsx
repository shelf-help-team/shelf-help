/**
 * Layout shared by the onboarding question screens: header with
 * progress and Skip, centered question and hint, scrolling content,
 * and a Continue button pinned to the bottom.
 *
 * editing: opened from Profile > Preferences / Allergies. Hides the
 * progress and Skip, and the button reads "Save".
 */

import { Children, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing, typography } from '../theme';
import { Button } from './Button';
import { OnboardingHeader } from './OnboardingHeader';

interface OnboardingScreenProps {
  step: number;
  title: string;
  subtitle: string;
  onSkip: () => void;
  onContinue: () => void;
  editing?: boolean;
  children: ReactNode;
}

export function OnboardingScreen({
  step,
  title,
  subtitle,
  onSkip,
  onContinue,
  editing,
  children,
}: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <OnboardingHeader step={step} onSkip={onSkip} editing={editing} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.body}>{children}</View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Button label={editing ? 'Save' : 'Continue'} onPress={onContinue} />
      </View>
    </View>
  );
}

/**
 * Lays tiles out in rows of three with equal widths.
 */
export function TileGrid({ children }: { children: ReactNode }) {
  const tiles = Children.toArray(children);
  const rows: ReactNode[][] = [];

  for (let index = 0; index < tiles.length; index += 3) {
    rows.push(tiles.slice(index, index + 3));
  }

  return (
    <View style={styles.grid}>
      {rows.map((row, index) => (
        <View key={index} style={styles.gridRow}>
          {row}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    color: colors.primary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  body: {
    marginTop: 24,
    gap: spacing.md,
  },
  grid: {
    gap: spacing.md,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
  },
});
