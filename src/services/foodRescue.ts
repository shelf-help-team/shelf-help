/**
 * Shelf Help - Food Rescue Service
 *
 * Evaluates pantry ingredients, identifies eligible rescue
 * items, and creates Food Rescue Challenges.
 *
 * Eligibility is based on recorded ingredient information.
 * It does not guarantee freshness or food safety.
 */

import type { Allergen, PantryItem } from '../types/pantry';

import type {
  ExcludedFoodRescueIngredient,
  FoodRescueChallenge,
  FoodRescueConfig,
  FoodRescueEligibility,
  FoodRescueExclusionReason,
  FoodRescueIngredient,
} from '../types/foodRescue';

import { checkIngredientAllergens } from './allergens';
import { getDaysUntilExpiration } from './expiration';
import { XP_REWARDS } from './gamification';

// Default challenge requirements.
export const DEFAULT_FOOD_RESCUE_CONFIG: FoodRescueConfig = {
  minimumIngredients: 2,
  expirationWindowDays: 3,
  xpReward: XP_REWARDS.foodRescue,
};

// Shared food safety message for Food Rescue screens.
export const FOOD_RESCUE_DISCLAIMER =
  'Recorded expiration dates do not guarantee food safety. ' +
  'Verify storage conditions, ingredient labels, and applicable ' +
  'food safety guidance. Never use questionable ingredients ' +
  'just to complete a challenge.';

/**
 * Validates configurable challenge requirements.
 */
function validateConfig(config: FoodRescueConfig): void {
  if (!Number.isInteger(config.minimumIngredients) || config.minimumIngredients < 2) {
    throw new Error('A challenge requires at least two ingredients.');
  }

  if (!Number.isInteger(config.expirationWindowDays) || config.expirationWindowDays < 0) {
    throw new Error('Invalid expiration window.');
  }

  if (!Number.isInteger(config.xpReward) || config.xpReward < 0) {
    throw new Error('Invalid challenge XP reward.');
  }
}

/**
 * Generates a temporary local challenge ID.
 */
