import { Fragment } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CakeSlice,
  ChefHat,
  ChevronRight,
  CookingPot,
  Flame,
  Play,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';

import { Button, Header, ProgressBar, ProgressRing } from '../../components';
import {
  TECHNIQUES,
  getCategoryProgress,
  getNextTechnique,
  getSkillLabel,
  type SkillCategoryId,
} from '../../services/skills';
import { useGamification, useSkillProgress } from '../../state/gamification';
import { colors, fonts, radius, spacing, typography } from '../../theme';

const CATEGORY_ICONS: Record<SkillCategoryId, LucideIcon> = {
  'kitchen-basics': Utensils,
  'cooking-techniques': Flame,
  'sauces-flavor': CookingPot,
  'baking-essentials': CakeSlice,
};

export default function CookingSkills() {
  const { practicedTechniques } = useGamification();
  const { currentLevel, progressPercentage } = useSkillProgress();
  const categories = getCategoryProgress(practicedTechniques);
  const next = getNextTechnique(practicedTechniques);

  return (
    <View style={styles.screen}>
      <Header title="Cooking Skills" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, styles.levelCard]}>
          <ProgressRing progress={progressPercentage / 100}>
            <View style={styles.ringIcon}>
              <ChefHat size={24} color={colors.primary} />
            </View>
          </ProgressRing>
          <View>
            <Text style={styles.eyebrow}>YOUR LEVEL</Text>
            <Text style={styles.level}>{getSkillLabel(currentLevel.level)}</Text>
            <Text style={styles.caption}>
              {practicedTechniques.length} of {TECHNIQUES.length} skills practiced
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>SKILL CATEGORIES</Text>
        <View style={styles.card}>
          {categories.map((category, index) => {
            const Icon = CATEGORY_ICONS[category.id];

            return (
              <Fragment key={category.id}>
                {index > 0 && <View style={styles.divider} />}
                {/* TODO: category lessons aren't built yet. */}
                <View style={styles.categoryRow}>
                  <View style={styles.iconBox}>
                    <Icon size={20} color={colors.primary} />
                  </View>
                  <View style={styles.categoryText}>
                    <Text style={styles.categoryName}>{category.name}</Text>
                    <View style={styles.progressRow}>
                      <View style={styles.bar}>
                        <ProgressBar progress={category.completed / category.total} />
                      </View>
                      <Text style={styles.progressLabel}>
                        {category.completed}/{category.total} completed
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={22} color={colors.primary} />
                </View>
              </Fragment>
            );
          })}
        </View>

        {next && (
          <>
            <Text style={styles.sectionLabel}>RECOMMENDED NEXT SKILL</Text>
            <View style={[styles.card, styles.nextCard]}>
              <View style={styles.nextRow}>
                <View style={styles.nextPicture}>
                  <Flame size={30} color={colors.primary} />
                </View>
                <View style={styles.categoryText}>
                  <Text style={styles.nextName}>{next.name}</Text>
                  <Text style={styles.nextDescription}>{next.description}</Text>
                </View>
              </View>
              {/* TODO: lessons aren't built yet. */}
              <Button label="Start Lesson" icon={Play} onPress={() => {}} />
            </View>
          </>
        )}
      </ScrollView>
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
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing.gutter,
  },
  ringIcon: {
    width: 50,
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontFamily: fonts.extraBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.2,
    color: colors.textMuted,
  },
  level: {
    ...typography.title,
    color: colors.primary,
  },
  caption: {
    ...typography.caption,
    color: colors.textMuted,
  },
  sectionLabel: {
    ...typography.sectionLabel,
    color: colors.textMuted,
    marginTop: 24,
    marginBottom: spacing.sm,
    paddingLeft: spacing.xxs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryText: {
    flex: 1,
    gap: 4,
  },
  categoryName: {
    ...typography.tileLabel,
    color: colors.text,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bar: {
    width: 80,
  },
  progressLabel: {
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    color: colors.textMuted,
  },
  nextCard: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  nextPicture: {
    width: 74,
    height: 74,
    borderRadius: 16,
    backgroundColor: colors.tintOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextName: {
    ...typography.tileLabel,
    fontFamily: fonts.extraBold,
    color: colors.text,
  },
  nextDescription: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
});
