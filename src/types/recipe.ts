/**
 * Shelf Help - Recipe Data Models
 */

import type { Allergen, PantryItem } from './pantry';

export type RecipeDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

/**
 * A recipe the Cookbook can recommend.
 * Ingredient names are matched against pantry item names.
 */
export interface Recipe {
  id: string;
  title: string;
  /** Image URL; null until recipe images exist. */
  image: string | null;
  difficulty: RecipeDifficulty;
  timeMinutes: number;
  ingredients: string[];
  steps: string[];
  equipment: string[];
  allergens: Allergen[];
}

/**
 * A recipe ranked against the user's pantry.
 */
export interface RecipeRecommendation {
  recipe: Recipe;
  /** Pantry items the recipe uses, soonest-expiring first. Expired items are excluded. */
  usesItems: PantryItem[];
  /** Ingredients the user doesn't have. */
  missingIngredients: string[];
}
