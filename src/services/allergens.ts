/**
 * Shelf Help - Allergen Service
 *
 * Compares recorded ingredient allergens against a user's
 * allergy preferences and generates appropriate warnings.
 *
 * Allergen matching is informational. It cannot guarantee
 * that an ingredient or recipe is free from allergens.
 */

import type { Allergen, PantryItem } from '../types/pantry';

// Human-readable labels for supported allergens.
export const ALLERGEN_LABELS: Record<Allergen, string> = {
  milk: 'Milk',
  eggs: 'Eggs',
  fish: 'Fish',
  shellfish: 'Shellfish',
  'tree-nuts': 'Tree nuts',
  peanuts: 'Peanuts',
  wheat: 'Wheat',
  soy: 'Soy',
  sesame: 'Sesame',
};

// Possible results of an allergen check.
export type AllergenStatus = 'detected' | 'unknown' | 'no-match';

export interface AllergenCheckResult {
  status: AllergenStatus;
  matchedAllergens: Allergen[];
  message: string;
}

/**
 * Finds allergens shared between an ingredient and
 * the user's recorded allergies.
 */
export function getMatchingAllergens(
  ingredientAllergens: Allergen[],
  userAllergies: Allergen[],
): Allergen[] {
  return [...new Set(ingredientAllergens)].filter((allergen) => userAllergies.includes(allergen));
}

/**
 * Checks an individual pantry ingredient for known
 * allergen conflicts and missing allergen information.
 */
export function checkIngredientAllergens(
  item: PantryItem,
  userAllergies: Allergen[],
): AllergenCheckResult {
  const matchedAllergens = getMatchingAllergens(item.allergens, userAllergies);

  // Known conflicts take priority over missing information.
  if (matchedAllergens.length > 0) {
    const labels = matchedAllergens.map((allergen) => ALLERGEN_LABELS[allergen]).join(', ');

    return {
      status: 'detected',
      matchedAllergens,
      message: `Allergy warning: ${item.name} contains recorded allergens (${labels}).`,
    };
  }

  // Missing allergen information must not be treated as safe.
  if (item.allergenInformation === 'unknown') {
    return {
      status: 'unknown',
      matchedAllergens: [],
      message: `Allergen information for ${item.name} is unknown. Verify the ingredients and packaging.`,
    };
  }

  return {
    status: 'no-match',
    matchedAllergens: [],
    message:
      'No recorded allergens match your allergy preferences. Always verify ingredients and labels.',
  };
}

/**
 * Returns pantry ingredients with known allergen conflicts.
 */
export function getAllergenConflicts(items: PantryItem[], userAllergies: Allergen[]): PantryItem[] {
  return items.filter(
    (item) => checkIngredientAllergens(item, userAllergies).status === 'detected',
  );
}

/**
 * Returns ingredients with missing allergen information.
 */
export function getUnknownAllergenItems(items: PantryItem[]): PantryItem[] {
  return items.filter((item) => item.allergenInformation === 'unknown');
}

/**
 * Filters ingredients for recipe recommendations.
 *
 * When the user has recorded allergies, exclude known
 * conflicts and ingredients with unknown allergen information.
 * Remaining ingredients still require user verification.
 */
export function filterIngredientsByAllergies(
  items: PantryItem[],
  userAllergies: Allergen[],
): PantryItem[] {
  if (userAllergies.length === 0) {
    return [...items];
  }

  return items.filter(
    (item) => checkIngredientAllergens(item, userAllergies).status === 'no-match',
  );
}

/**
 * Shared disclaimer for onboarding, recipe recommendations,
 * ingredient scanning, and Food Rescue Challenges.
 */
export const ALLERGEN_DISCLAIMER =
  'AI and ingredient records may miss allergens. Always verify ' +
  'ingredient labels, substitutions, and cross-contact risks. ' +
  'Shelf Help cannot guarantee that food is allergen-free.';
