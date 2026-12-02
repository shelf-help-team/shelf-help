/**
 * List rows from the designs.
 *
 * Inside a ListGroup (one bordered card with dividers):
 * - Use Soon rows: letter avatar, name, chip
 * - Settings rows: icon box, label, optional value, chevron
 *
 * As a standalone card (variant="card"):
 * - Pantry rows: name, subtitle, chip or "Remove?" button.
 *   tone="danger" gives the red outline used for expired and allergy items.
 *   selected adds a checkbox for picking several rows (Pantry's Remove item).
 */

import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronRight, type LucideIcon } from 'lucide-react-native';

import { colors, pressOpacity, radius, spacing, typography } from '../theme';

type Leading = { letter: string } | { icon: LucideIcon };

interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Icon before the subtitle, e.g. the warning triangle on "Allergy detected!" */
  subtitleIcon?: LucideIcon;
  leading?: Leading;
  /** Chip or button on the right. */
  trailing?: ReactNode;
  /** Text before the chevron, e.g. "Free" on Manage Subscription. */
  value?: string;
  chevron?: boolean;
  variant?: 'grouped' | 'card';
  tone?: 'default' | 'danger';
  /** Shows a checkbox, checked when true. Leave undefined for no checkbox. */
  selected?: boolean;
  onPress?: () => void;
}

export function ListRow({
  title,
  subtitle,
  subtitleIcon: SubtitleIcon,
  leading,
  trailing,
  value,
  chevron,
  variant = 'grouped',
  tone = 'default',
  selected,
  onPress,
}: ListRowProps) {
  const isCard = variant === 'card';
  const isDanger = tone === 'danger';
  const subtitleColor = isDanger ? colors.danger : colors.textMuted;
  const isCheckable = selected !== undefined;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={isCheckable ? 'checkbox' : onPress ? 'button' : undefined}
      accessibilityState={isCheckable ? { checked: selected } : undefined}
      style={({ pressed }) => [
        styles.row,
        leading && 'icon' in leading ? styles.iconRow : styles.letterRow,
        isCard && styles.card,
        isCard && isDanger && styles.dangerCard,
        { opacity: pressOpacity(pressed) },
      ]}
    >
      {isCheckable && (
        <View style={[styles.checkbox, selected && styles.checkboxChecked]}>
          {selected && <Check size={16} color={colors.onPrimary} strokeWidth={3} />}
        </View>
      )}
      {leading && 'letter' in leading && (
        <View style={styles.avatar}>
          <Text style={styles.avatarLetter}>{leading.letter}</Text>
        </View>
      )}
      {leading && 'icon' in leading && (
        <View style={styles.iconBox}>
          <leading.icon size={20} color={colors.primary} />
        </View>
      )}

      <View style={styles.text}>
        <Text
          style={[isCard ? typography.cardTitle : typography.rowTitle, styles.title]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle && (
          <View style={styles.subtitleRow}>
            {SubtitleIcon && <SubtitleIcon size={18} color={subtitleColor} />}
            <Text
              style={[
                typography.subtitle,
                isDanger && styles.dangerSubtitle,
                { color: subtitleColor },
              ]}
            >
              {subtitle}
            </Text>
          </View>
        )}
      </View>

      {trailing && <View style={styles.trailing}>{trailing}</View>}
      {value && <Text style={styles.value}>{value}</Text>}
      {chevron && <ChevronRight size={22} color={colors.primary} />}
    </Pressable>
  );
}

/**
 * Bordered card that stacks grouped ListRows with dividers between them.
 */
export function ListGroup({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children);

  return (
    <View style={styles.group}>
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 && <View style={styles.divider} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingRight: spacing.xl,
  },
  // Use Soon rows (letter avatar) are 64pt tall
  letterRow: {
    minHeight: 64,
    paddingLeft: spacing.xl,
  },
  // Settings rows (icon box) are 56pt tall
  iconRow: {
    minHeight: 56,
    paddingLeft: spacing.lg,
    gap: spacing.lg,
  },
  card: {
    minHeight: 68,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dangerCard: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    ...typography.rowTitle,
    fontSize: 15,
    color: colors.primary,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  // Centers chips and the "Remove?" button on the name and date, even if
  // they set their own alignSelf (the remove Button uses flex-start).
  trailing: {
    alignSelf: 'center',
  },
  dangerSubtitle: {
    fontFamily: typography.chip.fontFamily,
  },
  value: {
    ...typography.caption,
    fontFamily: typography.chip.fontFamily,
    fontSize: 15,
    color: colors.primary,
  },
  group: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
