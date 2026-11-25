/**
 * Onboarding progress from the designs.
 *
 * dots:   Welcome (orange pill for the current step, small dots for the rest)
 * dashes: onboarding headers (orange dashes for completed and current steps)
 */

import { StyleSheet, View } from 'react-native';

import { colors, radius } from '../theme';

interface ProgressIndicatorProps {
  variant: 'dots' | 'dashes';
  total: number;
  /** 1-based step the user is on. */
  current: number;
}

export function ProgressIndicator({ variant, total, current }: ProgressIndicatorProps) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`Step ${current} of ${total}`}
      accessibilityRole="progressbar"
    >
      {Array.from({ length: total }, (_, index) => {
        const step = index + 1;
        const active = variant === 'dots' ? step === current : step <= current;

        return (
          <View
            key={step}
            style={[
              variant === 'dots' ? styles.dot : styles.dash,
              variant === 'dots' && active && styles.activeDot,
              active && styles.active,
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  activeDot: {
    width: 24,
  },
  dash: {
    width: 28,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
  },
  active: {
    backgroundColor: colors.secondary,
  },
});
