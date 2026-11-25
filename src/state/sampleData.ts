/**
 * Shelf Help - Sample Pantry Data (TEMPORARY)
 *
 * Fills an empty pantry with the items shown in the designs so
 * screens have something to display before scanning exists.
 * Set USE_SAMPLE_DATA to false to turn it off.
 */

import type { NewPantryItem } from '../types/pantry';
import { pantryStore } from './pantry';

export const USE_SAMPLE_DATA = true;

type SampleItem = Omit<NewPantryItem, 'expirationDate'> & {
  // Days from today; dates are relative so the sample never goes stale.
  expiresInDays: number;
};

const SAMPLE_ITEMS: SampleItem[] = [
  item('Eggs', 'dairy', 12, 'count', 'refrigerator', 2, ['eggs']),
  item('Milk', 'dairy', 1, 'l', 'refrigerator', 1, ['milk']),
  item('Bacon', 'meat', 1, 'package', 'refrigerator', 2, []),
  item('Rice', 'grains', 1, 'kg', 'pantry', 30, []),
  item('Sour cream', 'dairy', 1, 'package', 'refrigerator', -1, ['milk']),
  item('Spinach', 'produce', 1, 'package', 'refrigerator', -2, []),
  item('Peanut butter', 'other', 1, 'package', 'pantry', 90, ['peanuts']),
];

/**
 * Adds the sample items if the flag is on and the pantry is empty.
 */
export function loadSamplePantry(today: Date = new Date()): void {
  if (!USE_SAMPLE_DATA || pantryStore.getItems().length > 0) {
    return;
  }

  for (const { expiresInDays, ...rest } of SAMPLE_ITEMS) {
    pantryStore.addItem({ ...rest, expirationDate: addDays(today, expiresInDays) });
  }
}

function item(
  name: string,
  category: NewPantryItem['category'],
  quantity: number,
  unit: NewPantryItem['unit'],
  storageLocation: NewPantryItem['storageLocation'],
  expiresInDays: number,
  allergens: NewPantryItem['allergens'],
): SampleItem {
  return {
    name,
    category,
    quantity,
    unit,
    storageLocation,
    expiresInDays,
    expirationSource: 'package',
    allergens,
    allergenInformation: 'known',
    source: 'manual',
  };
}

/**
 * Returns the local calendar date `days` from `today` as YYYY-MM-DD.
 */
function addDays(today: Date, days: number): string {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}
