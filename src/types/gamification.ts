/**
 * Shelf Help - Gamification Data Models
 *
 * Defines shared types for cooking achievements, experience
 * points, skill progression, cooking history, and rewards.
 */

// Achievement categories used to organize cooking milestones.
export type AchievementCategory = 'cooking' | 'food-rescue' | 'skill' | 'exploration';

// Current progress toward an achievement.
export type AchievementStatus = 'locked' | 'in-progress' | 'earned';

// Supported cooking techniques.
export type CookingTechnique =
  | 'chopping'
  | 'sauteing'
  | 'boiling'
  | 'baking'
  | 'roasting'
  | 'grilling'
  | 'steaming'
  | 'seasoning'
  | 'sauce-making'
  | 'deglazing';

// Titles earned through cooking experience.
export type CookingTitle =
  'Kitchen Beginner' | 'Home Cook' | 'Confident Cook' | 'Kitchen Expert' | 'Master Chef';

// Statistics that can contribute toward achievements.
export type AchievementMetric =
  | 'mealsCooked'
  | 'uniqueRecipesCooked'
  | 'foodRescueChallengesCompleted'
  | 'ingredientsRescued'
  | 'pantryOnlyMeals'
  | 'techniquesPracticed'
  | 'uniqueSpicesUsed';

/**
 * Defines an achievement and its completion requirements.
 */
export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  metric: AchievementMetric;
  target: number;
  xpReward: number;
}

/**
 * Represents a user's progress toward an achievement.
 */
export interface AchievementProgress {
  achievementId: string;
  progress: number;
  status: AchievementStatus;
  earnedAt: string | null;
}

/**
 * Tracks cumulative cooking activity.
 */
export interface CookingStats {
  mealsCooked: number;
  uniqueRecipesCooked: number;
  foodRescueChallengesCompleted: number;
  ingredientsRescued: number;
  pantryOnlyMeals: number;
  techniquesPracticed: number;
  uniqueSpicesUsed: number;
}

/**
 * Records a completed cooking session.
 *
 * Each session has a unique ID to prevent duplicate rewards.
 * Ingredient and recipe IDs connect cooking history to
 * other application features.
 */
export interface CookingSession {
  id: string;
  recipeId: string;
  recipeName: string;
  completedAt: string;
  ingredientsUsed: string[];
  techniquesUsed: CookingTechnique[];
  spicesUsed: string[];
  pantryOnly: boolean;
  foodRescueChallengeId?: string;
}

/**
 * Defines an experience-based cooking level.
 */
export interface CookingLevel {
  level: number;
  title: CookingTitle;
  requiredXP: number;
}

/**
 * Information displayed on the cooking progression screen.
 */
export interface SkillProgress {
  currentLevel: CookingLevel;
  nextLevel: CookingLevel | null;
  totalXP: number;
  currentLevelXP: number;
  xpToNextLevel: number;
  progressPercentage: number;
}

/**
 * Stores the user's overall gamification progress.
 */
export interface GamificationState {
  totalXP: number;
  stats: CookingStats;
  achievements: AchievementProgress[];
  cookingHistory: CookingSession[];
  practicedTechniques: CookingTechnique[];
  usedSpices: string[];
  completedFoodRescueChallengeIds: string[];
}

/**
 * Summarizes rewards earned after completing an activity.
 */
export interface RewardResult {
  xpEarned: number;
  newlyEarnedAchievements: AchievementDefinition[];
  leveledUp: boolean;
  previousLevel: CookingLevel;
  currentLevel: CookingLevel;
}
