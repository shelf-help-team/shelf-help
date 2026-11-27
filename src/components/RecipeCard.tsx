/**
 * Recipe card from the Cookbook design: picture on a tinted square,
 * title, difficulty, and an optional "Uses your …" chip.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';

import { colors, fonts, pressOpacity, radius, spacing, typography } from '../theme';
import { StatusChip } from './StatusChip';

interface RecipeCardProps {
  title: string;
  difficulty: string;
  /** Stand-in for the recipe picture until images exist. */
  icon: LucideIcon;
  tint: string;
  /** "Uses your eggs + bacon" */
  tag?: string | null;
  /** Shown after the difficulty in the compact layout ("� 20 min"). */
  timeMinutes?: number;
  compact?: boolean;
  onPress?: () => void;
}

export function RecipeCard({
  title,
  difficulty,
  icon: Icon,
  tint,
  tag,
  timeMinutes,
  compact,
  onPress,
}: RecipeCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        { opacity: pressOpacity(pressed) },
      ]}
    >
      <View style={[styles.picture, compact && styles.compactPicture, { backgroundColor: tint }]}>
        <View style={[styles.plate, compact && styles.compactPlate]}>
          <Icon size={compact ? 24 : 30} color={colors.primary} />
        </View>
      </View>

      <View style={styles.text}>
        <Text style={[styles.title, compact && styles.compactTitle]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[styles.difficulty, compact && styles.compactDifficulty]}>
          Difficulty: <Text style={styles.difficultyValue}>{difficulty}</Text>
          {compact && timeMinutes !== undefined && ` � ${timeMinutes} min`}
        </Text>
        {tag && (
          <View style={styles.tag}>
            <StatusChip label={tag} tone="warning" size="sm" />
          </View>
        )}
      </View>
      {compact && <ChevronRight size={20} color={colors.primary} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  compactCard: {
    gap: spacing.md,
    paddingRight: spacing.lg,
  },
  picture: {
    width: 84,
    height: 84,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The white plate behind the food in the design's pictures
  plate: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.plate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactPicture: {
    width: 70,
    height: 70,
    borderRadius: 14,
  },
  compactPlate: {
    width: 52,
    height: 52,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    ...typography.rowTitle,
    color: colors.text,
  },
  compactTitle: {
    fontSize: 16,
    lineHeight: 21,
  },
  difficulty: {
    ...typography.subtitle,
    color: colors.textMuted,
  },
  compactDifficulty: {
    fontSize: 13,
    lineHeight: 18,
  },
  difficultyValue: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
  tag: {
    alignItems: 'flex-start',
    marginTop: 5,
  },
});
