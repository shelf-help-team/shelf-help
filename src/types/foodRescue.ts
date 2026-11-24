/**
 * Shelf Help - Food Rescue Data Models
 *
 * Defines challenge eligibility, challenge progress,
 * completion requirements, and reward information.
 *
 * Food Rescue encourages waste reduction without
 * guaranteeing ingredient freshness or food safety.
 */

import type { RewardResult } from './gamification';

// Possible stages of a Food Rescue Challenge.
export type FoodRescueStatus = 'available' | 'in-progress' | 'completed' | 'expired' | 'cancelled';

// Reasons an ingredient may be excluded from a challenge.
export type FoodRescueExclusionReason =
  | 'expired'
  | 'unknown-expiration'
  | 'not-expiring-soon'
  | 'allergen-conflict'
  | 'unknown-allergens';

/**
 * Represents a pantry ingredient eligible for consideration
 * in a Food Rescue Challenge.
 *
 * Eligibility does not guarantee food safety.
 */
export interface FoodRescueIngredient {
  pantryItemId: string;
  name: string;
  expirationDate: string;
  daysUntilExpiration: number;
}

/**
 * Represents an ingredient excluded from a challenge.
 */
export interface ExcludedFoodRescueIngredient {
  pantryItemId: string;
  name: string;
  reason: FoodRescueExclusionReason;
}

/**
 * Results of evaluating pantry ingredients for a challenge.
 */
export interface FoodRescueEligibility {
  eligibleIngredients: FoodRescueIngredient[];
  excludedIngredients: ExcludedFoodRescueIngredient[];
  canCreateChallenge: boolean;
  minimumIngredients: number;
}

/**
 * Represents an individual Food Rescue Challenge.
 */
export interface FoodRescueChallenge {
  id: string;
  title: string;
  description: string;
  status: FoodRescueStatus;
  eligibleIngredients: FoodRescueIngredient[];
  minimumIngredients: number;
  expirationWindowDays: number;
  xpReward: number;
  createdAt: string;
  expiresAt: string;
  completedAt: string | null;
  rescuedIngredientIds: string[];
}

/**
 * User confirmations required before recording completion.
 *
 * These confirmations are self-reported and do not
 * independently establish food safety.
 */
export interface FoodRescueSafetyConfirmation {
  freshnessChecked: boolean;
  storageChecked: boolean;
  allergensChecked: boolean;
}

/**
 * Information submitted when completing a challenge.
 */
export interface FoodRescueCompletion {
  challengeId: string;
  cookingSessionId: string;
  rescuedIngredientIds: string[];
  safetyConfirmation: FoodRescueSafetyConfirmation;
}

/**
 * Results returned after successful challenge completion.
 */
export interface FoodRescueCompletionResult {
  challenge: FoodRescueChallenge;
  ingredientsRescued: number;
  rewards: RewardResult;
}

/**
 * Configurable Food Rescue Challenge requirements.
 */
export interface FoodRescueConfig {
  minimumIngredients: number;
  expirationWindowDays: number;
  xpReward: number;
}
