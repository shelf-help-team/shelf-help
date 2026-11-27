import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Beef,
  ChevronRight,
  CookingPot,
  EggFried,
  Funnel,
  Sandwich,
  Soup,
  type LucideIcon,
} from 'lucide-react-native';

import { Header, ProPlanBadge, RecipeCard } from '../components';
import { ALLERGEN_FREE_LABELS, getRecipeRecommendations, getUsesLabel } from '../services/recipes';
import { usePantry } from '../state/pantry';
import { usePreferences } from '../state/preferences';
import { getRecipes } from '../state/sampleRecipes';
import { colors, fonts, pressOpacity, radius, spacing, typography } from '../theme';

// Stand-in pictures until recipe images exist. Tints follow the design.
const ART: Record<string, { icon: LucideIcon; tint: string }> = {
  'bacon-egg-scramble': { icon: EggFried, tint: colors.tintTan },
  'french-toast': { icon: Sandwich, tint: colors.primarySoft },
  'creamy-tomato-pasta': { icon: Soup, tint: colors.tintPink },
  'beef-wellington': { icon: Beef, tint: colors.tintOrange },
};
const DEFAULT_ART = { icon: CookingPot, tint: colors.primarySoft };

export default function Cookbook() {
  const pantry = usePantry();
  const { allergies } = usePreferences();
  const recommendations = getRecipeRecommendations(getRecipes(), pantry, allergies);
  // Equipment isn't stored yet, so only allergy exclusions are listed.
  const filters = allergies.map((allergen) => ALLERGEN_FREE_LABELS[allergen]);

  return (
    <View style={styles.screen}>
      {/* TODO: Pro Plan, the filter bar and recipe cards have no designed screens yet. */}
      <Header title="Cookbook" right={<ProPlanBadge />} />

      <ScrollView contentContainerStyle={styles.content}>
        {filters.length > 0 && (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.filterBar, { opacity: pressOpacity(pressed) }]}
          >
            <Funnel size={20} color={colors.primary} />
            <Text style={styles.filterText} numberOfLines={1}>
              Filtered for: <Text style={styles.filterValues}>{filters.join(', ')}</Text>
            </Text>
            <ChevronRight size={20} color={colors.primary} />
          </Pressable>
        )}

        {recommendations.map((recommendation) => {
          const { recipe } = recommendation;
          const art = ART[recipe.id] ?? DEFAULT_ART;

          return (
            <RecipeCard
              key={recipe.id}
              title={recipe.title}
              difficulty={recipe.difficulty}
              icon={art.icon}
              tint={art.tint}
              tag={getUsesLabel(recommendation)}
            />
          );
        })}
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
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 48,
    paddingHorizontal: spacing.lg,
    marginBottom: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  filterText: {
    ...typography.body,
    flex: 1,
    color: colors.textMuted,
  },
  filterValues: {
    fontFamily: fonts.bold,
    color: colors.text,
  },
});
