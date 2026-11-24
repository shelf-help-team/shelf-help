/**
 * Shelf Help - Gamification Service
 *
 * Manages cooking achievements, experience points,
 * cooking levels, and completed cooking sessions.
 *
 * This service is independent of the frontend and database.
 */

import type {
  AchievementDefinition,
  AchievementProgress,
  CookingLevel,
  CookingSession,
  CookingStats,
  GamificationState,
  RewardResult,
  SkillProgress,
} from '../types/gamification';

// XP rewards for cooking activities.
export const XP_REWARDS = {
  newRecipe: 20,
  repeatedRecipe: 5,
  newTechnique: 10,
  foodRescue: 25,
};

// Cooking levels and their cumulative XP requirements.
export const COOKING_LEVELS: CookingLevel[] = [
  { level: 1, title: 'Kitchen Beginner', requiredXP: 0 },
  { level: 2, title: 'Home Cook', requiredXP: 100 },
  { level: 3, title: 'Confident Cook', requiredXP: 250 },
  { level: 4, title: 'Kitchen Expert', requiredXP: 500 },
  { level: 5, title: 'Master Chef', requiredXP: 1000 },
];

// Available cooking achievements.
export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-plate',
    name: 'First Plate',
    description: 'Cook your first meal.',
    category: 'cooking',
    metric: 'mealsCooked',
    target: 1,
    xpReward: 10,
  },
  {
    id: 'recipe-explorer',
    name: 'Recipe Explorer',
    description: 'Cook 10 different recipes.',
    category: 'exploration',
    metric: 'uniqueRecipesCooked',
    target: 10,
    xpReward: 50,
  },
  {
    id: 'waste-warrior',
    name: 'Waste Warrior',
    description: 'Complete 5 Food Rescue Challenges.',
    category: 'food-rescue',
    metric: 'foodRescueChallengesCompleted',
    target: 5,
    xpReward: 50,
  },
  {
    id: 'pantry-pro',
    name: 'Pantry Pro',
    description: 'Cook 5 meals using only pantry ingredients.',
    category: 'cooking',
    metric: 'pantryOnlyMeals',
    target: 5,
    xpReward: 40,
  },
  {
    id: 'skill-builder',
    name: 'Skill Builder',
    description: 'Practice 5 different cooking techniques.',
    category: 'skill',
    metric: 'techniquesPracticed',
    target: 5,
    xpReward: 50,
  },
  {
    id: 'spice-explorer',
    name: 'Spice Explorer',
    description: 'Cook with 20 different spices.',
    category: 'exploration',
    metric: 'uniqueSpicesUsed',
    target: 20,
    xpReward: 75,
  },
  {
    id: 'food-rescue-hero',
    name: 'Food Rescue Hero',
    description: 'Rescue 20 pantry ingredient entries.',
    category: 'food-rescue',
    metric: 'ingredientsRescued',
    target: 20,
    xpReward: 100,
  },
];

/**
 * Creates an empty set of cooking statistics.
 */
export function createCookingStats(): CookingStats {
  return {
    mealsCooked: 0,
    uniqueRecipesCooked: 0,
    foodRescueChallengesCompleted: 0,
    ingredientsRescued: 0,
    pantryOnlyMeals: 0,
    techniquesPracticed: 0,
    uniqueSpicesUsed: 0,
  };
}

/**
 * Initializes gamification progress for a new user.
 */
export function createGamificationState(): GamificationState {
  return {
    totalXP: 0,
    stats: createCookingStats(),
    achievements: ACHIEVEMENTS.map((achievement) => ({
      achievementId: achievement.id,
      progress: 0,
      status: 'locked',
      earnedAt: null,
    })),
    cookingHistory: [],
    practicedTechniques: [],
    usedSpices: [],
    completedFoodRescueChallengeIds: [],
  };
}

/**
 * Determines the user's current cooking level.
 */
export function getCookingLevel(totalXP: number): CookingLevel {
  // XP must be a finite, non-negative number.
  if (!Number.isFinite(totalXP) || totalXP < 0) {
    throw new Error('XP must be a finite, non-negative number.');
  }

  let currentLevel = COOKING_LEVELS[0];

  for (const level of COOKING_LEVELS) {
    if (totalXP >= level.requiredXP) {
      currentLevel = level;
    }
  }

  return currentLevel;
}

/**
 * Calculates the information needed for the skill
 * progression screen and its XP progress bar.
 */
export function getSkillProgress(totalXP: number): SkillProgress {
  const currentLevel = getCookingLevel(totalXP);

  const nextLevel = COOKING_LEVELS.find((level) => level.level === currentLevel.level + 1) ?? null;

  const currentLevelXP = totalXP - currentLevel.requiredXP;

  if (!nextLevel) {
    return {
      currentLevel,
      nextLevel: null,
      totalXP,
      currentLevelXP,
      xpToNextLevel: 0,
      progressPercentage: 100,
    };
  }

  const requiredXP = nextLevel.requiredXP - currentLevel.requiredXP;

  return {
    currentLevel,
    nextLevel,
    totalXP,
    currentLevelXP,
    xpToNextLevel: nextLevel.requiredXP - totalXP,
    progressPercentage: Math.min(100, Math.max(0, (currentLevelXP / requiredXP) * 100)),
  };
}

