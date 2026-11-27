/**
 * Cream header on the onboarding steps: green back arrow,
 * progress dashes and a "Skip" link. When editing from Profile,
 * only the back arrow shows.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, pressOpacity, spacing, typography } from '../theme';
import { BackButton } from './BackButton';
import { ProgressIndicator } from './ProgressIndicator';

const BAR_HEIGHT = 48;

interface OnboardingHeaderProps {
  /** 1-based step: Dietary Preferences is 1, Allergies is 2 (of 3 dashes). */
  step: number;
  onSkip: () => void;
  editing?: boolean;
}

export function OnboardingHeader({ step, onSkip, editing }: OnboardingHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { marginTop: insets.top }]}>
      <StatusBar style="dark" />
      {!editing && <ProgressIndicator variant="dashes" total={3} current={step} />}
      <View style={styles.back}>
        <BackButton color={colors.primary} />
      </View>
      {!editing && (
        <Pressable
          onPress={onSkip}
          accessibilityRole="button"
          hitSlop={12}
          style={({ pressed }) => [styles.skip, { opacity: pressOpacity(pressed) }]}
        >
          <Text style={styles.skipLabel}>Skip</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    position: 'absolute',
    left: spacing.md,
  },
  skip: {
    position: 'absolute',
    right: spacing.gutter,
  },
  skipLabel: {
    ...typography.segment,
    color: colors.primary,
  },
});
