/**
 * Shelf Help - Gamification Service Tests
 *
 * Verifies cooking statistics, experience points,
 * cooking levels, achievements, session validation,
 * and duplicate reward prevention.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  XP_REWARDS,
  COOKING_LEVELS,
  ACHIEVEMENTS,
  createCookingStats,
  createGamificationState,
  getCookingLevel,
  getSkillProgress,
  updateAchievementProgress,
  recordCookingSession: recordCookingSessionService,
} = require('../.test-build/services/gamification.js');

// Fixed reference time for repeatable cooking session tests.
const referenceTime = new Date('2026-11-24T18:00:00.000Z');

// Uses a controlled clock instead of the actual system time.
function recordCookingSession(state, session, now = referenceTime) {
  return recordCookingSessionService(state, session, now);
}

// Creates a sample completed cooking session.
function makeSession(overrides = {}) {
  return {
    id: 'session-1',
    recipeId: 'recipe-1',
    recipeName: 'Spinach Omelet',
    completedAt: '2026-11-24T12:00:00.000Z',
    ingredientsUsed: ['ingredient-1', 'ingredient-2'],
    techniquesUsed: [],
    spicesUsed: [],
    pantryOnly: false,
    ...overrides,
  };
}

// Retrieves progress for an individual achievement.
function findAchievement(state, id) {
  return state.achievements.find((achievement) => achievement.achievementId === id);
}

// Initial state and configuration.

test('initializes all cooking statistics to zero', () => {
  assert.deepEqual(createCookingStats(), {
    mealsCooked: 0,
    uniqueRecipesCooked: 0,
    foodRescueChallengesCompleted: 0,
    ingredientsRescued: 0,
    pantryOnlyMeals: 0,
    techniquesPracticed: 0,
    uniqueSpicesUsed: 0,
  });
});

test('initializes a new user with zero XP', () => {
  const state = createGamificationState();

  assert.equal(state.totalXP, 0);
  assert.deepEqual(state.cookingHistory, []);
  assert.deepEqual(state.practicedTechniques, []);
  assert.deepEqual(state.usedSpices, []);
  assert.deepEqual(state.completedFoodRescueChallengeIds, []);
});

test('initializes all seven achievements as locked', () => {
  const state = createGamificationState();

  assert.equal(ACHIEVEMENTS.length, 7);
  assert.equal(state.achievements.length, 7);

  for (const achievement of state.achievements) {
    assert.equal(achievement.status, 'locked');
    assert.equal(achievement.progress, 0);
    assert.equal(achievement.earnedAt, null);
  }
});

test('creates independent gamification states', () => {
  const first = createGamificationState();
  const second = createGamificationState();

  first.stats.mealsCooked = 5;
  first.achievements[0].progress = 1;

  assert.equal(second.stats.mealsCooked, 0);
  assert.equal(second.achievements[0].progress, 0);
});

test('defines five cooking levels with increasing thresholds', () => {
  assert.equal(COOKING_LEVELS.length, 5);

  assert.deepEqual(
    COOKING_LEVELS.map((level) => level.requiredXP),
    [0, 100, 250, 500, 1000],
  );
});

test('defines the expected activity XP rewards', () => {
  assert.deepEqual(XP_REWARDS, {
    newRecipe: 20,
    repeatedRecipe: 5,
    newTechnique: 10,
    foodRescue: 25,
  });
});

test('uses unique achievement IDs', () => {
  const ids = ACHIEVEMENTS.map((achievement) => achievement.id);

  assert.equal(new Set(ids).size, ids.length);
});

// Cooking levels and skill progression.

test('starts new users at Kitchen Beginner', () => {
  const level = getCookingLevel(0);

  assert.equal(level.level, 1);
  assert.equal(level.title, 'Kitchen Beginner');
});

test('handles cooking level boundaries correctly', () => {
  const cases = [
    [0, 1],
    [99, 1],
    [100, 2],
    [249, 2],
    [250, 3],
    [499, 3],
    [500, 4],
    [999, 4],
    [1000, 5],
    [2000, 5],
  ];

  for (const [xp, expectedLevel] of cases) {
    assert.equal(getCookingLevel(xp).level, expectedLevel);
  }
});

test('calculates initial skill progression', () => {
  const progress = getSkillProgress(0);

  assert.equal(progress.currentLevel.level, 1);
  assert.equal(progress.nextLevel.level, 2);
  assert.equal(progress.currentLevelXP, 0);
  assert.equal(progress.xpToNextLevel, 100);
  assert.equal(progress.progressPercentage, 0);
});

test('calculates progress halfway through the first level', () => {
  const progress = getSkillProgress(50);

  assert.equal(progress.progressPercentage, 50);
  assert.equal(progress.xpToNextLevel, 50);
});

test('resets level progress at a new level threshold', () => {
  const progress = getSkillProgress(100);

  assert.equal(progress.currentLevel.level, 2);
  assert.equal(progress.currentLevelXP, 0);
  assert.equal(progress.progressPercentage, 0);
  assert.equal(progress.xpToNextLevel, 150);
});

test('calculates progress using the current level XP range', () => {
  const progress = getSkillProgress(175);

  assert.equal(progress.currentLevel.level, 2);
  assert.equal(progress.currentLevelXP, 75);
  assert.equal(progress.xpToNextLevel, 75);
  assert.equal(progress.progressPercentage, 50);
});

test('reports complete progression at the maximum level', () => {
  const progress = getSkillProgress(1000);

  assert.equal(progress.currentLevel.level, 5);
  assert.equal(progress.nextLevel, null);
  assert.equal(progress.xpToNextLevel, 0);
  assert.equal(progress.progressPercentage, 100);
});

test('maintains maximum level after exceeding its threshold', () => {
  const progress = getSkillProgress(1500);

  assert.equal(progress.currentLevel.level, 5);
  assert.equal(progress.totalXP, 1500);
  assert.equal(progress.progressPercentage, 100);
});

// Cooking sessions and XP rewards.

test('awards new recipe XP and the First Plate bonus', () => {
  const result = recordCookingSession(createGamificationState(), makeSession());

  assert.equal(result.rewards.xpEarned, 30);
  assert.equal(result.state.totalXP, 30);
  assert.equal(result.state.stats.mealsCooked, 1);
  assert.equal(result.state.stats.uniqueRecipesCooked, 1);
});

test('awards only repeated recipe XP for a repeated recipe', () => {
  const first = recordCookingSession(createGamificationState(), makeSession());

  const second = recordCookingSession(first.state, makeSession({ id: 'session-2' }));

  assert.equal(second.rewards.xpEarned, 5);
  assert.equal(second.state.totalXP, 35);
  assert.equal(second.state.stats.mealsCooked, 2);
  assert.equal(second.state.stats.uniqueRecipesCooked, 1);
});

test('awards new recipe XP for a different recipe', () => {
  const first = recordCookingSession(createGamificationState(), makeSession());

  const second = recordCookingSession(
    first.state,
    makeSession({
      id: 'session-2',
      recipeId: 'recipe-2',
      recipeName: 'Vegetable Soup',
    }),
  );

  assert.equal(second.rewards.xpEarned, 20);
  assert.equal(second.state.stats.uniqueRecipesCooked, 2);
});

test('awards XP for newly practiced cooking techniques', () => {
  const result = recordCookingSession(
    createGamificationState(),
    makeSession({
      techniquesUsed: ['chopping', 'seasoning'],
    }),
  );

  assert.equal(result.rewards.xpEarned, 50);
  assert.equal(result.state.stats.techniquesPracticed, 2);
});

test('does not award technique XP twice', () => {
  const first = recordCookingSession(
    createGamificationState(),
    makeSession({
      techniquesUsed: ['chopping'],
    }),
  );

  const second = recordCookingSession(
    first.state,
    makeSession({
      id: 'session-2',
      techniquesUsed: ['chopping'],
    }),
  );

  assert.equal(second.rewards.xpEarned, 5);
  assert.equal(second.state.stats.techniquesPracticed, 1);
});

test('does not count duplicate techniques within one session', () => {
  const result = recordCookingSession(
    createGamificationState(),
    makeSession({
      techniquesUsed: ['chopping', 'chopping'],
    }),
  );

  assert.equal(result.rewards.xpEarned, 40);
  assert.deepEqual(result.state.practicedTechniques, ['chopping']);
});

test('normalizes spice names and removes duplicate entries', () => {
  const result = recordCookingSession(
    createGamificationState(),
    makeSession({
      spicesUsed: [' Paprika ', 'paprika', 'CUMIN', '', '   '],
    }),
  );

  assert.deepEqual(result.state.usedSpices, ['paprika', 'cumin']);

  assert.equal(result.state.stats.uniqueSpicesUsed, 2);
});

test('tracks unique spices across multiple cooking sessions', () => {
  const first = recordCookingSession(
    createGamificationState(),
    makeSession({
      spicesUsed: ['paprika'],
    }),
  );

  const second = recordCookingSession(
    first.state,
    makeSession({
      id: 'session-2',
      spicesUsed: ['PAPRIKA', 'cumin'],
    }),
  );

  assert.equal(second.state.stats.uniqueSpicesUsed, 2);
});

test('increments pantry-only meal statistics', () => {
  const result = recordCookingSession(createGamificationState(), makeSession({ pantryOnly: true }));

  assert.equal(result.state.stats.pantryOnlyMeals, 1);
});

test('does not count ordinary meals as pantry-only meals', () => {
  const result = recordCookingSession(
    createGamificationState(),
    makeSession({ pantryOnly: false }),
  );

  assert.equal(result.state.stats.pantryOnlyMeals, 0);
});

// Achievement progression.

test('unlocks First Plate after the first completed meal', () => {
  const result = recordCookingSession(createGamificationState(), makeSession());

  const achievement = findAchievement(result.state, 'first-plate');

  assert.equal(achievement.status, 'earned');
  assert.equal(achievement.progress, 1);
  assert.ok(achievement.earnedAt);

  assert.deepEqual(
    result.rewards.newlyEarnedAchievements.map((item) => item.id),
    ['first-plate'],
  );
});

test('does not award First Plate more than once', () => {
  const first = recordCookingSession(createGamificationState(), makeSession());

  const second = recordCookingSession(first.state, makeSession({ id: 'session-2' }));

  assert.deepEqual(second.rewards.newlyEarnedAchievements, []);
});

test('preserves the original achievement completion date', () => {
  const first = recordCookingSession(createGamificationState(), makeSession());

  const originalDate = findAchievement(first.state, 'first-plate').earnedAt;

  const second = recordCookingSession(first.state, makeSession({ id: 'session-2' }));

  assert.equal(findAchievement(second.state, 'first-plate').earnedAt, originalDate);
});

test('reports in-progress status for unfinished achievements', () => {
  const result = recordCookingSession(createGamificationState(), makeSession());

  const achievement = findAchievement(result.state, 'recipe-explorer');

  assert.equal(achievement.status, 'in-progress');
  assert.equal(achievement.progress, 1);
  assert.equal(achievement.earnedAt, null);
});

test('unlocks Recipe Explorer after ten unique recipes', () => {
  let state = createGamificationState();
  let result;

  for (let i = 1; i <= 10; i++) {
    result = recordCookingSession(
      state,
      makeSession({
        id: `session-${i}`,
        recipeId: `recipe-${i}`,
      }),
    );

    state = result.state;
  }

  assert.equal(state.stats.uniqueRecipesCooked, 10);
  assert.equal(findAchievement(state, 'recipe-explorer').status, 'earned');

  assert.equal(result.rewards.xpEarned, 70);
  assert.equal(state.totalXP, 260);
});

test('unlocks Pantry Pro after five pantry-only meals', () => {
  let state = createGamificationState();
  let result;

  for (let i = 1; i <= 5; i++) {
    result = recordCookingSession(
      state,
      makeSession({
        id: `session-${i}`,
        pantryOnly: true,
      }),
    );

    state = result.state;
  }

  assert.equal(state.stats.pantryOnlyMeals, 5);
  assert.equal(findAchievement(state, 'pantry-pro').status, 'earned');

  assert.equal(result.rewards.xpEarned, 45);
  assert.equal(state.totalXP, 90);
});

test('unlocks Skill Builder after five unique techniques', () => {
  const result = recordCookingSession(
    createGamificationState(),
    makeSession({
      techniquesUsed: ['chopping', 'sauteing', 'boiling', 'baking', 'seasoning'],
    }),
  );

  assert.equal(findAchievement(result.state, 'skill-builder').status, 'earned');

  assert.equal(result.rewards.xpEarned, 130);
});

test('unlocks Spice Explorer after twenty unique spices', () => {
  const spices = [
    'paprika',
    'cumin',
    'cinnamon',
    'nutmeg',
    'turmeric',
    'ginger',
    'coriander',
    'cardamom',
    'cloves',
    'allspice',
    'black pepper',
    'white pepper',
    'cayenne',
    'fennel',
    'mustard seed',
    'fenugreek',
    'sumac',
    'saffron',
    'star anise',
    'caraway',
  ];

  const result = recordCookingSession(
    createGamificationState(),
    makeSession({ spicesUsed: spices }),
  );

  assert.equal(result.state.stats.uniqueSpicesUsed, 20);
  assert.equal(findAchievement(result.state, 'spice-explorer').status, 'earned');

  assert.equal(result.rewards.xpEarned, 105);
});

test('caps achievement progress at its required target', () => {
  const state = createGamificationState();

  const progress = updateAchievementProgress(
    {
      ...state.stats,
      uniqueRecipesCooked: 15,
    },
    state.achievements,
  );

  const achievement = progress.find((item) => item.achievementId === 'recipe-explorer');

  assert.equal(achievement.progress, 10);
  assert.equal(achievement.status, 'earned');
});

test('preserves earned achievements when statistics decrease', () => {
  const first = recordCookingSession(createGamificationState(), makeSession());

  const progress = updateAchievementProgress(createCookingStats(), first.state.achievements);

  const achievement = progress.find((item) => item.achievementId === 'first-plate');

  assert.equal(achievement.status, 'earned');
  assert.equal(achievement.progress, 1);
});

test('does not award Food Rescue rewards from an ordinary session', () => {
  const result = recordCookingSession(
    createGamificationState(),
    makeSession({
      foodRescueChallengeId: 'rescue-1',
    }),
  );

  assert.equal(result.rewards.xpEarned, 30);
  assert.equal(result.state.stats.foodRescueChallengesCompleted, 0);
  assert.equal(result.state.stats.ingredientsRescued, 0);
  assert.deepEqual(result.state.completedFoodRescueChallengeIds, []);
});

// Level advancement.

test('reports a level increase when XP crosses a threshold', () => {
  const state = createGamificationState();
  state.totalXP = 90;

  const result = recordCookingSession(state, makeSession());

  assert.equal(result.state.totalXP, 120);
  assert.equal(result.rewards.leveledUp, true);
  assert.equal(result.rewards.previousLevel.level, 1);
  assert.equal(result.rewards.currentLevel.level, 2);
});

test('does not report a level increase below the threshold', () => {
  const result = recordCookingSession(createGamificationState(), makeSession());

  assert.equal(result.rewards.leveledUp, false);
  assert.equal(result.rewards.currentLevel.level, 1);
});

// Invalid input and duplicate prevention.

test('rejects duplicate cooking session IDs', () => {
  const first = recordCookingSession(createGamificationState(), makeSession());

  assert.throws(() => recordCookingSession(first.state, makeSession()), /already been recorded/);
});

test('rejects missing or blank session IDs', () => {
  for (const id of ['', '   ']) {
    assert.throws(
      () => recordCookingSession(createGamificationState(), makeSession({ id })),
      /Session ID and recipe ID are required/,
    );
  }
});

test('rejects missing or blank recipe IDs', () => {
  for (const recipeId of ['', '   ']) {
    assert.throws(
      () => recordCookingSession(createGamificationState(), makeSession({ recipeId })),
      /Session ID and recipe ID are required/,
    );
  }
});

test('rejects missing or blank recipe names', () => {
  for (const recipeName of ['', '   ']) {
    assert.throws(
      () => recordCookingSession(createGamificationState(), makeSession({ recipeName })),
      /Recipe name is required/,
    );
  }
});

test('rejects invalid cooking completion dates', () => {
  assert.throws(
    () =>
      recordCookingSession(
        createGamificationState(),
        makeSession({
          completedAt: 'invalid-date',
        }),
      ),
    /Invalid cooking completion date/,
  );
});

// State immutability.

test('does not modify the original gamification state', () => {
  const state = createGamificationState();
  const original = structuredClone(state);

  recordCookingSession(state, makeSession());

  assert.deepEqual(state, original);
});

test('does not modify state after a rejected duplicate session', () => {
  const first = recordCookingSession(createGamificationState(), makeSession());

  const original = structuredClone(first.state);

  assert.throws(() => recordCookingSession(first.state, makeSession()));

  assert.deepEqual(first.state, original);
});

test('stores independent copies of cooking session arrays', () => {
  const session = makeSession({
    techniquesUsed: ['chopping'],
    spicesUsed: ['paprika'],
  });

  const result = recordCookingSession(createGamificationState(), session);

  session.ingredientsUsed.push('ingredient-3');
  session.techniquesUsed.push('boiling');
  session.spicesUsed.push('cumin');

  const recorded = result.state.cookingHistory[0];

  assert.deepEqual(recorded.ingredientsUsed, ['ingredient-1', 'ingredient-2']);

  assert.deepEqual(recorded.techniquesUsed, ['chopping']);
  assert.deepEqual(recorded.spicesUsed, ['paprika']);
});

// Invalid XP validation tests.

test('rejects negative XP when calculating cooking levels', () => {
  assert.throws(() => getCookingLevel(-50), /XP must be a finite, non-negative number/);
});

test('rejects non-finite XP when calculating cooking levels', () => {
  for (const xp of [NaN, Infinity, -Infinity]) {
    assert.throws(() => getCookingLevel(xp), /XP must be a finite, non-negative number/);
  }
});

test('rejects negative XP when calculating skill progress', () => {
  assert.throws(() => getSkillProgress(-50), /XP must be a finite, non-negative number/);
});

test('rejects non-finite XP when calculating skill progress', () => {
  for (const xp of [NaN, Infinity, -Infinity]) {
    assert.throws(() => getSkillProgress(xp), /XP must be a finite, non-negative number/);
  }
});

// Cooking session date validation tests.

test('accepts cooking sessions completed in the past', () => {
  const result = recordCookingSession(createGamificationState(), makeSession(), referenceTime);

  assert.equal(result.state.stats.mealsCooked, 1);
  assert.equal(result.state.totalXP, 30);
});

test('accepts cooking sessions completed at the reference time', () => {
  const result = recordCookingSession(
    createGamificationState(),
    makeSession({
      completedAt: referenceTime.toISOString(),
    }),
    referenceTime,
  );

  assert.equal(result.state.stats.mealsCooked, 1);
});

test('rejects cooking sessions completed in the future', () => {
  const futureDate = new Date(referenceTime.getTime() + 60000);

  assert.throws(
    () =>
      recordCookingSession(
        createGamificationState(),
        makeSession({
          completedAt: futureDate.toISOString(),
        }),
        referenceTime,
      ),
    /Cooking completion date cannot be in the future/,
  );
});

test('rejects invalid reference dates', () => {
  assert.throws(
    () => recordCookingSession(createGamificationState(), makeSession(), new Date('invalid')),
    /Invalid reference date/,
  );
});

test('preserves gamification state after rejecting a future session', () => {
  const state = createGamificationState();
  const original = structuredClone(state);

  const futureDate = new Date(referenceTime.getTime() + 60000);

  assert.throws(
    () =>
      recordCookingSession(
        state,
        makeSession({
          completedAt: futureDate.toISOString(),
        }),
        referenceTime,
      ),
    /cannot be in the future/,
  );

  assert.deepEqual(state, original);
});

test('uses the current system time when no reference date is supplied', () => {
  const futureDate = new Date(Date.now() + 60000);

  assert.throws(
    () =>
      recordCookingSessionService(
        createGamificationState(),
        makeSession({
          completedAt: futureDate.toISOString(),
        }),
      ),
    /cannot be in the future/,
  );
});
