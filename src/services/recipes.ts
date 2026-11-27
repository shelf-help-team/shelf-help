/**
 * Shelf Help - Recipe Service
 *
 * Ranks recipes against the user's pantry and allergies.
 *
 * Allergen filtering uses each recipe's recorded allergens and
 * cannot guarantee that a recipe is allergen-free.
 */

import type { Allergen, PantryItem } from '../types/pantry';
import type { Recipe, RecipeRecommendation } from '../types/recipe';
import { getDaysUntilExpiration, getExpirationStatus } from './expiration';

// Filter-bar labels for each allergy exclusion ("Peanut-free").
export const ALLERGEN_FREE_LABELS: Record<Allergen, string> = {
  peanuts: 'Peanut-free',
  'tree-nuts': 'Tree nut-free',
  milk: 'Milk-free',
  eggs: 'Egg-free',
  fish: 'Fish-free',
  shellfish: 'Shellfish-free',
  wheat: 'Wheat-free',
  soy: 'Soy-free',
  sesame: 'Sesame-free',
};

/**
 * Returns recipes the user can eat, ranked so recipes using
 * expiring pantry items come first, then recipes using more pantry
 * items, then recipes with fewer missing ingredients. Ties keep
 * their original order.
 *
 * Recipes containing any of the user's allergens are excluded.
 */
export function getRecipeRecommendations(
  recipes: Recipe[],
  pantry: PantryItem[],
  userAllergies: Allergen[],
  today: Date = new Date(),
): RecipeRecommendation[] {
  const usable = pantry.filter(
    (item) => getExpirationStatus(item.expirationDate, today) !== 'expired',
  );

  return recipes
    .filter((recipe) => !recipe.allergens.some((allergen) => userAllergies.includes(allergen)))
    .map((recipe) => {
      const usesItems = matchPantryItems(recipe, usable, today);
      const usedNames = usesItems.map((item) => normalize(item.name));

      return {
        recipe,
        usesItems,
        missingIngredients: recipe.ingredients.filter(
          (ingredient) => !usedNames.includes(normalize(ingredient)),
        ),
        expiringCount: usesItems.filter(
          (item) => getExpirationStatus(item.expirationDate, today) === 'expiring-soon',
        ).length,
      };
    })
    .sort(
      (a, b) =>
        b.expiringCount - a.expiringCount ||
        b.usesItems.length - a.usesItems.length ||
        a.missingIngredients.length - b.missingIngredients.length,
    )
    .map(({ recipe, usesItems, missingIngredients }) => ({
      recipe,
      usesItems,
      missingIngredients,
    }));
}

/**
 * "Uses your eggs + bacon": up to two pantry items, soonest-expiring
 * first. Returns null when the recipe uses nothing from the pantry.
 */
export function getUsesLabel(recommendation: RecipeRecommendation): string | null {
  const names = recommendation.usesItems.slice(0, 2).map((item) => item.name.toLowerCase());

  return names.length > 0 ? `Uses your ${names.join(' + ')}` : null;
}

/**
 * Pantry items used by a recipe, ordered by days until expiration
 * and then by the recipe's ingredient order.
 */
function matchPantryItems(recipe: Recipe, pantry: PantryItem[], today: Date): PantryItem[] {
  const ingredients = recipe.ingredients.map(normalize);

  return pantry
    .filter((item) => ingredients.includes(normalize(item.name)))
    .sort((a, b) => {
      const daysA = getDaysUntilExpiration(a.expirationDate, today) ?? Infinity;
      const daysB = getDaysUntilExpiration(b.expirationDate, today) ?? Infinity;

      return (
        daysA - daysB ||
        ingredients.indexOf(normalize(a.name)) - ingredients.indexOf(normalize(b.name))
      );
    });
}

function normalize(name: string): string {
  return name.trim().toLowerCase();
}