function generateChallengeId(): string {
  return `rescue-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Determines why an ingredient should be excluded.
 *
 * Returns null when the ingredient meets the recorded
 * expiration and allergen requirements.
 */
function getExclusionReason(
  item: PantryItem,
  userAllergies: Allergen[],
  config: FoodRescueConfig,
  today: Date,
): FoodRescueExclusionReason | null {
  const daysRemaining = getDaysUntilExpiration(item.expirationDate, today);

  if (daysRemaining === null) {
    return 'unknown-expiration';
  }

  if (daysRemaining < 0) {
    return 'expired';
  }

  if (daysRemaining > config.expirationWindowDays) {
    return 'not-expiring-soon';
  }

  const allergyCheck = checkIngredientAllergens(item, userAllergies);

  if (allergyCheck.status === 'detected') {
    return 'allergen-conflict';
  }

  if (allergyCheck.status === 'unknown') {
    return 'unknown-allergens';
  }

  return null;
}

/**
 * Evaluates the pantry for Food Rescue eligibility.
 *
 * Previously rescued ingredient entries are excluded
 * to prevent repeatedly rewarding the same inventory.
 */
export function evaluateFoodRescueEligibility(
  items: PantryItem[],
  userAllergies: Allergen[],
  config: FoodRescueConfig = DEFAULT_FOOD_RESCUE_CONFIG,
  today: Date = new Date(),
  previouslyRescuedIds: string[] = [],
): FoodRescueEligibility {
  validateConfig(config);

  const eligibleIngredients: FoodRescueIngredient[] = [];
  const excludedIngredients: ExcludedFoodRescueIngredient[] = [];

  const processedIds = new Set<string>();
  const rescuedIds = new Set(previouslyRescuedIds);

  for (const item of items) {
    // Prevent duplicate pantry entries from being counted.
    if (processedIds.has(item.id) || rescuedIds.has(item.id)) {
      continue;
    }

    processedIds.add(item.id);

    const reason = getExclusionReason(item, userAllergies, config, today);

    if (reason !== null) {
      excludedIngredients.push({
        pantryItemId: item.id,
        name: item.name,
        reason,
      });

      continue;
    }

    const daysRemaining = getDaysUntilExpiration(item.expirationDate, today);

    // Eligible ingredients must have a recorded date.
    if (item.expirationDate === null || daysRemaining === null) {
      continue;
    }

    eligibleIngredients.push({
      pantryItemId: item.id,
      name: item.name,
      expirationDate: item.expirationDate,
      daysUntilExpiration: daysRemaining,
    });
  }

  // Prioritize ingredients with the earliest recorded dates.
  eligibleIngredients.sort((a, b) => a.daysUntilExpiration - b.daysUntilExpiration);

  return {
    eligibleIngredients,
    excludedIngredients,
    canCreateChallenge: eligibleIngredients.length >= config.minimumIngredients,
    minimumIngredients: config.minimumIngredients,
  };
}

/**
 * Creates a challenge using eligible pantry ingredients.
 *
 * The challenge remains available until the next local
 * midnight. Ingredient eligibility must be checked again
 * before completion.
 */
export function createFoodRescueChallenge(
  items: PantryItem[],
  userAllergies: Allergen[],
  config: FoodRescueConfig = DEFAULT_FOOD_RESCUE_CONFIG,
  today: Date = new Date(),
  previouslyRescuedIds: string[] = [],
): FoodRescueChallenge {
  const eligibility = evaluateFoodRescueEligibility(
    items,
    userAllergies,
    config,
    today,
    previouslyRescuedIds,
  );

  if (!eligibility.canCreateChallenge) {
    throw new Error('Not enough eligible ingredients to create a challenge.');
  }

  // Calculate the next local midnight.
  const expiresAt = new Date(today);
  expiresAt.setHours(24, 0, 0, 0);

  return {
    id: generateChallengeId(),
    title: 'Food Rescue Challenge',
    description:
      `Use at least ${config.minimumIngredients} eligible ` +
      'pantry ingredients in one meal to help reduce food waste.',
    status: 'available',
    eligibleIngredients: eligibility.eligibleIngredients,
    minimumIngredients: config.minimumIngredients,
    expirationWindowDays: config.expirationWindowDays,
    xpReward: config.xpReward,
    createdAt: today.toISOString(),
    expiresAt: expiresAt.toISOString(),
    completedAt: null,
    rescuedIngredientIds: [],
  };
}

/**
 * Checks whether a challenge's completion window has ended.
 */
export function isFoodRescueChallengeExpired(
  challenge: FoodRescueChallenge,
  now: Date = new Date(),
): boolean {
  return now.getTime() >= Date.parse(challenge.expiresAt);
}

/**
 * Refreshes a challenge's status based on its deadline.
 *
 * Completed and cancelled challenges remain unchanged.
 */
export function refreshFoodRescueChallenge(
  challenge: FoodRescueChallenge,
  now: Date = new Date(),
): FoodRescueChallenge {
  if (challenge.status === 'completed' || challenge.status === 'cancelled') {
    return challenge;
  }

  if (isFoodRescueChallengeExpired(challenge, now)) {
    return {
      ...challenge,
      status: 'expired',
    };
  }

  return challenge;
}

/**
 * Starts an available Food Rescue Challenge.
 */
export function startFoodRescueChallenge(
  challenge: FoodRescueChallenge,
  now: Date = new Date(),
): FoodRescueChallenge {
  const refreshed = refreshFoodRescueChallenge(challenge, now);

  if (refreshed.status !== 'available') {
    throw new Error('This challenge cannot be started.');
  }

  return {
    ...refreshed,
    status: 'in-progress',
  };
}

/**
 * Cancels an available or in-progress challenge.
 * Cancelling does not award any rewards.
 */
export function cancelFoodRescueChallenge(
  challenge: FoodRescueChallenge,
  now: Date = new Date(),
): FoodRescueChallenge {
  const refreshed = refreshFoodRescueChallenge(challenge, now);

  if (refreshed.status !== 'available' && refreshed.status !== 'in-progress') {
    throw new Error('This challenge cannot be cancelled.');
  }

  return {
    ...refreshed,
    status: 'cancelled',
  };
}

/**
 * Human-readable explanations for excluded ingredients.
 */
export const FOOD_RESCUE_EXCLUSION_MESSAGES: Record<FoodRescueExclusionReason, string> = {
  expired: 'The recorded expiration date has passed.',
  'unknown-expiration': 'No valid expiration date is recorded.',
  'not-expiring-soon': 'Outside the current rescue window.',
  'allergen-conflict': 'Conflicts with a recorded allergy.',
  'unknown-allergens': 'Allergen information is unknown.',
};
