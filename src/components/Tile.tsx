/**
 * Square-ish tiles from the designs.
 *
 * lg: Profile grid (Cooking Stats, Milestones, Skill Level, ...)
 * md: Food Rescue expiring-ingredient tiles (with a chip as the footer).
 * sm: Dietary Preferences grid.
 * xs: Allergies grid (shorter, to fit the disclaimer below it).
 *
 * The md, sm and xs measurements come from lower-resolution frames in the design
 * PDF, so they are approximate.
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, type LucideIcon } from 'lucide-react-native';

import { colors, pressOpacity, radius, spacing, typography } from '../theme';

interface TileProps {
  label: string;
  icon: LucideIcon;
  /** Green text under the label, e.g. "Advanced" on Skill Level. */
  subtitle?: string;
  /** Defaults to mint. Onboarding uses tinted boxes per option. */
  iconBackground?: string;
  size?: 'lg' | 'md' | 'sm' | 'xs';
  /** Shows the green border and check badge used on onboarding. */
  selected?: boolean;
  /** Content under the label, e.g. a "1 day" chip. */
  footer?: ReactNode;
  onPress?: () => void;
}

export function Tile({
  label,
  icon: Icon,
  subtitle,
  iconBackground = colors.primarySoft,
  size = 'lg',
  selected,
  footer,
  onPress,
}: TileProps) {
  const small = size !== 'lg';
  const medium = size === 'md';
  const extraSmall = size === 'xs';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={({ pressed }) => [
        styles.tile,
        small ? styles.small : styles.large,
        medium && styles.medium,
        extraSmall && styles.extraSmall,
        selected && styles.selected,
        { opacity: pressOpacity(pressed) },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          small ? styles.iconBoxSmall : styles.iconBoxLarge,
          medium && styles.iconBoxMedium,
          extraSmall && styles.iconBoxExtraSmall,
          { backgroundColor: iconBackground },
        ]}
      >
        <Icon size={small && !medium ? 24 : 26} color={colors.primary} />
      </View>
      <Text
        style={[typography.tileLabel, styles.label, small && styles.labelSmall]}
        numberOfLines={2}
      >
        {label}
      </Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {footer && <View style={styles.footer}>{footer}</View>}
      {selected && (
        <View style={styles.badge}>
          <Check size={12} color={colors.onPrimary} strokeWidth={3} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  large: {
    height: 124,
  },
  small: {
    minHeight: 106,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xxs,
    borderRadius: radius.md,
  },
  medium: {
    minHeight: 146,
    paddingVertical: spacing.lg,
  },
  extraSmall: {
    minHeight: 86,
    paddingVertical: spacing.xs,
  },
  selected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.selectedSurface,
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  iconBoxLarge: {
    width: 52,
    height: 52,
    marginBottom: spacing.xs,
  },
  iconBoxSmall: {
    width: 50,
    height: 50,
    borderRadius: 14,
    marginBottom: 6,
  },
  iconBoxMedium: {
    width: 56,
    height: 56,
    borderRadius: 16,
    marginBottom: spacing.xs,
  },
  iconBoxExtraSmall: {
    width: 42,
    height: 42,
    borderRadius: 12,
    marginBottom: 4,
  },
  label: {
    color: colors.text,
    textAlign: 'center',
  },
  labelSmall: {
    fontSize: 14,
    lineHeight: 18,
  },
  footer: {
    marginTop: 6,
  },
  subtitle: {
    ...typography.tileSubtitle,
    color: colors.primary,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
