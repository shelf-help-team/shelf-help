// Shared by the backend and the app. Keep this file identical in backend/src and app/src.
//
// Allergy ids: peanuts, tree-nuts, milk, eggs, fish, shellfish, wheat, soy, sesame
// Diet ids:    vegetarian, vegan, pescatarian, gluten-free, dairy-free, nut-free, egg-free, shellfish-free

export interface ApiError {
  message: string;
}

// ---- Scanning ----
export interface ScannedItem {
  name: string;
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
export interface DishScanResponse {
  dishName: string;
  confidence: number;
  cuisine?: string | null;
  ingredients: DishIngredient[];
  steps: string[];
  note?: string | null;
}

// ---- Recipes ----
export interface PantryIngredient {
  name: string;
  daysUntilExpiry?: number | null;
}

export interface RecipeSearchRequest {
  pantry: PantryIngredient[];
  allergies: string[];
  diets: string[];
  equipment: string[];
  maxMinutes?: number | null;
  query?: string | null; // e.g. a dish name for "find similar recipes"
  number?: number;
}

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface RecipeCard {
  id: number;
  title: string;
  imageUrl?: string | null;
  readyInMinutes?: number | null;
  difficulty: Difficulty;
  usesExpiring: string[]; // pantry items about to expire that this recipe uses
  usedCount: number; // how many pantry items this recipe uses
  missing: string[]; // ingredients the user doesn't have (staples ignored)
  sourceUrl?: string | null;
}

export interface RecipeSearchResponse {
  recipes: RecipeCard[];
  notice?: string | null;
}

export interface RecipeIngredientLine {
  name: string;
  original: string;
}

export interface RecipeDetail {
  id: number;
  title: string;
  imageUrl?: string | null;
  readyInMinutes?: number | null;
  servings?: number | null;
  difficulty: Difficulty;
  ingredients: RecipeIngredientLine[];
  steps: string[];
  sourceUrl?: string | null;
}
