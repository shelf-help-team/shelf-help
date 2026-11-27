/**
 * Pill-shaped status chip.
 *
 * sm: "Uses your eggs + bacon" on Cookbook recipe cards.
 * md: "Fresh", "Expiring soon!", "exp: 2 days (10-11)", the "Master Chef" title badge.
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

const SIZES = {
  sm: { text: typography.smallChip, icon: 14 },
  md: { text: typography.chip, icon: 16 },
  lg: { text: typography.summary, icon: 18 },
} as const;

interface StatusChipProps {
  label: string;
  tone: ChipTone;
  size?: 'sm' | 'md' | 'lg';
  icon?: LucideIcon;
}

export function StatusChip({ label, tone, size = 'md', icon: Icon }: StatusChipProps) {
  const { backgroundColor, color } = TONES[tone];
  const { text, icon } = SIZES[size];

  return (
    <View style={[styles.chip, styles[size], { backgroundColor }]}>
      {Icon && <Icon size={icon} color={color} strokeWidth={size === 'lg' ? 2.25 : 2} />}
      <Text style={[text, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  sm: {
    height: 24,
    paddingHorizontal: 10,
    gap: 4,
  },
  md: {
    height: 30,
    paddingHorizontal: 12,
    gap: 6,
  },
  lg: {
    height: 48,
    paddingHorizontal: 16,
    gap: 10,
  },
});
