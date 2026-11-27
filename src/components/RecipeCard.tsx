/**
 * Recipe card from the Cookbook design: picture on a tinted square,
 * title, difficulty, and an optional "Uses your …" chip.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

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
  onPress?: () => void;
}

export function RecipeCard({ title, difficulty, icon: Icon, tint, tag, onPress }: RecipeCardProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.card, { opacity: pressOpacity(pressed) }]}
    >
      <View style={[styles.picture, { backgroundColor: tint }]}>
        <View style={styles.plate}>
          <Icon size={30} color={colors.primary} />
        </View>
      </View>

      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.difficulty}>
          Difficulty: <Text style={styles.difficultyValue}>{difficulty}</Text>
        </Text>
        {tag && (
          <View style={styles.tag}>
            <StatusChip label={tag} tone="warning" size="sm" />
          </View>
        )}
      </View>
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
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    ...typography.rowTitle,
    color: colors.text,
  },
  difficulty: {
    ...typography.subtitle,
    color: colors.textMuted,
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
