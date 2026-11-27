/**
 * Shelf Help - Scan Import Service
 *
 * Turns scan results into pantry items, and the pantry into the
 * request the recipe server expects.
 *
 * Scanned expiration dates are estimates, so they are always saved
 * with the 'estimated' source. Allergens are not guessed from a photo:
 * scanned items are saved with unknown allergen information.
 */

import type {
  IngredientCategory,
  NewPantryItem,
  PantryItem,
  StorageLocation,
} from '../types/pantry';
import type { SearchPantryItem } from '../types/scan';

import { getDaysUntilExpiration, getExpirationStatus } from './expiration';
import { namesMatch } from './ingredientNames';

// Shelf life used when a scan or manual entry has no estimate.
export const DEFAULT_SHELF_LIFE_DAYS = 7;

const MIN_SHELF_LIFE_DAYS = 1;
const MAX_SHELF_LIFE_DAYS = 730;

// Gemini's category words mapped onto the pantry's categories.
const CATEGORY_MAP: Record<string, IngredientCategory> = {
  produce: 'produce',
  dairy: 'dairy',
  meat: 'meat',
  seafood: 'seafood',
  grains: 'grains',
  canned: 'canned',
  frozen: 'frozen',
  condiments: 'spices',
  spices: 'spices',
  beverages: 'beverages',
};

/** Clamps a shelf-life estimate to a sensible whole number of days. */
export function clampShelfLife(days: number | null | undefined): number {
  if (typeof days !== 'number' || !Number.isFinite(days)) return DEFAULT_SHELF_LIFE_DAYS;

  return Math.min(MAX_SHELF_LIFE_DAYS, Math.max(MIN_SHELF_LIFE_DAYS, Math.round(days)));
}

/**
 * Returns the YYYY-MM-DD date that is `days` after the user's local
 * calendar date today.
 */
export function shelfLifeToDate(days: number, today: Date = new Date()): string {
  const date = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + days));

  return date.toISOString().slice(0, 10);
}

/** Maps a scan category word to a pantry category. Unknown words become 'other'. */
export function categoryFromScan(category: string | null | undefined): IngredientCategory {
  return CATEGORY_MAP[category?.trim().toLowerCase() ?? ''] ?? 'other';
}

/** Where an ingredient of this category is usually kept. */
export function storageForCategory(category: IngredientCategory): StorageLocation {
  switch (category) {
    case 'produce':
    case 'dairy':
    case 'meat':
    case 'seafood':
      return 'refrigerator';
    case 'frozen':
      return 'freezer';
    default:
      return 'pantry';
  }
}

export interface ImportCandidate {
  name: string;
  shelfLifeDays?: number | null;
  category?: string | null;
}

/** Builds a pantry item from a confirmed scan result or a hand-typed ingredient. */
export function toNewPantryItem(
  candidate: ImportCandidate,
  source: NewPantryItem['source'] = 'scan',
  today: Date = new Date(),
): NewPantryItem {
  const category = categoryFromScan(candidate.category);

  return {
    name: candidate.name.trim().toLowerCase(),
    category,
    quantity: 1,
    unit: 'count',
    storageLocation: storageForCategory(category),
    expirationDate: shelfLifeToDate(clampShelfLife(candidate.shelfLifeDays), today),
    expirationSource: 'estimated',
    allergens: [],
    allergenInformation: 'unknown',
    source,
  };
}

/**
 * The pantry as the recipe server wants it: expired items are left out,
 * and each item carries how many days it has left (null if unknown).
 */
export function toSearchPantry(items: PantryItem[], today: Date = new Date()): SearchPantryItem[] {
  return items
    .filter((item) => getExpirationStatus(item.expirationDate, today) !== 'expired')
    .map((item) => ({
      name: item.name,
      daysUntilExpiry: getDaysUntilExpiration(item.expirationDate, today),
    }));
}

/** Pantry items that match any of a recipe's ingredient names. */
export function pantryItemsUsedBy(ingredientNames: string[], items: PantryItem[]): PantryItem[] {
  return items.filter((item) => ingredientNames.some((name) => namesMatch(item.name, name)));
}
