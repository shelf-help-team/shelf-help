/**
 * Shelf Help - Food Rescue Service Tests
 *
 * Verifies ingredient eligibility, challenge lifecycle,
 * safety confirmations, completion requirements,
 * XP rewards, and duplicate reward prevention.
 *
 * These tests verify software behavior and do not
 * establish actual ingredient freshness or food safety.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  DEFAULT_FOOD_RESCUE_CONFIG,
  FOOD_RESCUE_DISCLAIMER,
  FOOD_RESCUE_EXCLUSION_MESSAGES,
  evaluateFoodRescueEligibility,
  createFoodRescueChallenge,
  isFoodRescueChallengeExpired,
  refreshFoodRescueChallenge,
  startFoodRescueChallenge,
  cancelFoodRescueChallenge,
} = require('../.test-build/services/foodRescue.js');

const {
  getPreviouslyRescuedIds,
  completeFoodRescueChallenge,
} = require('../.test-build/services/foodRescueCompletion.js');

const {
  createGamificationState,
  recordCookingSession,
} = require('../.test-build/services/gamification.js');

// Fixed local dates make the tests repeatable.
const today = new Date(2026, 10, 24, 12, 0, 0);
const completionTime = new Date(2026, 10, 24, 14, 0, 0);
const midnight = new Date(2026, 10, 25, 0, 0, 0);

// Creates a sample pantry ingredient.
function makeIngredient(overrides = {}) {
  return {
    id: 'ingredient-1',
    name: 'Spinach',
    category: 'produce',
    quantity: 1,
    unit: 'package',
    storageLocation: 'refrigerator',
    expirationDate: '2026-11-25',
    expirationSource: 'package',
    allergens: [],
    allergenInformation: 'known',
    source: 'manual',
    createdAt: today.toISOString(),
    updatedAt: today.toISOString(),
    ...overrides,
  };
}

// Creates an inventory with eligible and excluded items.
function makeInventory() {
  return [
    makeIngredient({
      id: '1',
      name: 'Spinach',
      expirationDate: '2026-11-25',
    }),
    makeIngredient({
      id: '2',
      name: 'Carrots',
      expirationDate: '2026-11-24',
    }),
    makeIngredient({
      id: '3',
      name: 'Tomatoes',
      expirationDate: '2026-11-27',
    }),
    makeIngredient({
      id: '4',
      name: 'Expired Eggs',
      expirationDate: '2026-11-23',
    }),
    makeIngredient({
      id: '5',
      name: 'Rice',
      expirationDate: '2026-12-24',
    }),
    makeIngredient({
      id: '6',
      name: 'Unknown Ingredient',
      expirationDate: null,
      expirationSource: 'unknown',
    }),
    makeIngredient({
      id: '7',
      name: 'Milk',
      allergens: ['milk'],
    }),
    makeIngredient({
      id: '8',
      name: 'Homemade Sauce',
      allergenInformation: 'unknown',
    }),
  ];
}

// Creates a complete challenge scenario for completion tests.
function makeScenario(options = {}) {
  const pantryItems = options.pantryItems ?? makeInventory();
  const userAllergies = options.userAllergies ?? ['milk'];
  const config = options.config ?? DEFAULT_FOOD_RESCUE_CONFIG;

  const challenge = startFoodRescueChallenge(
    createFoodRescueChallenge(pantryItems, userAllergies, config, today),
    today,
  );

  const session = {
    id: 'session-1',
    recipeId: 'recipe-1',
    recipeName: 'Vegetable Soup',
    completedAt: completionTime.toISOString(),
    ingredientsUsed: ['1', '2'],
    techniquesUsed: [],
    spicesUsed: [],
    pantryOnly: false,
    foodRescueChallengeId: challenge.id,
    ...options.sessionOverrides,
  };

  const cookingResult = recordCookingSession(createGamificationState(), session, midnight);

  const completion = {
    challengeId: challenge.id,
    cookingSessionId: session.id,
    rescuedIngredientIds: ['1', '2'],
    safetyConfirmation: {
      freshnessChecked: true,
      storageChecked: true,
      allergensChecked: true,
    },
  };

  return {
    challenge,
    completion,
    pantryItems,
    userAllergies,
    state: cookingResult.state,
    history: [challenge],
    now: completionTime,
  };
}

// Executes a challenge completion using a test scenario.
function finishScenario(scenario) {
  return completeFoodRescueChallenge(
    scenario.challenge,
    scenario.completion,
    scenario.pantryItems,
    scenario.userAllergies,
    scenario.state,
    scenario.history,
    scenario.now,
  );
}

// Configuration tests.

test('defines the expected default challenge configuration', () => {
  assert.deepEqual(DEFAULT_FOOD_RESCUE_CONFIG, {
    minimumIngredients: 2,
    expirationWindowDays: 3,
    xpReward: 25,
  });
});

test('rejects invalid minimum ingredient requirements', () => {
  for (const minimumIngredients of [0, 1, -1, 2.5]) {
    assert.throws(
      () =>
        evaluateFoodRescueEligibility(
          makeInventory(),
          [],
          {
            ...DEFAULT_FOOD_RESCUE_CONFIG,
            minimumIngredients,
          },
          today,
        ),
      /at least two ingredients/,
    );
  }
});

test('rejects invalid expiration windows', () => {
  for (const expirationWindowDays of [-1, 1.5, NaN]) {
    assert.throws(
      () =>
        evaluateFoodRescueEligibility(
          makeInventory(),
          [],
          {
            ...DEFAULT_FOOD_RESCUE_CONFIG,
            expirationWindowDays,
          },
          today,
        ),
      /Invalid expiration window/,
    );
  }
});

test('rejects invalid challenge XP rewards', () => {
  for (const xpReward of [-1, 2.5, Infinity]) {
    assert.throws(
      () =>
        evaluateFoodRescueEligibility(
          makeInventory(),
          [],
          {
            ...DEFAULT_FOOD_RESCUE_CONFIG,
            xpReward,
          },
          today,
        ),
      /Invalid challenge XP reward/,
    );
  }
});

// Ingredient eligibility tests.

test('identifies eligible ingredients in expiration order', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.deepEqual(
    result.eligibleIngredients.map((item) => item.pantryItemId),
    ['2', '1', '3'],
  );
});

test('includes ingredients expiring today', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.equal(result.eligibleIngredients[0].daysUntilExpiration, 0);
});

test('includes ingredients at the expiration window boundary', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  const ingredient = result.eligibleIngredients.find((item) => item.pantryItemId === '3');

  assert.equal(ingredient.daysUntilExpiration, 3);
});

test('reports all expected ingredient exclusion reasons', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  const reasons = Object.fromEntries(
    result.excludedIngredients.map((item) => [item.pantryItemId, item.reason]),
  );

  assert.deepEqual(reasons, {
    4: 'expired',
    5: 'not-expiring-soon',
    6: 'unknown-expiration',
    7: 'allergen-conflict',
    8: 'unknown-allergens',
  });
});

test('excludes invalid recorded expiration dates', () => {
  const result = evaluateFoodRescueEligibility(
    [
      makeIngredient({
        expirationDate: '2026-02-30',
      }),
    ],
    [],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.equal(result.excludedIngredients[0].reason, 'unknown-expiration');
});

test('excludes unknown allergens even without recorded allergies', () => {
  const result = evaluateFoodRescueEligibility(
    [
      makeIngredient({
        allergenInformation: 'unknown',
      }),
    ],
    [],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.equal(result.eligibleIngredients.length, 0);
  assert.equal(result.excludedIngredients[0].reason, 'unknown-allergens');
});

test('does not count duplicate pantry ingredient IDs', () => {
  const ingredient = makeIngredient();

  const result = evaluateFoodRescueEligibility(
    [ingredient, ingredient],
    [],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.equal(result.eligibleIngredients.length, 1);
  assert.equal(result.canCreateChallenge, false);
});

test('excludes previously rescued ingredient IDs', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
    ['1'],
  );

  assert.deepEqual(
    result.eligibleIngredients.map((item) => item.pantryItemId),
    ['2', '3'],
  );
});

test('allows a challenge when enough ingredients qualify', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.equal(result.canCreateChallenge, true);
  assert.equal(result.minimumIngredients, 2);
});

test('rejects eligibility when too few ingredients qualify', () => {
  const result = evaluateFoodRescueEligibility(
    [makeIngredient()],
    [],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.equal(result.canCreateChallenge, false);
});

test('handles an empty pantry inventory', () => {
  const result = evaluateFoodRescueEligibility([], [], DEFAULT_FOOD_RESCUE_CONFIG, today);

  assert.deepEqual(result.eligibleIngredients, []);
  assert.deepEqual(result.excludedIngredients, []);
  assert.equal(result.canCreateChallenge, false);
});

test('supports a custom minimum ingredient requirement', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    {
      ...DEFAULT_FOOD_RESCUE_CONFIG,
      minimumIngredients: 4,
    },
    today,
  );

  assert.equal(result.minimumIngredients, 4);
  assert.equal(result.canCreateChallenge, false);
});

test('supports a zero-day expiration window', () => {
  const result = evaluateFoodRescueEligibility(
    makeInventory(),
    ['milk'],
    {
      ...DEFAULT_FOOD_RESCUE_CONFIG,
      expirationWindowDays: 0,
    },
    today,
  );

  assert.deepEqual(
    result.eligibleIngredients.map((item) => item.pantryItemId),
    ['2'],
  );
});

test('eligibility evaluation does not modify the pantry', () => {
  const items = makeInventory();
  const original = structuredClone(items);

  evaluateFoodRescueEligibility(items, ['milk'], DEFAULT_FOOD_RESCUE_CONFIG, today);

  assert.deepEqual(items, original);
});

// Challenge creation and lifecycle tests.

test('creates an available challenge with default requirements', () => {
  const challenge = createFoodRescueChallenge(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.ok(challenge.id);
  assert.equal(challenge.status, 'available');
  assert.equal(challenge.minimumIngredients, 2);
  assert.equal(challenge.expirationWindowDays, 3);
  assert.equal(challenge.xpReward, 25);
  assert.equal(challenge.completedAt, null);
  assert.deepEqual(challenge.rescuedIngredientIds, []);
});

test('preserves custom challenge configuration', () => {
  const challenge = createFoodRescueChallenge(
    makeInventory(),
    ['milk'],
    {
      minimumIngredients: 3,
      expirationWindowDays: 5,
      xpReward: 40,
    },
    today,
  );

  assert.equal(challenge.minimumIngredients, 3);
  assert.equal(challenge.expirationWindowDays, 5);
  assert.equal(challenge.xpReward, 40);
});

test('sets the challenge deadline to the next local midnight', () => {
  const challenge = createFoodRescueChallenge(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  assert.equal(challenge.createdAt, today.toISOString());
  assert.equal(challenge.expiresAt, midnight.toISOString());
});

test('rejects challenge creation with insufficient ingredients', () => {
  assert.throws(
    () => createFoodRescueChallenge([makeIngredient()], [], DEFAULT_FOOD_RESCUE_CONFIG, today),
    /Not enough eligible ingredients/,
  );
});

test('generates different challenge IDs', () => {
  const first = makeScenario().challenge;
  const second = makeScenario().challenge;

  assert.notEqual(first.id, second.id);
});

test('starts an available challenge without modifying the original', () => {
  const challenge = createFoodRescueChallenge(
    makeInventory(),
    ['milk'],
    DEFAULT_FOOD_RESCUE_CONFIG,
    today,
  );

  const started = startFoodRescueChallenge(challenge, today);

  assert.equal(started.status, 'in-progress');
  assert.equal(challenge.status, 'available');
});

test('rejects starting an already active challenge', () => {
  const { challenge } = makeScenario();

  assert.throws(() => startFoodRescueChallenge(challenge, today), /cannot be started/);
});

test('does not expire a challenge before its deadline', () => {
  const { challenge } = makeScenario();

  assert.equal(isFoodRescueChallengeExpired(challenge, completionTime), false);
});

test('expires a challenge exactly at its deadline', () => {
  const { challenge } = makeScenario();

  assert.equal(isFoodRescueChallengeExpired(challenge, midnight), true);
});

test('refreshes an unfinished challenge to expired', () => {
  const { challenge } = makeScenario();

  const refreshed = refreshFoodRescueChallenge(challenge, midnight);

  assert.equal(refreshed.status, 'expired');
  assert.equal(challenge.status, 'in-progress');
});

test('rejects starting an expired challenge', () => {
  const { challenge } = makeScenario();

  assert.throws(
    () => startFoodRescueChallenge({ ...challenge, status: 'available' }, midnight),
    /cannot be started/,
  );
});

test('cancels available and active challenges', () => {
  const { challenge } = makeScenario();

  for (const status of ['available', 'in-progress']) {
    const cancelled = cancelFoodRescueChallenge({ ...challenge, status }, today);

    assert.equal(cancelled.status, 'cancelled');
    assert.equal(cancelled.completedAt, null);
  }
});

test('rejects cancelling an expired challenge', () => {
  const { challenge } = makeScenario();

  assert.throws(() => cancelFoodRescueChallenge(challenge, midnight), /cannot be cancelled/);
});

test('preserves completed and cancelled challenge statuses', () => {
  const { challenge } = makeScenario();

  for (const status of ['completed', 'cancelled']) {
    const terminalChallenge = { ...challenge, status };

    const refreshed = refreshFoodRescueChallenge(terminalChallenge, midnight);

    assert.equal(refreshed.status, status);
  }
});

// Challenge completion and rewards.

test('successfully completes an eligible Food Rescue Challenge', () => {
  const scenario = makeScenario();
  const output = finishScenario(scenario);

  assert.equal(output.result.challenge.status, 'completed');
  assert.equal(output.result.challenge.completedAt, completionTime.toISOString());

  assert.equal(output.result.ingredientsRescued, 2);
  assert.deepEqual(output.result.challenge.rescuedIngredientIds, ['1', '2']);
});

test('awards challenge XP and updates cumulative statistics', () => {
  const scenario = makeScenario();
  const output = finishScenario(scenario);

  assert.equal(output.result.rewards.xpEarned, 25);
  assert.equal(output.state.totalXP, 55);
  assert.equal(output.state.stats.foodRescueChallengesCompleted, 1);
  assert.equal(output.state.stats.ingredientsRescued, 2);

  assert.deepEqual(output.state.completedFoodRescueChallengeIds, [scenario.challenge.id]);
});

test('does not award XP twice for duplicate ingredient IDs', () => {
  const scenario = makeScenario();

  scenario.completion.rescuedIngredientIds = ['1', '1', '2', '2'];

  const output = finishScenario(scenario);

  assert.equal(output.result.ingredientsRescued, 2);
  assert.equal(output.state.stats.ingredientsRescued, 2);
  assert.equal(output.result.rewards.xpEarned, 25);
});

test('reports level advancement after a rescue reward', () => {
  const scenario = makeScenario();
  scenario.state.totalXP = 90;

  const output = finishScenario(scenario);

  assert.equal(output.state.totalXP, 115);
  assert.equal(output.result.rewards.leveledUp, true);
  assert.equal(output.result.rewards.previousLevel.level, 1);
  assert.equal(output.result.rewards.currentLevel.level, 2);
});

test('unlocks Waste Warrior after the fifth completed challenge', () => {
  const scenario = makeScenario();

  scenario.state.stats.foodRescueChallengesCompleted = 4;

  const output = finishScenario(scenario);

  assert.equal(output.state.stats.foodRescueChallengesCompleted, 5);

  assert.equal(output.result.rewards.xpEarned, 75);

  assert.deepEqual(
    output.result.rewards.newlyEarnedAchievements.map((item) => item.id),
    ['waste-warrior'],
  );
});

test('unlocks Food Rescue Hero after twenty rescued ingredients', () => {
  const scenario = makeScenario();

  scenario.state.stats.ingredientsRescued = 18;

  const output = finishScenario(scenario);

  assert.equal(output.state.stats.ingredientsRescued, 20);
  assert.equal(output.result.rewards.xpEarned, 125);

  assert.deepEqual(
    output.result.rewards.newlyEarnedAchievements.map((item) => item.id),
    ['food-rescue-hero'],
  );
});

test('does not award an already earned rescue achievement again', () => {
  const scenario = makeScenario();

  scenario.state.stats.foodRescueChallengesCompleted = 5;

  const achievement = scenario.state.achievements.find(
    (item) => item.achievementId === 'waste-warrior',
  );

  achievement.status = 'earned';
  achievement.progress = 5;
  achievement.earnedAt = today.toISOString();

  const output = finishScenario(scenario);

  assert.equal(output.result.rewards.xpEarned, 25);
  assert.deepEqual(output.result.rewards.newlyEarnedAchievements, []);
});

// Completion validation tests.

test('rejects an invalid completion date', () => {
  const scenario = makeScenario();
  scenario.now = new Date('invalid');

  assert.throws(() => finishScenario(scenario), /Invalid completion date/);
});

test('rejects mismatched challenge IDs', () => {
  const scenario = makeScenario();
  scenario.completion.challengeId = 'incorrect-id';

  assert.throws(() => finishScenario(scenario), /Challenge ID does not match/);
});

test('rejects completion of inactive challenges', () => {
  for (const status of ['available', 'completed', 'cancelled', 'expired']) {
    const scenario = makeScenario();
    scenario.challenge.status = status;

    assert.throws(() => finishScenario(scenario), /not currently in progress/);
  }
});

test('rejects completion at the challenge deadline', () => {
  const scenario = makeScenario();
  scenario.now = midnight;

  assert.throws(() => finishScenario(scenario), /not currently in progress/);
});

test('requires every food safety confirmation', () => {
  for (const field of ['freshnessChecked', 'storageChecked', 'allergensChecked']) {
    const scenario = makeScenario();

    scenario.completion.safetyConfirmation[field] = false;

    assert.throws(() => finishScenario(scenario), /All food safety confirmations/);
  }
});

test('rejects a missing cooking session', () => {
  const scenario = makeScenario();

  scenario.completion.cookingSessionId = 'missing-session';

  assert.throws(() => finishScenario(scenario), /Cooking session not found/);
});

test('rejects cooking sessions associated with another challenge', () => {
  const scenario = makeScenario({
    sessionOverrides: {
      foodRescueChallengeId: 'another-challenge',
    },
  });

  assert.throws(() => finishScenario(scenario), /not associated with this challenge/);
});

test('rejects cooking sessions before challenge creation', () => {
  const scenario = makeScenario({
    sessionOverrides: {
      completedAt: new Date(2026, 10, 24, 10, 0, 0).toISOString(),
    },
  });

  assert.throws(() => finishScenario(scenario), /outside the challenge window/);
});

test('rejects cooking sessions occurring in the future', () => {
  const scenario = makeScenario({
    sessionOverrides: {
      completedAt: new Date(2026, 10, 24, 16, 0, 0).toISOString(),
    },
  });

  assert.throws(() => finishScenario(scenario), /outside the challenge window/);
});

test('rejects completion with insufficient unique ingredients', () => {
  const scenario = makeScenario();

  scenario.completion.rescuedIngredientIds = ['1', '1'];

  assert.throws(() => finishScenario(scenario), /Use at least 2 eligible ingredients/);
});

test('rejects ingredients outside the original challenge', () => {
  const scenario = makeScenario();

  scenario.completion.rescuedIngredientIds = ['1', '5'];

  assert.throws(() => finishScenario(scenario), /not part of the original challenge/);
});

test('rejects ingredients removed from the current pantry', () => {
  const scenario = makeScenario();

  scenario.pantryItems = scenario.pantryItems.filter((item) => item.id !== '2');

  assert.throws(() => finishScenario(scenario), /no longer eligible/);
});

test('rejects ingredients that are now expired', () => {
  const scenario = makeScenario();

  scenario.pantryItems = scenario.pantryItems.map((item) =>
    item.id === '2'
      ? {
          ...item,
          expirationDate: '2026-11-23',
        }
      : item,
  );

  assert.throws(() => finishScenario(scenario), /no longer eligible/);
});

test('rechecks the current user allergy preferences', () => {
  const scenario = makeScenario();

  scenario.pantryItems = scenario.pantryItems.map((item) =>
    item.id === '2' ? { ...item, allergens: ['peanuts'] } : item,
  );

  scenario.userAllergies = ['milk', 'peanuts'];

  assert.throws(() => finishScenario(scenario), /no longer eligible/);
});

test('rejects ingredients with newly unknown allergen information', () => {
  const scenario = makeScenario();

  scenario.pantryItems = scenario.pantryItems.map((item) =>
    item.id === '2'
      ? {
          ...item,
          allergenInformation: 'unknown',
        }
      : item,
  );

  assert.throws(() => finishScenario(scenario), /no longer eligible/);
});

test('rejects ingredients not used in the cooking session', () => {
  const scenario = makeScenario({
    sessionOverrides: {
      ingredientsUsed: ['1'],
    },
  });

  assert.throws(() => finishScenario(scenario), /not used in the cooking session/);
});

// Duplicate challenge and ingredient prevention.

test('rejects previously rewarded challenge IDs', () => {
  const scenario = makeScenario();

  scenario.state.completedFoodRescueChallengeIds.push(scenario.challenge.id);

  assert.throws(() => finishScenario(scenario), /already been completed/);
});

test('rejects challenges already completed in challenge history', () => {
  const scenario = makeScenario();

  scenario.history = [
    {
      ...scenario.challenge,
      status: 'completed',
    },
  ];

  assert.throws(() => finishScenario(scenario), /already been completed/);
});

test('retrieves unique ingredient IDs from completed challenges only', () => {
  const { challenge } = makeScenario();

  const history = [
    {
      ...challenge,
      status: 'completed',
      rescuedIngredientIds: ['1', '2'],
    },
    {
      ...challenge,
      id: 'rescue-2',
      status: 'completed',
      rescuedIngredientIds: ['2', '3'],
    },
    {
      ...challenge,
      id: 'rescue-3',
      status: 'cancelled',
      rescuedIngredientIds: ['4'],
    },
  ];

  assert.deepEqual(getPreviouslyRescuedIds(history), ['1', '2', '3']);
});

test('rejects ingredients rewarded in an earlier challenge', () => {
  const scenario = makeScenario();

  scenario.history.push({
    ...scenario.challenge,
    id: 'previous-challenge',
    status: 'completed',
    rescuedIngredientIds: ['1'],
  });

  assert.throws(() => finishScenario(scenario), /no longer eligible/);
});

// Regression tests for custom expiration windows.

test('preserves a wider expiration window during completion', () => {
  const pantryItems = [
    makeIngredient({
      id: '1',
      expirationDate: '2026-11-28',
    }),
    makeIngredient({
      id: '2',
      expirationDate: '2026-11-29',
    }),
  ];

  const scenario = makeScenario({
    pantryItems,
    config: {
      minimumIngredients: 2,
      expirationWindowDays: 5,
      xpReward: 40,
    },
  });

  const output = finishScenario(scenario);

  assert.equal(output.result.challenge.status, 'completed');
  assert.equal(output.result.challenge.expirationWindowDays, 5);
  assert.equal(output.result.rewards.xpEarned, 40);
  assert.equal(output.state.totalXP, 70);
});

test('preserves a narrower expiration window during completion', () => {
  const scenario = makeScenario({
    config: {
      minimumIngredients: 2,
      expirationWindowDays: 1,
      xpReward: 25,
    },
  });

  // The ingredient was originally eligible but its date
  // was subsequently changed beyond the challenge window.
  scenario.pantryItems = scenario.pantryItems.map((item) =>
    item.id === '1'
      ? {
          ...item,
          expirationDate: '2026-11-26',
        }
      : item,
  );

  assert.throws(() => finishScenario(scenario), /no longer eligible/);
});

// Immutability and safety messaging.

test('successful completion does not modify the original data', () => {
  const scenario = makeScenario();
  const original = structuredClone(scenario);

  finishScenario(scenario);

  assert.deepEqual(scenario, original);
});

test('failed completion does not modify the original data', () => {
  const scenario = makeScenario();

  scenario.completion.safetyConfirmation.freshnessChecked = false;

  const original = structuredClone(scenario);

  assert.throws(() => finishScenario(scenario));

  assert.deepEqual(scenario, original);
});

test('provides a message for every ingredient exclusion reason', () => {
  assert.deepEqual(
    Object.keys(FOOD_RESCUE_EXCLUSION_MESSAGES).sort(),
    [
      'expired',
      'unknown-expiration',
      'not-expiring-soon',
      'allergen-conflict',
      'unknown-allergens',
    ].sort(),
  );

  for (const message of Object.values(FOOD_RESCUE_EXCLUSION_MESSAGES)) {
    assert.ok(message.trim().length > 0);
  }
});

test('provides appropriate Food Rescue safety disclaimers', () => {
  assert.match(FOOD_RESCUE_DISCLAIMER, /do not guarantee food safety/i);

  assert.match(FOOD_RESCUE_DISCLAIMER, /storage conditions/i);

  assert.match(FOOD_RESCUE_DISCLAIMER, /Never use questionable ingredients/i);
});
