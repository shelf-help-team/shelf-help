/**
 * Shelf Help - Food Rescue State Management
 *
 * Connects pantry inventory, Food Rescue Challenges,
 * cooking history, and gamification rewards.
 *
 * Maintains shared challenge state across application screens.
 * Persistent database storage will be implemented separately.
 */

import { useSyncExternalStore } from 'react';

import type { Allergen } from '../types/pantry';

import type {
  FoodRescueChallenge,
  FoodRescueCompletion,
  FoodRescueCompletionResult,
  FoodRescueEligibility,
} from '../types/foodRescue';

import {
  cancelFoodRescueChallenge,
  createFoodRescueChallenge,
  evaluateFoodRescueEligibility,
  refreshFoodRescueChallenge,
  startFoodRescueChallenge,
} from '../services/foodRescue';

import {
  completeFoodRescueChallenge,
  getPreviouslyRescuedIds,
} from '../services/foodRescueCompletion';

import { gamificationStore } from './gamification';
import { pantryStore } from './pantry';

// Shared Food Rescue Challenge history.
let challenges: FoodRescueChallenge[] = [];

// Listeners notified whenever challenge state changes.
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
 * Returns the current challenge snapshot.
 */
function getSnapshot(): FoodRescueChallenge[] {
  return challenges;
}

/**
 * Updates challenge state and notifies subscribed screens.
 */
function setChallenges(updatedChallenges: FoodRescueChallenge[]): void {
  challenges = updatedChallenges;

  listeners.forEach((listener) => listener());
}

/**
 * Retrieves a challenge or throws an error if it does not exist.
 */
function requireChallenge(id: string): FoodRescueChallenge {
  const challenge = challenges.find((item) => item.id === id);

  if (!challenge) {
    throw new Error('Food Rescue Challenge not found.');
  }

  return challenge;
}

/**
 * Replaces an individual challenge in shared state.
 */
function updateChallenge(updatedChallenge: FoodRescueChallenge): void {
  setChallenges(
    challenges.map((challenge) =>
      challenge.id === updatedChallenge.id ? updatedChallenge : challenge,
    ),
  );
}

/**
 * Shared Food Rescue store.
 *
 * Consumers should treat returned challenge data as read-only.
 */
export const foodRescueStore = {
  /**
   * Retrieves all Food Rescue Challenges.
   */
  getChallenges(): FoodRescueChallenge[] {
    return challenges;
  },

  /**
   * Retrieves an individual challenge by ID.
   */
  getChallenge(id: string): FoodRescueChallenge | undefined {
    return challenges.find((challenge) => challenge.id === id);
  },

  /**
   * Retrieves completed Food Rescue Challenges.
   */
  getCompletedChallenges(): FoodRescueChallenge[] {
    return challenges.filter((challenge) => challenge.status === 'completed');
  },

  /**
   * Retrieves the current available or in-progress challenge.
   *
   * Expired challenges are not considered active.
   */
  getActiveChallenge(now: Date = new Date()): FoodRescueChallenge | undefined {
    return challenges
      .map((challenge) => refreshFoodRescueChallenge(challenge, now))
      .find((challenge) => challenge.status === 'available' || challenge.status === 'in-progress');
  },

  /**
   * Retrieves all previously rescued pantry ingredient IDs.
   */
  getRescuedIngredientIds(): string[] {
    return getPreviouslyRescuedIds(challenges);
  },

  /**
   * Evaluates the current pantry for Food Rescue eligibility.
   */
  getEligibility(userAllergies: Allergen[], now: Date = new Date()): FoodRescueEligibility {
    return evaluateFoodRescueEligibility(
      pantryStore.getItems(),
      userAllergies,
      undefined,
      now,
      getPreviouslyRescuedIds(challenges),
    );
  },

  /**
   * Creates a challenge using the current pantry inventory.
   *
   * Only one active challenge is allowed at a time.
   */
  createChallenge(userAllergies: Allergen[], now: Date = new Date()): FoodRescueChallenge {
    const refreshedChallenges = challenges.map((challenge) =>
      refreshFoodRescueChallenge(challenge, now),
    );

    const activeChallenge = refreshedChallenges.find(
      (challenge) => challenge.status === 'available' || challenge.status === 'in-progress',
    );

    if (activeChallenge) {
      throw new Error('An active Food Rescue Challenge already exists.');
    }

    const challenge = createFoodRescueChallenge(
      pantryStore.getItems(),
      userAllergies,
      undefined,
      now,
      getPreviouslyRescuedIds(refreshedChallenges),
    );

    setChallenges([...refreshedChallenges, challenge]);

    return challenge;
  },

  /**
   * Starts an available challenge.
   */
  startChallenge(id: string, now: Date = new Date()): FoodRescueChallenge {
    const challenge = requireChallenge(id);

    const updatedChallenge = startFoodRescueChallenge(challenge, now);

    updateChallenge(updatedChallenge);

    return updatedChallenge;
  },

  /**
   * Cancels an available or in-progress challenge.
   */
  cancelChallenge(id: string, now: Date = new Date()): FoodRescueChallenge {
    const challenge = requireChallenge(id);

    const updatedChallenge = cancelFoodRescueChallenge(challenge, now);

    updateChallenge(updatedChallenge);

    return updatedChallenge;
  },

  /**
   * Completes a challenge and updates gamification rewards.
   *
   * Validation must succeed before shared state is updated.
   */
  completeChallenge(
    completion: FoodRescueCompletion,
    userAllergies: Allergen[],
    now: Date = new Date(),
  ): FoodRescueCompletionResult {
    const challenge = requireChallenge(completion.challengeId);

    const { state, result } = completeFoodRescueChallenge(
      challenge,
      completion,
      pantryStore.getItems(),
      userAllergies,
      gamificationStore.getState(),
      challenges,
      now,
    );

    // Save the completed challenge and its rewards.
    updateChallenge(result.challenge);
    gamificationStore.replaceState(state);

    return result;
  },

  /**
   * Refreshes challenge statuses using their deadlines.
   */
  refreshChallenges(now: Date = new Date()): void {
    setChallenges(challenges.map((challenge) => refreshFoodRescueChallenge(challenge, now)));
  },

  /**
   * Loads previously saved challenge history.
   *
   * External data must be validated before being loaded.
   */
  replaceChallenges(savedChallenges: FoodRescueChallenge[]): void {
    setChallenges(
      savedChallenges.map((challenge) => ({
        ...challenge,
        eligibleIngredients: challenge.eligibleIngredients.map((ingredient) => ({ ...ingredient })),
        rescuedIngredientIds: [...challenge.rescuedIngredientIds],
      })),
    );
  },

  /**
   * Clears local challenge history when resetting
   * application state or switching accounts.
   */
  reset(): void {
    setChallenges([]);
  },
};

/**
 * React hook that subscribes screens to Food Rescue updates.
 */
export function useFoodRescue(): FoodRescueChallenge[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
