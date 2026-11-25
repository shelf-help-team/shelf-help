/**
 * Pill-shaped status chip.
 *
 * md: "Fresh", "Expiring soon!", "exp: 2 days (10-11)",
 *     "Uses your eggs + bacon", the "Master Chef" title badge.
 * lg: Pantry summary pills ("2 expired items", "1 expiring soon").
 */

import { StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { colors, radius, typography } from '../theme';

export type ChipTone = 'fresh' | 'warning' | 'danger';

const TONES = {
  fresh: { backgroundColor: colors.primarySoft, color: colors.primary },
  warning: { backgroundColor: colors.secondary, color: colors.onSecondary },
  danger: { backgroundColor: colors.danger, color: colors.onDanger },
} as const;

interface StatusChipProps {
  label: string;
  tone: ChipTone;
  size?: 'md' | 'lg';
  icon?: LucideIcon;
}

export function StatusChip({ label, tone, size = 'md', icon: Icon }: StatusChipProps) {
  const { backgroundColor, color } = TONES[tone];
  const large = size === 'lg';

  return (
    <View style={[styles.chip, large && styles.large, { backgroundColor }]}>
      {Icon && <Icon size={large ? 22 : 16} color={color} strokeWidth={large ? 2.25 : 2} />}
      <Text style={[large ? typography.summary : typography.chip, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
  },
  large: {
    height: 48,
    paddingHorizontal: 16,
    gap: 10,
  },
});
