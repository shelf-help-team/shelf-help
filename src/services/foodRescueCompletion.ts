/**
 * Shelf Help - Food Rescue Completion Service
 *
 * Validates completed Food Rescue Challenges and connects
 * successful completions to the gamification system.
 *
 * Safety confirmations are self-reported and do not
 * independently establish that food is safe to consume.
 */

import type { Allergen, PantryItem } from '../types/pantry';

import type {
  FoodRescueChallenge,
  FoodRescueCompletion,
  FoodRescueCompletionResult,
} from '../types/foodRescue';

import type { CookingStats, GamificationState } from '../types/gamification';

import { ACHIEVEMENTS, getCookingLevel, updateAchievementProgress } from './gamification';

import { evaluateFoodRescueEligibility, refreshFoodRescueChallenge } from './foodRescue';

/**
 * Retrieves ingredient IDs from previously completed
 * Food Rescue Challenges.
 */
export function getPreviouslyRescuedIds(challenges: FoodRescueChallenge[]): string[] {
  return [
    ...new Set(
      challenges
        .filter((challenge) => challenge.status === 'completed')
        .flatMap((challenge) => challenge.rescuedIngredientIds),
    ),
  ];
}

/**
 * Validates the user's required safety confirmations.
 */
function validateSafetyConfirmation(completion: FoodRescueCompletion): void {
  const confirmation = completion.safetyConfirmation;

  if (
    confirmation.freshnessChecked !== true ||
    confirmation.storageChecked !== true ||
    confirmation.allergensChecked !== true
  ) {
    throw new Error('All food safety confirmations must be completed.');
  }
}

/**
 * Completes a Food Rescue Challenge and calculates rewards.
 *
 * Returns updated challenge and gamification data without
 * modifying the original objects.
 */
export function completeFoodRescueChallenge(
  challenge: FoodRescueChallenge,
  completion: FoodRescueCompletion,
  pantryItems: PantryItem[],
  userAllergies: Allergen[],
  gamificationState: GamificationState,
  challengeHistory: FoodRescueChallenge[],
  now: Date = new Date(),
): {
  state: GamificationState;
  result: FoodRescueCompletionResult;
} {
  if (!Number.isFinite(now.getTime())) {
    throw new Error('Invalid completion date.');
  }

  if (completion.challengeId !== challenge.id) {
    throw new Error('Challenge ID does not match.');
  }

  const refreshed = refreshFoodRescueChallenge(challenge, now);

  // Only active challenges can be completed.
  if (refreshed.status !== 'in-progress') {
    throw new Error('This challenge is not currently in progress.');
  }

  // Prevent duplicate challenge rewards.
  if (
    gamificationState.completedFoodRescueChallengeIds.includes(challenge.id) ||
    challengeHistory.some((item) => item.id === challenge.id && item.status === 'completed')
  ) {
    throw new Error('This challenge has already been completed.');
  }

  validateSafetyConfirmation(completion);

  // Find the cooking session associated with the challenge.
  const session = gamificationState.cookingHistory.find(
    (item) => item.id === completion.cookingSessionId,
  );

  if (!session) {
    throw new Error('Cooking session not found.');
  }

  if (session.foodRescueChallengeId !== challenge.id) {
    throw new Error('Cooking session is not associated with this challenge.');
  }

  const sessionTime = Date.parse(session.completedAt);
  const challengeStart = Date.parse(challenge.createdAt);
  const challengeDeadline = Date.parse(challenge.expiresAt);

  if (
    !Number.isFinite(sessionTime) ||
    !Number.isFinite(challengeStart) ||
    !Number.isFinite(challengeDeadline) ||
    sessionTime < challengeStart ||
    sessionTime >= challengeDeadline ||
    sessionTime > now.getTime()
  ) {
    throw new Error('Cooking session occurred outside the challenge window.');
  }

  // Remove duplicate ingredient IDs.
  const rescuedIds = [...new Set(completion.rescuedIngredientIds)];

  if (rescuedIds.length < challenge.minimumIngredients) {
    throw new Error(
      `Use at least ${challenge.minimumIngredients} ` +
        'eligible ingredients to complete this challenge.',
    );
  }

  const originalEligibleIds = new Set(
    challenge.eligibleIngredients.map((ingredient) => ingredient.pantryItemId),
  );

  const previouslyRescuedIds = getPreviouslyRescuedIds(challengeHistory);

  // Recheck eligibility using the current pantry and
  // the user's current allergy preferences.
  const currentEligibility = evaluateFoodRescueEligibility(
    pantryItems,
    userAllergies,
    {
      minimumIngredients: challenge.minimumIngredients,
      expirationWindowDays: challenge.expirationWindowDays,
      xpReward: challenge.xpReward,
    },
    now,
    previouslyRescuedIds,
  );

  const currentEligibleIds = new Set(
    currentEligibility.eligibleIngredients.map((ingredient) => ingredient.pantryItemId),
  );

  for (const id of rescuedIds) {
    if (!originalEligibleIds.has(id)) {
      throw new Error('An ingredient was not part of the original challenge.');
    }

    if (!currentEligibleIds.has(id)) {
      throw new Error('An ingredient is no longer eligible for rescue.');
    }

    if (!session.ingredientsUsed.includes(id)) {
      throw new Error('A rescued ingredient was not used in the cooking session.');
    }
  }

  // Update cumulative Food Rescue statistics.
  const stats: CookingStats = {
    ...gamificationState.stats,
    foodRescueChallengesCompleted: gamificationState.stats.foodRescueChallengesCompleted + 1,
    ingredientsRescued: gamificationState.stats.ingredientsRescued + rescuedIds.length,
  };

  const achievements = updateAchievementProgress(stats, gamificationState.achievements);

  // Identify achievements earned by this completion.
  const newlyEarnedAchievements = ACHIEVEMENTS.filter((definition) => {
    const previous = gamificationState.achievements.find(
      (item) => item.achievementId === definition.id,
    );

    const current = achievements.find((item) => item.achievementId === definition.id);

    return previous?.status !== 'earned' && current?.status === 'earned';
  });

  // Award challenge XP and newly earned milestone bonuses.
  let xpEarned = challenge.xpReward;

  for (const achievement of newlyEarnedAchievements) {
    xpEarned += achievement.xpReward;
  }

  const previousLevel = getCookingLevel(gamificationState.totalXP);

  const totalXP = gamificationState.totalXP + xpEarned;
  const currentLevel = getCookingLevel(totalXP);

  const completedChallenge: FoodRescueChallenge = {
    ...refreshed,
    status: 'completed',
    completedAt: now.toISOString(),
    rescuedIngredientIds: rescuedIds,
  };

  const updatedState: GamificationState = {
    ...gamificationState,
    totalXP,
    stats,
    achievements,
    completedFoodRescueChallengeIds: [
      ...gamificationState.completedFoodRescueChallengeIds,
      challenge.id,
    ],
  };

  return {
    state: updatedState,
    result: {
      challenge: completedChallenge,
      ingredientsRescued: rescuedIds.length,
      rewards: {
        xpEarned,
        newlyEarnedAchievements,
        leveledUp: currentLevel.level > previousLevel.level,
        previousLevel,
        currentLevel,
      },
    },
  };
}
