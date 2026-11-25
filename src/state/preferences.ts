/**
 * Shelf Help - Preferences State Management
 *
 * Maintains the user's dietary preferences and allergies
 * across application screens.
 *
 * Currently uses in-memory storage until persistent
 * database storage is implemented.
 */

import { useSyncExternalStore } from 'react';

import type { Allergen } from '../types/pantry';
import type { DietaryPreference, UserPreferences } from '../types/preferences';

// Current shared preferences.
let preferences: UserPreferences = { dietary: [], allergies: [] };

// Listeners notified whenever preferences change.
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
 * Returns the current preferences snapshot.
 */
function getSnapshot(): UserPreferences {
  return preferences;
}

/**
 * Updates preferences and notifies subscribed screens.
 */
function setPreferences(updated: UserPreferences): void {
  preferences = updated;

  listeners.forEach((listener) => listener());
}

/**
 * Shared preferences store.
 *
 * Consumers should treat returned data as read-only.
 */
export const preferencesStore = {
  /**
   * Retrieves the user's preferences.
   */
  getPreferences(): UserPreferences {
    return preferences;
  },

  /**
   * Replaces the user's dietary preferences.
   */
  setDietary(dietary: DietaryPreference[]): void {
    setPreferences({ ...preferences, dietary: [...dietary] });
  },

  /**
   * Replaces the user's allergies.
   */
  setAllergies(allergies: Allergen[]): void {
    setPreferences({ ...preferences, allergies: [...allergies] });
  },

  /**
   * Clears preferences when signing out or switching accounts.
   */
  reset(): void {
    setPreferences({ dietary: [], allergies: [] });
  },
};

/**
 * React hook that subscribes screens to preference updates.
 */
export function usePreferences(): UserPreferences {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
