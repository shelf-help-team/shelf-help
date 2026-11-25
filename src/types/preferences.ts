/**
 * Shelf Help - User Preference Data Models
 *
 * Dietary preferences and allergies collected during onboarding
 * and edited later from Profile > Preferences / Allergies.
 */

import type { Allergen } from './pantry';

// Dietary preferences offered on the onboarding screen.
export type DietaryPreference =
  | 'vegetarian'
  | 'vegan'
  | 'pescatarian'
  | 'gluten-free'
  | 'dairy-free'
  | 'nut-free'
  | 'egg-free'
  | 'shellfish-free';

/**
 * A user's food preferences.
 * Empty lists mean "no preferences" / "no food allergies".
 */
export interface UserPreferences {
  dietary: DietaryPreference[];
  allergies: Allergen[];
}