/**
 * Updates achievement progress using cooking statistics.
 * Previously earned achievements retain their original dates.
 */
export function updateAchievementProgress(
  stats: CookingStats,
  existingProgress: AchievementProgress[],
): AchievementProgress[] {
  return ACHIEVEMENTS.map((achievement) => {
    const previous = existingProgress.find((item) => item.achievementId === achievement.id);

    if (previous?.status === 'earned') {
      return previous;
    }

    const progress = Math.min(stats[achievement.metric], achievement.target);

    const earned = progress >= achievement.target;

    return {
      achievementId: achievement.id,
      progress,
      status: earned ? 'earned' : progress > 0 ? 'in-progress' : 'locked',
      earnedAt: earned ? new Date().toISOString() : null,
    };
  });
}

/**
 * Records a completed cooking session and calculates rewards.
 *
 * Duplicate session IDs are rejected to prevent accidental
 * duplicate rewards.
 *
 * Food Rescue rewards are handled separately by the
 * Food Rescue service after eligibility validation.
 */
export function recordCookingSession(
  state: GamificationState,
  session: CookingSession,
  now: Date = new Date(),
): {
  state: GamificationState;
  rewards: RewardResult;
} {
  if (!session.id.trim() || !session.recipeId.trim()) {
    throw new Error('Session ID and recipe ID are required.');
  }

  if (!session.recipeName.trim()) {
    throw new Error('Recipe name is required.');
  }

  // Validate the reference time used for session validation.
  if (!Number.isFinite(now.getTime())) {
    throw new Error('Invalid reference date.');
  }

  const completedAt = Date.parse(session.completedAt);

  // Reject invalid cooking completion dates.
  if (!Number.isFinite(completedAt)) {
    throw new Error('Invalid cooking completion date.');
  }

  // Prevent rewards for cooking sessions that have not occurred.
  if (completedAt > now.getTime()) {
    throw new Error('Cooking completion date cannot be in the future.');
  }

  const duplicateSession = state.cookingHistory.some((item) => item.id === session.id);

  if (duplicateSession) {
    throw new Error('This cooking session has already been recorded.');
  }

  const previousLevel = getCookingLevel(state.totalXP);

  // Determine whether this recipe has been cooked before.
  const isNewRecipe = !state.cookingHistory.some((item) => item.recipeId === session.recipeId);

  let xpEarned = isNewRecipe ? XP_REWARDS.newRecipe : XP_REWARDS.repeatedRecipe;

  // Only award technique XP for newly practiced techniques.
  const practicedTechniques = [
    ...new Set([...state.practicedTechniques, ...session.techniquesUsed]),
  ];

  const newTechniqueCount = practicedTechniques.length - state.practicedTechniques.length;

  xpEarned += newTechniqueCount * XP_REWARDS.newTechnique;

  // Normalize spice names to avoid duplicate entries.
  const usedSpices = [
    ...new Set([
      ...state.usedSpices,
      ...session.spicesUsed.map((spice) => spice.trim().toLowerCase()).filter(Boolean),
    ]),
  ];

  const stats: CookingStats = {
    ...state.stats,
    mealsCooked: state.stats.mealsCooked + 1,
    uniqueRecipesCooked: state.stats.uniqueRecipesCooked + (isNewRecipe ? 1 : 0),
    pantryOnlyMeals: state.stats.pantryOnlyMeals + (session.pantryOnly ? 1 : 0),
    techniquesPracticed: practicedTechniques.length,
    uniqueSpicesUsed: usedSpices.length,
  };

  const achievements = updateAchievementProgress(stats, state.achievements);

  // Identify achievements earned during this session.
  const newlyEarnedAchievements = ACHIEVEMENTS.filter((definition) => {
    const previous = state.achievements.find((item) => item.achievementId === definition.id);

    const current = achievements.find((item) => item.achievementId === definition.id);

    return previous?.status !== 'earned' && current?.status === 'earned';
  });

  // Award each achievement bonus only once.
  for (const achievement of newlyEarnedAchievements) {
    xpEarned += achievement.xpReward;
  }

  const totalXP = state.totalXP + xpEarned;
  const currentLevel = getCookingLevel(totalXP);

  const updatedState: GamificationState = {
    ...state,
    totalXP,
    stats,
    achievements,
    cookingHistory: [
      ...state.cookingHistory,
      {
        ...session,
        ingredientsUsed: [...session.ingredientsUsed],
        techniquesUsed: [...session.techniquesUsed],
        spicesUsed: [...session.spicesUsed],
      },
    ],
    practicedTechniques,
    usedSpices,
  };

  return {
    state: updatedState,
    rewards: {
      xpEarned,
      newlyEarnedAchievements,
      leveledUp: currentLevel.level > previousLevel.level,
      previousLevel,
      currentLevel,
    },
  };
}
