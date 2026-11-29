/**
 * Shelf Help - Scan and Recipe Server Models
 *
 * Shapes returned by the ShelfHelp backend (see backend/). Scanning and
 * recipe search run on the server so the Gemini and Spoonacular keys
 * never ship inside the app.
 */

import type { Allergen } from './pantry';
import type { RecipeDifficulty } from './recipe';

// ---- Scanning ----

/** One ingredient Gemini spotted in a photo. */
export interface ScannedItem {
  name: string;
  /** 0 to 1. Below 0.6 is shown as "Not sure". */
  confidence: number;
  category?: string | null;
  shelfLifeDays?: number | null;
}

export interface IngredientScanResponse {
  items: ScannedItem[];
}

export interface DishIngredient {
  name: string;
  amount?: string | null;
}

/** A best-guess recipe for a photographed dish. */
export interface DishScanResponse {
  dishName: string;
  confidence: number;
  cuisine?: string | null;
  ingredients: DishIngredient[];
  steps: string[];
  note?: string | null;
}

// ---- Recipe search ----

export interface SearchPantryItem {
  name: string;
  daysUntilExpiry: number | null;
}

export interface RecipeSearchRequest {
  pantry: SearchPantryItem[];
  allergies: Allergen[];
  diets: string[];
  equipment: string[];
  maxMinutes?: number | null;
  /** For "find similar recipes", e.g. a dish name. */
  query?: string | null;
  number?: number;
}

export interface RemoteRecipeCard {
  id: number;
  title: string;
  imageUrl?: string | null;
  readyInMinutes?: number | null;
  difficulty: RecipeDifficulty;
  /** Pantry items about to expire that this recipe uses. */
  usesExpiring: string[];
  usedCount: number;
  /** Ingredients the user doesn't have (staples ignored). */
  missing: string[];
  sourceUrl?: string | null;
}

export interface RecipeSearchResponse {
  recipes: RemoteRecipeCard[];
  notice?: string | null;
}

export interface RecipeIngredientLine {
  name: string;
  original: string;
}

export interface RemoteRecipeDetail {
  id: number;
  title: string;
  imageUrl?: string | null;
  readyInMinutes?: number | null;
  servings?: number | null;
  difficulty: RecipeDifficulty;
  ingredients: RecipeIngredientLine[];
  steps: string[];
  sourceUrl?: string | null;
}
