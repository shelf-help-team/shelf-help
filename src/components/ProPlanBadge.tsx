/**
 * Orange crown with "Pro Plan" on the right of the Cookbook header.
 */

import { Pressable, StyleSheet, Text } from 'react-native';
import { Crown } from 'lucide-react-native';

import { colors, pressOpacity, typography } from '../theme';

export function ProPlanBadge({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel="Pro Plan"
      style={({ pressed }) => [styles.badge, { opacity: pressOpacity(pressed) }]}
    >
      <Crown size={26} color={colors.secondary} />
      <Text style={styles.label}>Pro Plan</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
  },
  label: {
    ...typography.smallLabel,
    color: colors.onPrimary,
  },
});
