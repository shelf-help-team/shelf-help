/**
 * Shelf Help - Pantry Management Service
 *
 * Provides ingredient creation, retrieval, updating, removal,
 * searching, filtering, validation, and inventory summaries.
 *
 * This service is database-independent so it can be connected
 * to the team's chosen backend provider later.
 */

import type {
  NewPantryItem,
  PantryFilters,
  PantryItem,
  PantrySummary,
  UpdatePantryItem,
} from '../types/pantry';

import { getDaysUntilExpiration, getExpirationStatus } from './expiration';

/**
 * Generates a temporary local ingredient ID.
 * A database-generated ID can replace this later.
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Validates ingredient information before saving.
 */
export function validatePantryItem(item: NewPantryItem): void {
  if (!item.name.trim()) {
    throw new Error('Ingredient name is required.');
  }

  if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
    throw new Error('Quantity must be greater than zero.');
  }

  if (item.expirationDate !== null && getDaysUntilExpiration(item.expirationDate) === null) {
    throw new Error('Expiration date must be a valid YYYY-MM-DD date.');
  }

  if (item.expirationDate === null && item.expirationSource !== 'unknown') {
    throw new Error('Missing expiration dates must have an unknown source.');
  }

  if (item.expirationDate !== null && item.expirationSource === 'unknown') {
    throw new Error('Please specify the expiration date source.');
  }
}

/**
 * Creates a new ingredient with an ID and timestamps.
 */
export function createPantryItem(input: NewPantryItem): PantryItem {
  validatePantryItem(input);

  const timestamp = new Date().toISOString();

  return {
    ...input,
    name: input.name.trim(),
    allergens: [...new Set(input.allergens)],
    id: generateId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

/**
 * Adds a new ingredient to the pantry.
 * Returns a new array without modifying the original.
 */
export function addPantryItem(items: PantryItem[], input: NewPantryItem): PantryItem[] {
  return [...items, createPantryItem(input)];
}

/**
 * Retrieves an ingredient using its unique ID.
 */
export function getPantryItem(items: PantryItem[], id: string): PantryItem | undefined {
  return items.find((item) => item.id === id);
}

/**
 * Updates an existing ingredient while preserving its ID
 * and original creation timestamp.
 */
export function updatePantryItem(
  items: PantryItem[],
  id: string,
  updates: UpdatePantryItem,
): PantryItem[] {
  const existingItem = getPantryItem(items, id);

  if (!existingItem) {
    throw new Error('Ingredient not found.');
  }

  const updatedItem: PantryItem = {
    ...existingItem,
    ...updates,
    id: existingItem.id,
    createdAt: existingItem.createdAt,
    updatedAt: new Date().toISOString(),
  };

  validatePantryItem(updatedItem);

  updatedItem.name = updatedItem.name.trim();
  updatedItem.allergens = [...new Set(updatedItem.allergens)];

  return items.map((item) => (item.id === id ? updatedItem : item));
}

/**
 * Removes an ingredient from the pantry.
 */
export function removePantryItem(items: PantryItem[], id: string): PantryItem[] {
  if (!getPantryItem(items, id)) {
    throw new Error('Ingredient not found.');
  }

  return items.filter((item) => item.id !== id);
}

/**
 * Searches and filters pantry ingredients.
 * Multiple filters can be applied simultaneously.
 *
 * Allergen filtering excludes items with matching allergens
 * or unknown allergen information. It does not guarantee safety.
 */
export function filterPantryItems(
  items: PantryItem[],
  filters: PantryFilters = {},
  today: Date = new Date(),
): PantryItem[] {
  const search = filters.search?.trim().toLowerCase();

  return items.filter((item) => {
    if (search && !item.name.toLowerCase().includes(search)) {
      return false;
    }

    if (filters.category && item.category !== filters.category) {
      return false;
    }

    if (filters.storageLocation && item.storageLocation !== filters.storageLocation) {
      return false;
    }

    if (
      filters.expirationStatus &&
      getExpirationStatus(item.expirationDate, today) !== filters.expirationStatus
    ) {
      return false;
    }

    const excludedAllergens = filters.excludeAllergens;

    if (excludedAllergens?.length) {
      if (item.allergenInformation === 'unknown') {
        return false;
      }

      const hasExcludedAllergen = item.allergens.some((allergen) =>
        excludedAllergens.includes(allergen),
      );

      if (hasExcludedAllergen) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Sorts ingredients alphabetically by name.
 */
export function sortPantryByName(items: PantryItem[]): PantryItem[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Sorts ingredients by their recorded expiration dates.
 * Ingredients with unknown dates appear last.
 */
export function sortPantryByExpiration(
  items: PantryItem[],
  today: Date = new Date(),
): PantryItem[] {
  return [...items].sort((a, b) => {
    const daysA = getDaysUntilExpiration(a.expirationDate, today);
    const daysB = getDaysUntilExpiration(b.expirationDate, today);

    if (daysA === null && daysB === null) return 0;
    if (daysA === null) return 1;
    if (daysB === null) return -1;

    return daysA - daysB;
  });
}

/**
 * Calculates inventory statistics for the Pantry and Home screens.
 * Counts individual pantry entries rather than ingredient quantities.
 */
export function getPantrySummary(items: PantryItem[], today: Date = new Date()): PantrySummary {
  const summary: PantrySummary = {
    totalItems: items.length,
    freshItems: 0,
    expiringSoonItems: 0,
    expiredItems: 0,
    unknownExpirationItems: 0,
  };

  for (const item of items) {
    const status = getExpirationStatus(item.expirationDate, today);

    switch (status) {
      case 'fresh':
        summary.freshItems++;
        break;

      case 'expiring-soon':
        summary.expiringSoonItems++;
        break;

      case 'expired':
        summary.expiredItems++;
        break;

      case 'unknown':
        summary.unknownExpirationItems++;
        break;
    }
  }

  return summary;
}
