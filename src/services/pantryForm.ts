/**
 * Shelf Help - Pantry Item Form
 *
 * The values behind the Add item / Edit item form, and how they turn
 * into a pantry item. Validation stays in the pantry service: the
 * store rejects bad input when the form is saved.
 *
 * Expiration is kept as days from today so the form can step it up
 * and down. New items start with an estimate for their category
 * (source 'estimated'); once the user changes it, the source becomes
 * 'manual'.
 */

import type {
  Allergen,
  AllergenInformation,
  ExpirationSource,
  IngredientCategory,
  IngredientSource,
  IngredientUnit,
  NewPantryItem,
  PantryItem,
  StorageLocation,
} from '../types/pantry';

import { getDaysUntilExpiration } from './expiration';
import { DEFAULT_SHELF_LIFE_DAYS, shelfLifeToDate, storageForCategory } from './scanImport';

export const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  produce: 'Produce',
  dairy: 'Dairy',
  meat: 'Meat',
  seafood: 'Seafood',
  grains: 'Grains',
  canned: 'Canned',
  frozen: 'Frozen',
  spices: 'Spices',
  beverages: 'Drinks',
  other: 'Other',
};

export const UNIT_LABELS: Record<IngredientUnit, string> = {
  count: 'count',
  package: 'package',
  g: 'g',
  kg: 'kg',
  oz: 'oz',
  lb: 'lb',
  ml: 'ml',
  l: 'l',
  cup: 'cup',
  tbsp: 'tbsp',
  tsp: 'tsp',
};

// Rough shelf life by category, used to prefill the expiration date.
// Estimates only; the user can change them.
export const CATEGORY_SHELF_LIFE_DAYS: Record<IngredientCategory, number> = {
  produce: 5,
  dairy: 10,
  meat: 3,
  seafood: 2,
  grains: 180,
  canned: 365,
  frozen: 90,
  spices: 365,
  beverages: 30,
  other: DEFAULT_SHELF_LIFE_DAYS,
};

// How far the stepper can move the date, in days from today.
const MIN_DAYS = -365;
const MAX_DAYS = 730;

export interface PantryFormValues {
  name: string;
  /** As typed, so "1.5" can be edited freely. */
  quantity: string;
  unit: IngredientUnit;
  category: IngredientCategory;
  storageLocation: StorageLocation;
  /** Days from today; null when the date is unknown. */
  days: number | null;
  expirationSource: ExpirationSource;
  allergens: Allergen[];
  allergenInformation: AllergenInformation;
  source: IngredientSource;
}

/** A blank form for a new item, with an estimated date for its category. */
export function newPantryForm(category: IngredientCategory = 'other'): PantryFormValues {
  return {
    name: '',
    quantity: '1',
    unit: 'count',
    category,
    storageLocation: storageForCategory(category),
    days: CATEGORY_SHELF_LIFE_DAYS[category],
    expirationSource: 'estimated',
    allergens: [],
    allergenInformation: 'unknown',
    source: 'manual',
  };
}

/** The form prefilled from an existing item. */
export function pantryFormFromItem(item: PantryItem, today: Date = new Date()): PantryFormValues {
  const days = getDaysUntilExpiration(item.expirationDate, today);

  return {
    name: item.name,
    quantity: String(item.quantity),
    unit: item.unit,
    category: item.category,
    storageLocation: item.storageLocation,
    days,
    expirationSource: days === null ? 'unknown' : item.expirationSource,
    allergens: [...item.allergens],
    allergenInformation: item.allergenInformation,
    source: item.source,
  };
}

/**
 * Changes the category and where the item is stored. A date that is
 * still our estimate follows the new category; a date the user set
 * (or an existing item's date) is kept.
 */
export function withCategory(
  values: PantryFormValues,
  category: IngredientCategory,
  reestimate: boolean,
): PantryFormValues {
  const estimate = reestimate && values.expirationSource === 'estimated';

  return {
    ...values,
    category,
    storageLocation: storageForCategory(category),
    days: estimate ? CATEGORY_SHELF_LIFE_DAYS[category] : values.days,
  };
}

/**
 * Moves the date one day (a week once it's two weeks out). An unknown
 * date starts from the category's estimate. Either way the user has now
 * chosen the date, so its source becomes 'manual'.
 */
export function stepDays(values: PantryFormValues, direction: 1 | -1): PantryFormValues {
  if (values.days === null) {
    return {
      ...values,
      days: CATEGORY_SHELF_LIFE_DAYS[values.category],
      expirationSource: 'manual',
    };
  }

  const far = direction === 1 ? values.days >= 14 : values.days > 14;
  const days = Math.min(MAX_DAYS, Math.max(MIN_DAYS, values.days + direction * (far ? 7 : 1)));

  return { ...values, days, expirationSource: 'manual' };
}

/** Clears the date (the user doesn't know it). */
export function withUnknownDate(values: PantryFormValues): PantryFormValues {
  return { ...values, days: null, expirationSource: 'unknown' };
}

/**
 * Allergen choices. "Not sure" records unknown information; "None"
 * records that the item has no allergens; picking allergens records
 * them as known.
 */
export function withAllergensUnknown(values: PantryFormValues): PantryFormValues {
  return { ...values, allergens: [], allergenInformation: 'unknown' };
}

export function withNoAllergens(values: PantryFormValues): PantryFormValues {
  return { ...values, allergens: [], allergenInformation: 'known' };
}

export function toggleAllergen(values: PantryFormValues, allergen: Allergen): PantryFormValues {
  const allergens = values.allergens.includes(allergen)
    ? values.allergens.filter((current) => current !== allergen)
    : [...values.allergens, allergen];

  return { ...values, allergens, allergenInformation: 'known' };
}

/**
 * The pantry item the form describes. Not validated here: pass it to
 * pantryStore.addItem or updateItem, which throw on bad input.
 */
export function pantryFormToItem(
  values: PantryFormValues,
  today: Date = new Date(),
): NewPantryItem {
  const quantityText = values.quantity.trim().replace(',', '.');

  return {
    name: values.name.trim(),
    category: values.category,
    // Empty text becomes NaN so validation reports the quantity.
    quantity: quantityText === '' ? Number.NaN : Number(quantityText),
    unit: values.unit,
    storageLocation: values.storageLocation,
    expirationDate: values.days === null ? null : shelfLifeToDate(values.days, today),
    expirationSource: values.days === null ? 'unknown' : values.expirationSource,
    allergens: [...values.allergens],
    allergenInformation: values.allergenInformation,
    source: values.source,
  };
}
