import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Beef,
  Fish,
  Leaf,
  Milk,
  Package,
  Snowflake,
  Wheat,
  type LucideIcon,
} from 'lucide-react-native';

import { Button, Header, RecipeCard, StatusChip, Tile, getRecipeArt } from '../components';
import { getRecipeRecommendations, getUsesLabel } from '../services/recipes';
import { foodRescueStore, useFoodRescue } from '../state/foodRescue';
import { usePantry } from '../state/pantry';
import { usePreferences } from '../state/preferences';
import { getRecipes } from '../state/sampleRecipes';
import { colors, fonts, radius, spacing, typography } from '../theme';
import type { IngredientCategory } from '../types/pantry';

// Stand-in ingredient pictures by pantry category until illustrations exist.
const CATEGORY_ART: Partial<Record<IngredientCategory, { icon: LucideIcon; tint: string }>> = {
  produce: { icon: Leaf, tint: colors.primarySoft },
  dairy: { icon: Milk, tint: colors.tintBlue },
  meat: { icon: Beef, tint: colors.tintPink },
  seafood: { icon: Fish, tint: colors.tintBlue },
  grains: { icon: Wheat, tint: colors.tintOrange },
  frozen: { icon: Snowflake, tint: colors.tintBlue },
};
const DEFAULT_ART = { icon: Package, tint: colors.tintTan };

// The design shows three expiring ingredients; "See all" opens Pantry.
const MAX_INGREDIENTS = 3;

function daysLabel(days: number): string {
  if (days === 0) return 'Today';
  return `${days} day${days === 1 ? '' : 's'}`;
}

// TODO: starting and completing a challenge, and recipe detail, wait on design.
export default function FoodRescue() {
  const pantry = usePantry();
  const { allergies } = usePreferences();
  useFoodRescue(); // Re-render when challenge history changes eligibility.

  const { eligibleIngredients } = foodRescueStore.getEligibility(allergies);
  const eligibleIds = eligibleIngredients.map((ingredient) => ingredient.pantryItemId);
  const recipes = getRecipeRecommendations(getRecipes(), pantry, allergies).filter(
    ({ usesItems }) => usesItems.some((item) => eligibleIds.includes(item.id)),
  );

  return (
    <View style={styles.screen}>
      <Header title="Food Rescue Challenge" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <View style={styles.introIcon}>
            <Leaf size={22} color={colors.primary} />
          </View>
          <View style={styles.introText}>
            <Text style={styles.introTitle}>Help reduce food waste!</Text>
            <Text style={styles.introBody}>
              Use ingredients that are expiring soon to earn rewards and build your skills.
            </Text>
          </View>
        </View>

        {eligibleIngredients.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>YOUR EXPIRING INGREDIENTS</Text>
              <Button label="See all" variant="link" onPress={() => router.push('/pantry')} />
            </View>
            <View style={styles.tiles}>
              {eligibleIngredients.slice(0, MAX_INGREDIENTS).map((ingredient) => {
                const category = pantry.find(
                  (item) => item.id === ingredient.pantryItemId,
                )?.category;
                const art = (category && CATEGORY_ART[category]) ?? DEFAULT_ART;

                return (
                  <Tile
                    key={ingredient.pantryItemId}
                    size="md"
                    label={ingredient.name}
                    icon={art.icon}
                    iconBackground={art.tint}
                    footer={
                      <StatusChip
                        label={daysLabel(ingredient.daysUntilExpiration)}
                        tone="warning"
                        size="sm"
                      />
                    }
                  />
                );
              })}
              {/* Keep tiles at a third of the width when there are fewer than three */}
              {Array.from(
                { length: Math.max(0, MAX_INGREDIENTS - eligibleIngredients.length) },
                (_, index) => (
                  <View key={index} style={styles.spacer} />
                ),
              )}
            </View>

            {recipes.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, styles.recipesLabel]}>RECOMMENDED RECIPES</Text>
                <View style={styles.recipes}>
                  {recipes.map((recommendation) => {
                    const { recipe } = recommendation;
                    const art = getRecipeArt(recipe.id);

                    return (
                      <RecipeCard
                        key={recipe.id}
                        compact
                        title={recipe.title}
                        difficulty={recipe.difficulty}
                        timeMinutes={recipe.timeMinutes}
                        image={recipe.image}
                        icon={art.icon}
                        tint={art.tint}
                        tag={getUsesLabel(recommendation)}
                      />
                    );
                  })}
                </View>
              </>
            )}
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
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.md,
    backgroundColor: colors.tintOrange,
  },
  introIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  introText: {
    flex: 1,
    gap: 2,
  },
  introTitle: {
    ...typography.tileLabel,
    fontFamily: fonts.extraBold,
    color: colors.text,
  },
  introBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    ...typography.sectionLabel,
    color: colors.textMuted,
    paddingLeft: spacing.xxs,
  },
  recipesLabel: {
    marginTop: 24,
    marginBottom: spacing.sm,
  },
  tiles: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  spacer: {
    flex: 1,
  },
  recipes: {
    gap: spacing.md,
  },
});
