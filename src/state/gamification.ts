/**
 * Shelf Help - Gamification State Management
 *
 * Maintains shared cooking statistics, achievements,
 * experience points, and cooking history across screens.
 *
 * Currently uses in-memory storage until persistent
 * database storage is implemented.
 */

import { useSyncExternalStore } from 'react';

import type {
  AchievementProgress,
  CookingSession,
  CookingStats,
  GamificationState,
  RewardResult,
  SkillProgress,
} from '../types/gamification';

import {
  createGamificationState,
  getSkillProgress,
  recordCookingSession,
} from '../services/gamification';

// Current shared gamification state.
let gamificationState = createGamificationState();

// Listeners notified whenever gamification progress changes.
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
 * Returns the current gamification snapshot.
 */
function getSnapshot(): GamificationState {
  return gamificationState;
}

/**
 * Updates the shared state and notifies subscribed screens.
 */
function setState(state: GamificationState): void {
  gamificationState = state;

  listeners.forEach((listener) => listener());
}

/**
 * Shared gamification store.
 *
 * Provides a consistent interface for screens and services
 * to retrieve and update cooking progress.
 *
 * Consumers should treat returned data as read-only.
 */
export const gamificationStore = {
  /**
   * Retrieves the user's complete gamification state.
   */
  getState(): GamificationState {
    return gamificationState;
  },

  /**
   * Retrieves cumulative cooking statistics.
   */
  getStats(): CookingStats {
    return gamificationState.stats;
  },

  /**
   * Retrieves progress toward all cooking achievements.
   */
  getAchievements(): AchievementProgress[] {
    return gamificationState.achievements;
  },

  /**
   * Retrieves only earned achievements.
   */
  getEarnedAchievements(): AchievementProgress[] {
    return gamificationState.achievements.filter((achievement) => achievement.status === 'earned');
  },

  /**
   * Retrieves the user's completed cooking sessions.
   */
  getCookingHistory(): CookingSession[] {
    return gamificationState.cookingHistory;
  },

  /**
   * Retrieves the user's current experience points.
   */
  getTotalXP(): number {
    return gamificationState.totalXP;
  },

  /**
   * Calculates current cooking level and progress
   * toward the next level.
   */
  getSkillProgress(): SkillProgress {
    return getSkillProgress(gamificationState.totalXP);
  },

  /**
   * Records a completed cooking session, updates progress,
   * and returns any rewards earned during the session.
   */
  completeCookingSession(session: CookingSession, now: Date = new Date()): RewardResult {
    const result = recordCookingSession(gamificationState, session, now);

    setState(result.state);

    return result.rewards;
  },

  /**
   * Replaces the current state with previously loaded data.
   *
   * Future database integration must validate external
   * records before passing them to this operation.
   */
  replaceState(state: GamificationState): void {
    setState({
      ...state,
      stats: { ...state.stats },
      achievements: state.achievements.map((achievement) => ({
        ...achievement,
      })),
      cookingHistory: state.cookingHistory.map((session) => ({
        ...session,
        ingredientsUsed: [...session.ingredientsUsed],
        techniquesUsed: [...session.techniquesUsed],
        spicesUsed: [...session.spicesUsed],
      })),
      practicedTechniques: [...state.practicedTechniques],
      usedSpices: [...state.usedSpices],
      completedFoodRescueChallengeIds: [...state.completedFoodRescueChallengeIds],
    });
  },

  /**
   * Resets local gamification progress.
   * Useful when signing out or switching accounts.
   */
  reset(): void {
    setState(createGamificationState());
  },
};

/**
 * React hook that subscribes screens to gamification updates.
 */
export function useGamification(): GamificationState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * React hook that provides current cooking skill progression.
 *
 * Automatically recalculates progress when XP changes.
 */
export function useSkillProgress(): SkillProgress {
  const state = useGamification();

  return getSkillProgress(state.totalXP);
}
