import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Apple,
  Check,
  Compass,
  Lock,
  Trophy,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react-native';

import { Header, ProgressBar, SegmentedControl } from '../../components';
import { ACHIEVEMENTS } from '../../services/gamification';
import { useGamification } from '../../state/gamification';
import { colors, fonts, radius, spacing, typography } from '../../theme';
import type {
  AchievementCategory,
  AchievementDefinition,
  AchievementProgress,
  AchievementStatus,
} from '../../types/gamification';

type Filter = 'all' | AchievementStatus;

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'earned', label: 'Earned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'locked', label: 'Locked' },
] as const;

// Stand-in icons by category until milestone illustrations exist.
const CATEGORY_ART: Record<AchievementCategory, { icon: LucideIcon; tint: string }> = {
  cooking: { icon: Trophy, tint: colors.tintOrange },
  'food-rescue': { icon: Apple, tint: colors.primarySoft },
  skill: { icon: UtensilsCrossed, tint: colors.tintTan },
  exploration: { icon: Compass, tint: colors.tintBlue },
};

export default function Milestones() {
  const { achievements } = useGamification();
  const [filter, setFilter] = useState<Filter>('all');

  const milestones = ACHIEVEMENTS.map((definition) => ({
    definition,
    progress: achievements.find((item) => item.achievementId === definition.id),
  })).filter(({ progress }) => filter === 'all' || (progress?.status ?? 'locked') === filter);

  return (
    <View style={styles.screen}>
      <Header title="Milestones" />

      <ScrollView contentContainerStyle={styles.content}>
        <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} />

        <View style={styles.list}>
          {milestones.map(({ definition, progress }) => (
            <MilestoneCard key={definition.id} definition={definition} progress={progress} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function MilestoneCard({
  definition,
  progress,
}: {
  definition: AchievementDefinition;
  progress?: AchievementProgress;
}) {
  const status = progress?.status ?? 'locked';
  const count = Math.min(progress?.progress ?? 0, definition.target);
  const locked = status === 'locked';
  const { icon: Icon, tint } = CATEGORY_ART[definition.category];

  return (
    <View style={styles.card}>
      <View style={[styles.iconBox, { backgroundColor: locked ? colors.lockedTint : tint }]}>
        <Icon size={26} color={locked ? colors.textMuted : colors.primary} />
      </View>

      <View style={styles.text}>
        <Text style={styles.title}>{definition.name}</Text>
        <Text style={styles.description}>{definition.description}</Text>
        {!locked && (
          <View style={styles.progressRow}>
            <View style={styles.bar}>
              <ProgressBar progress={count / definition.target} />
            </View>
            <Text style={[styles.progressLabel, status === 'earned' && styles.earnedLabel]}>
              {status === 'earned' ? 'Earned' : `${count}/${definition.target}`}
            </Text>
          </View>
        )}
      </View>

      {status === 'earned' && (
        <View style={styles.earnedBadge} accessibilityLabel="Earned">
          <Check size={16} color={colors.onPrimary} strokeWidth={3} />
        </View>
      )}
      {locked && <Lock size={20} color={colors.textMuted} accessibilityLabel="Locked" />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.gutter,
  },
  list: {
    gap: spacing.lg,
    marginTop: spacing.xl,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.tileLabel,
    color: colors.text,
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  bar: {
    flex: 1,
  },
  progressLabel: {
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
  },
  earnedLabel: {
    color: colors.primary,
  },
  earnedBadge: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
