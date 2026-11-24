/**
 * Shelf Help - Pantry State Management
 *
 * Maintains a shared pantry inventory across application screens.
 * Uses React's built-in external store hook to notify screens
 * whenever the pantry changes.
 *
 * Currently uses in-memory storage. Persistent database storage
 * will be integrated once the backend provider is selected.
 */

import { useSyncExternalStore } from 'react';

import type {
  NewPantryItem,
  PantryFilters,
  PantryItem,
  PantrySummary,
  UpdatePantryItem,
} from '../types/pantry';

import {
  addPantryItem,
  filterPantryItems,
  getPantryItem,
  getPantrySummary,
  removePantryItem,
  updatePantryItem,
} from '../services/pantry';

// Current shared pantry inventory.
let pantryItems: PantryItem[] = [];

// Functions that are notified when the inventory changes.
type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Registers a listener and returns a cleanup function.
 */
function subscribe(listener: Listener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/**
 * Returns the current pantry snapshot.
 */
function getSnapshot(): PantryItem[] {
  return pantryItems;
}

/**
 * Updates the inventory and notifies subscribed screens.
 */
function setItems(items: PantryItem[]): void {
  pantryItems = items;

  listeners.forEach((listener) => listener());
}

/**
 * Shared pantry store.
 *
 * Screens and services can use these operations to manage
 * the same inventory without maintaining separate copies.
 */
export const pantryStore = {
  /**
   * Retrieves all pantry ingredients.
   * Consumers should treat the returned inventory as read-only.
   */
  getItems(): PantryItem[] {
    return pantryItems;
  },

  /**
   * Retrieves a specific ingredient by ID.
   */
  getItem(id: string): PantryItem | undefined {
    return getPantryItem(pantryItems, id);
  },

  /**
   * Adds a new ingredient to the inventory.
   */
  addItem(input: NewPantryItem): void {
    setItems(addPantryItem(pantryItems, input));
  },

  /**
   * Updates an existing ingredient.
   */
  updateItem(id: string, updates: UpdatePantryItem): void {
    setItems(updatePantryItem(pantryItems, id, updates));
  },

  /**
   * Removes an ingredient from the inventory.
   */
  removeItem(id: string): void {
    setItems(removePantryItem(pantryItems, id));
  },

  /**
   * Retrieves ingredients matching the supplied filters.
   */
  filterItems(filters: PantryFilters = {}, today: Date = new Date()): PantryItem[] {
    return filterPantryItems(pantryItems, filters, today);
  },

  /**
   * Returns current inventory statistics.
   */
  getSummary(today: Date = new Date()): PantrySummary {
    return getPantrySummary(pantryItems, today);
  },

  /**
   * Replaces the inventory with previously loaded items.
   * Future database integration can use this operation
   * after retrieving and validating a user's pantry data.
   */
  replaceItems(items: PantryItem[]): void {
    setItems(
      items.map((item) => ({
        ...item,
        allergens: [...item.allergens],
      })),
    );
  },

  /**
   * Clears the local inventory.
   * Useful when signing out or resetting application state.
   */
  clearItems(): void {
    setItems([]);
  },
};

/**
 * React hook used by application screens.
 *
 * Subscribed components automatically re-render whenever
 * an ingredient is added, updated, or removed.
 */
export function usePantry(): PantryItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
