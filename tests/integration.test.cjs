/**
 * Shelf Help - Shared State Integration Tests
 *
 * Verifies that pantry management, gamification,
 * and Food Rescue share application state correctly.
 *
 * Tests store operations and cross-service workflows
 * without requiring a frontend or database connection.
 */

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { pantryStore } = require('../.test-build/state/pantry.js');

const {
  gamificationStore: actualGamificationStore,
} = require('../.test-build/state/gamification.js');

const { foodRescueStore } = require('../.test-build/state/foodRescue.js');

// Fixed dates make test results repeatable.
const today = new Date(2026, 10, 24, 12, 0, 0);
const completionTime = new Date(2026, 10, 24, 14, 0, 0);
const midnight = new Date(2026, 10, 25, 0, 0, 0);

// Uses the real shared store with a controlled test clock.
const gamificationStore = {
  ...actualGamificationStore,

  completeCookingSession(session, now = completionTime) {
    return actualGamificationStore.completeCookingSession(session, now);
  },
};

// Reset all shared stores before every test.
beforeEach(() => {
  pantryStore.clearItems();
  gamificationStore.reset();
  foodRescueStore.reset();
});

// Creates sample ingredient input.
function makeIngredient(overrides = {}) {
  return {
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
    ...overrides,
  };
}

// Populates the shared pantry with eligible ingredients.
function populatePantry() {
  pantryStore.addItem(makeIngredient());

  pantryStore.addItem(
    makeIngredient({
      name: 'Carrots',
      expirationDate: '2026-11-24',
    }),
  );

  pantryStore.addItem(
    makeIngredient({
      name: 'Tomatoes',
      expirationDate: '2026-11-27',
    }),
  );

  return pantryStore.getItems();
}

// Creates a sample cooking session.
function makeSession(overrides = {}) {
  return {
    id: 'session-1',
    recipeId: 'recipe-1',
    recipeName: 'Vegetable Soup',
    completedAt: completionTime.toISOString(),
    ingredientsUsed: [],
    techniquesUsed: [],
    spicesUsed: [],
    pantryOnly: false,
    ...overrides,
  };
}

// Prepares a challenge and its associated cooking session.
function prepareChallenge() {
  const ingredients = populatePantry();

  const challenge = foodRescueStore.createChallenge([], today);

  foodRescueStore.startChallenge(challenge.id, today);

  const ingredientIds = ingredients.slice(0, 2).map((item) => item.id);

  const session = makeSession({
    ingredientsUsed: ingredientIds,
    foodRescueChallengeId: challenge.id,
  });

  gamificationStore.completeCookingSession(session);

  const completion = {
    challengeId: challenge.id,
    cookingSessionId: session.id,
    rescuedIngredientIds: ingredientIds,
    safetyConfirmation: {
      freshnessChecked: true,
      storageChecked: true,
      allergensChecked: true,
    },
  };

  return {
    challenge,
    session,
    completion,
    ingredientIds,
  };
}

// Captures all shared state for immutability checks.
function captureState() {
  return structuredClone({
    pantry: pantryStore.getItems(),
    gamification: gamificationStore.getState(),
    challenges: foodRescueStore.getChallenges(),
  });
}

// Pantry store tests.

test('initializes an empty shared pantry', () => {
  assert.deepEqual(pantryStore.getItems(), []);
});

test('adds ingredients to the shared pantry', () => {
  pantryStore.addItem(makeIngredient());

  const items = pantryStore.getItems();

  assert.equal(items.length, 1);
  assert.equal(items[0].name, 'Spinach');
  assert.ok(items[0].id);
});

test('retrieves a shared ingredient by ID', () => {
  const ingredients = populatePantry();
  const ingredient = ingredients[0];

  assert.deepEqual(pantryStore.getItem(ingredient.id), ingredient);
});

test('returns undefined for a missing ingredient', () => {
  assert.equal(pantryStore.getItem('missing-id'), undefined);
});

test('updates ingredient information in shared state', () => {
  const ingredients = populatePantry();
  const ingredient = ingredients[0];

  pantryStore.updateItem(ingredient.id, {
    quantity: 3,
  });

  assert.equal(pantryStore.getItem(ingredient.id).quantity, 3);
});

test('removes ingredients from shared state', () => {
  const ingredients = populatePantry();

  pantryStore.removeItem(ingredients[0].id);

  assert.equal(pantryStore.getItems().length, 2);
  assert.equal(pantryStore.getItem(ingredients[0].id), undefined);
});

test('filters the current shared pantry inventory', () => {
  populatePantry();

  const results = pantryStore.filterItems({ search: 'carrots' }, today);

  assert.equal(results.length, 1);
  assert.equal(results[0].name, 'Carrots');
});

test('calculates statistics from shared pantry state', () => {
  populatePantry();

  const summary = pantryStore.getSummary(today);

  assert.equal(summary.totalItems, 3);
  assert.equal(summary.expiringSoonItems, 3);
  assert.equal(summary.expiredItems, 0);
  assert.equal(summary.freshItems, 0);
});

test('preserves pantry state after an invalid update', () => {
  const ingredients = populatePantry();
  const original = captureState();

  assert.throws(() =>
    pantryStore.updateItem(ingredients[0].id, {
      quantity: -1,
    }),
  );

  assert.deepEqual(captureState(), original);
});

test('replaces the pantry with independently copied items', () => {
  populatePantry();

  const savedItems = structuredClone(pantryStore.getItems());

  pantryStore.clearItems();
  pantryStore.replaceItems(savedItems);

  savedItems[0].name = 'Modified Name';
  savedItems[0].allergens.push('milk');

  const stored = pantryStore.getItems()[0];

  assert.equal(stored.name, 'Spinach');
  assert.deepEqual(stored.allergens, []);
});

test('clears all shared pantry ingredients', () => {
  populatePantry();

  pantryStore.clearItems();

  assert.deepEqual(pantryStore.getItems(), []);
});

// Gamification store tests.

test('initializes shared gamification progress', () => {
  assert.equal(gamificationStore.getTotalXP(), 0);
  assert.equal(gamificationStore.getStats().mealsCooked, 0);
  assert.deepEqual(gamificationStore.getCookingHistory(), []);
});

test('records cooking sessions and updates shared XP', () => {
  const rewards = gamificationStore.completeCookingSession(makeSession());

  assert.equal(rewards.xpEarned, 30);
  assert.equal(gamificationStore.getTotalXP(), 30);
  assert.equal(gamificationStore.getStats().mealsCooked, 1);
  assert.equal(gamificationStore.getCookingHistory().length, 1);
});

test('retrieves all achievements and earned achievements', () => {
  gamificationStore.completeCookingSession(makeSession());

  assert.equal(gamificationStore.getAchievements().length, 7);

  const earned = gamificationStore.getEarnedAchievements();

  assert.equal(earned.length, 1);
  assert.equal(earned[0].achievementId, 'first-plate');
});

test('calculates skill progression from current shared XP', () => {
  gamificationStore.completeCookingSession(makeSession());

  const progress = gamificationStore.getSkillProgress();

  assert.equal(progress.currentLevel.level, 1);
  assert.equal(progress.totalXP, 30);
  assert.equal(progress.xpToNextLevel, 70);
  assert.equal(progress.progressPercentage, 30);
});

test('accumulates progress across multiple cooking sessions', () => {
  gamificationStore.completeCookingSession(makeSession());

  gamificationStore.completeCookingSession(
    makeSession({
      id: 'session-2',
    }),
  );

  assert.equal(gamificationStore.getTotalXP(), 35);
  assert.equal(gamificationStore.getStats().mealsCooked, 2);
  assert.equal(gamificationStore.getStats().uniqueRecipesCooked, 1);
});

test('rejects duplicate sessions without changing shared state', () => {
  const session = makeSession();

  gamificationStore.completeCookingSession(session);

  const original = captureState();

  assert.throws(() => gamificationStore.completeCookingSession(session), /already been recorded/);

  assert.deepEqual(captureState(), original);
});

test('replaces gamification state using independent copies', () => {
  gamificationStore.completeCookingSession(
    makeSession({
      ingredientsUsed: ['ingredient-1'],
      techniquesUsed: ['chopping'],
      spicesUsed: ['paprika'],
    }),
  );

  const savedState = structuredClone(gamificationStore.getState());

  gamificationStore.reset();
  gamificationStore.replaceState(savedState);

  savedState.stats.mealsCooked = 100;
  savedState.achievements[0].progress = 100;
  savedState.cookingHistory[0].ingredientsUsed.push('ingredient-2');
  savedState.cookingHistory[0].techniquesUsed.push('boiling');
  savedState.cookingHistory[0].spicesUsed.push('cumin');
  savedState.practicedTechniques.push('boiling');
  savedState.usedSpices.push('cumin');
  savedState.completedFoodRescueChallengeIds.push('fake-challenge');

  const stored = gamificationStore.getState();

  assert.equal(stored.stats.mealsCooked, 1);
  assert.equal(stored.achievements[0].progress, 1);

  assert.deepEqual(stored.cookingHistory[0].ingredientsUsed, ['ingredient-1']);

  assert.deepEqual(stored.cookingHistory[0].techniquesUsed, ['chopping']);

  assert.deepEqual(stored.cookingHistory[0].spicesUsed, ['paprika']);

  assert.deepEqual(stored.practicedTechniques, ['chopping']);
  assert.deepEqual(stored.usedSpices, ['paprika']);
  assert.deepEqual(stored.completedFoodRescueChallengeIds, []);
});

test('resets shared gamification progress', () => {
  gamificationStore.completeCookingSession(makeSession());

  gamificationStore.reset();

  assert.equal(gamificationStore.getTotalXP(), 0);
  assert.equal(gamificationStore.getStats().mealsCooked, 0);
  assert.deepEqual(gamificationStore.getCookingHistory(), []);

  assert.deepEqual(gamificationStore.getEarnedAchievements(), []);
});

// Food Rescue store tests.

test('initializes an empty Food Rescue history', () => {
  assert.deepEqual(foodRescueStore.getChallenges(), []);

  assert.equal(foodRescueStore.getActiveChallenge(today), undefined);
});

test('evaluates ingredients directly from the shared pantry', () => {
  populatePantry();

  const eligibility = foodRescueStore.getEligibility([], today);

  assert.equal(eligibility.eligibleIngredients.length, 3);

  assert.equal(eligibility.canCreateChallenge, true);
});

test('reflects pantry updates in Food Rescue eligibility', () => {
  const ingredients = populatePantry();

  pantryStore.updateItem(ingredients[0].id, {
    expirationDate: '2026-11-23',
  });

  const eligibility = foodRescueStore.getEligibility([], today);

  assert.equal(eligibility.eligibleIngredients.length, 2);

  assert.equal(eligibility.excludedIngredients[0].reason, 'expired');
});

test('applies allergy preferences to shared pantry eligibility', () => {
  const ingredients = populatePantry();

  pantryStore.updateItem(ingredients[0].id, {
    allergens: ['milk'],
  });

  const eligibility = foodRescueStore.getEligibility(['milk'], today);

  assert.equal(eligibility.eligibleIngredients.length, 2);

  assert.equal(eligibility.excludedIngredients[0].reason, 'allergen-conflict');
});

test('creates and retrieves a shared Food Rescue Challenge', () => {
  populatePantry();

  const challenge = foodRescueStore.createChallenge([], today);

  assert.equal(foodRescueStore.getChallenges().length, 1);

  assert.deepEqual(foodRescueStore.getChallenge(challenge.id), challenge);

  assert.equal(foodRescueStore.getActiveChallenge(today).id, challenge.id);
});

test('rejects creation when the shared pantry is empty', () => {
  assert.throws(
    () => foodRescueStore.createChallenge([], today),
    /Not enough eligible ingredients/,
  );

  assert.deepEqual(foodRescueStore.getChallenges(), []);
});

test('prevents multiple available challenges', () => {
  populatePantry();

  foodRescueStore.createChallenge([], today);

  assert.throws(
    () => foodRescueStore.createChallenge([], today),
    /active Food Rescue Challenge already exists/,
  );

  assert.equal(foodRescueStore.getChallenges().length, 1);
});

test('prevents multiple in-progress challenges', () => {
  populatePantry();

  const challenge = foodRescueStore.createChallenge([], today);

  foodRescueStore.startChallenge(challenge.id, today);

  assert.throws(
    () => foodRescueStore.createChallenge([], today),
    /active Food Rescue Challenge already exists/,
  );
});

test('starts a challenge in shared state', () => {
  populatePantry();

  const challenge = foodRescueStore.createChallenge([], today);

  foodRescueStore.startChallenge(challenge.id, today);

  assert.equal(foodRescueStore.getChallenge(challenge.id).status, 'in-progress');
});

test('rejects operations on nonexistent challenges', () => {
  assert.throws(
    () => foodRescueStore.startChallenge('missing-id', today),
    /Food Rescue Challenge not found/,
  );

  assert.throws(
    () => foodRescueStore.cancelChallenge('missing-id', today),
    /Food Rescue Challenge not found/,
  );
});

test('cancels a challenge without awarding XP', () => {
  populatePantry();

  const challenge = foodRescueStore.createChallenge([], today);

  foodRescueStore.cancelChallenge(challenge.id, today);

  assert.equal(foodRescueStore.getChallenge(challenge.id).status, 'cancelled');

  assert.equal(gamificationStore.getTotalXP(), 0);

  assert.equal(foodRescueStore.getActiveChallenge(today), undefined);
});

test('allows a new challenge after cancellation', () => {
  populatePantry();

  const first = foodRescueStore.createChallenge([], today);

  foodRescueStore.cancelChallenge(first.id, today);

  const second = foodRescueStore.createChallenge([], today);

  assert.notEqual(first.id, second.id);

  assert.equal(foodRescueStore.getChallenges().length, 2);
});

test('does not return expired challenges as active', () => {
  populatePantry();

  foodRescueStore.createChallenge([], today);

  assert.equal(foodRescueStore.getActiveChallenge(midnight), undefined);
});

test('refreshes expired challenge statuses in shared state', () => {
  populatePantry();

  const challenge = foodRescueStore.createChallenge([], today);

  foodRescueStore.refreshChallenges(midnight);

  assert.equal(foodRescueStore.getChallenge(challenge.id).status, 'expired');
});

test('allows a new challenge after the previous one expires', () => {
  populatePantry();

  const first = foodRescueStore.createChallenge([], today);

  const second = foodRescueStore.createChallenge([], midnight);

  assert.notEqual(first.id, second.id);

  assert.equal(foodRescueStore.getChallenge(first.id).status, 'expired');

  assert.equal(second.status, 'available');
});

test('replaces challenge history using independent copies', () => {
  populatePantry();

  foodRescueStore.createChallenge([], today);

  const savedChallenges = structuredClone(foodRescueStore.getChallenges());

  foodRescueStore.reset();
  foodRescueStore.replaceChallenges(savedChallenges);

  savedChallenges[0].eligibleIngredients[0].name = 'Modified Name';

  savedChallenges[0].rescuedIngredientIds.push('fake-id');

  const stored = foodRescueStore.getChallenges()[0];

  assert.notEqual(stored.eligibleIngredients[0].name, 'Modified Name');

  assert.deepEqual(stored.rescuedIngredientIds, []);
});

test('resets shared Food Rescue history', () => {
  populatePantry();

  foodRescueStore.createChallenge([], today);

  foodRescueStore.reset();

  assert.deepEqual(foodRescueStore.getChallenges(), []);
});

// Cross-store integration tests.

test('completes the full pantry-to-Food-Rescue workflow', () => {
  const scenario = prepareChallenge();

  const result = foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  assert.equal(result.challenge.status, 'completed');
  assert.equal(result.ingredientsRescued, 2);
  assert.equal(result.rewards.xpEarned, 25);

  assert.equal(gamificationStore.getTotalXP(), 55);
  assert.equal(gamificationStore.getStats().mealsCooked, 1);

  assert.equal(gamificationStore.getStats().foodRescueChallengesCompleted, 1);

  assert.equal(gamificationStore.getStats().ingredientsRescued, 2);

  assert.equal(foodRescueStore.getCompletedChallenges().length, 1);

  assert.deepEqual(gamificationStore.getState().completedFoodRescueChallengeIds, [
    scenario.challenge.id,
  ]);

  assert.equal(foodRescueStore.getActiveChallenge(completionTime), undefined);
});

test('does not award rescue XP before challenge completion', () => {
  prepareChallenge();

  assert.equal(gamificationStore.getTotalXP(), 30);

  assert.equal(gamificationStore.getStats().foodRescueChallengesCompleted, 0);

  assert.equal(gamificationStore.getStats().ingredientsRescued, 0);
});

test('preserves pantry inventory after challenge completion', () => {
  const scenario = prepareChallenge();

  const original = structuredClone(pantryStore.getItems());

  foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  // Quantity deductions are handled separately.
  assert.deepEqual(pantryStore.getItems(), original);
});

test('excludes rescued ingredients from future eligibility', () => {
  const scenario = prepareChallenge();

  foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  assert.deepEqual(foodRescueStore.getRescuedIngredientIds(), scenario.ingredientIds);

  const eligibility = foodRescueStore.getEligibility([], completionTime);

  assert.equal(eligibility.eligibleIngredients.length, 1);

  assert.equal(eligibility.canCreateChallenge, false);
});

test('prevents duplicate challenge completion rewards', () => {
  const scenario = prepareChallenge();

  foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  const original = captureState();

  assert.throws(() => foodRescueStore.completeChallenge(scenario.completion, [], completionTime));

  assert.deepEqual(captureState(), original);
  assert.equal(gamificationStore.getTotalXP(), 55);
});

test('preserves all stores when safety validation fails', () => {
  const scenario = prepareChallenge();

  scenario.completion.safetyConfirmation.freshnessChecked = false;

  const original = captureState();

  assert.throws(
    () => foodRescueStore.completeChallenge(scenario.completion, [], completionTime),
    /All food safety confirmations/,
  );

  assert.deepEqual(captureState(), original);
});

test('rejects completion after a required ingredient is removed', () => {
  const scenario = prepareChallenge();

  pantryStore.removeItem(scenario.ingredientIds[0]);

  const original = captureState();

  assert.throws(
    () => foodRescueStore.completeChallenge(scenario.completion, [], completionTime),
    /no longer eligible/,
  );

  assert.deepEqual(captureState(), original);
});

test('rejects completion after allergy preferences change', () => {
  const scenario = prepareChallenge();

  pantryStore.updateItem(scenario.ingredientIds[0], { allergens: ['peanuts'] });

  const original = captureState();

  assert.throws(
    () => foodRescueStore.completeChallenge(scenario.completion, ['peanuts'], completionTime),
    /no longer eligible/,
  );

  assert.deepEqual(captureState(), original);
});

test('updates rescue achievement progress in shared gamification state', () => {
  const scenario = prepareChallenge();

  foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  const achievements = gamificationStore.getAchievements();

  const wasteWarrior = achievements.find((item) => item.achievementId === 'waste-warrior');

  const rescueHero = achievements.find((item) => item.achievementId === 'food-rescue-hero');

  assert.equal(wasteWarrior.progress, 1);
  assert.equal(wasteWarrior.status, 'in-progress');

  assert.equal(rescueHero.progress, 2);
  assert.equal(rescueHero.status, 'in-progress');
});

test('supports another challenge when new eligible ingredients are added', () => {
  const scenario = prepareChallenge();

  foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  pantryStore.addItem(makeIngredient({ name: 'Bell Pepper' }));

  const nextChallenge = foodRescueStore.createChallenge([], completionTime);

  const eligibleIds = nextChallenge.eligibleIngredients.map((item) => item.pantryItemId);

  assert.equal(eligibleIds.length, 2);

  for (const rescuedId of scenario.ingredientIds) {
    assert.equal(eligibleIds.includes(rescuedId), false);
  }
});

test('restores a completed workflow from saved state', () => {
  const scenario = prepareChallenge();

  foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  const saved = captureState();

  pantryStore.clearItems();
  gamificationStore.reset();
  foodRescueStore.reset();

  pantryStore.replaceItems(saved.pantry);
  gamificationStore.replaceState(saved.gamification);
  foodRescueStore.replaceChallenges(saved.challenges);

  assert.deepEqual(captureState(), saved);
  assert.equal(gamificationStore.getTotalXP(), 55);

  assert.equal(foodRescueStore.getCompletedChallenges().length, 1);

  assert.deepEqual(foodRescueStore.getRescuedIngredientIds(), scenario.ingredientIds);
});

test('clears all local user data when all stores are reset', () => {
  const scenario = prepareChallenge();

  foodRescueStore.completeChallenge(scenario.completion, [], completionTime);

  pantryStore.clearItems();
  gamificationStore.reset();
  foodRescueStore.reset();

  assert.deepEqual(pantryStore.getItems(), []);
  assert.deepEqual(foodRescueStore.getChallenges(), []);
  assert.deepEqual(foodRescueStore.getRescuedIngredientIds(), []);
  assert.equal(gamificationStore.getTotalXP(), 0);
  assert.equal(gamificationStore.getStats().mealsCooked, 0);

  assert.deepEqual(gamificationStore.getCookingHistory(), []);

  assert.deepEqual(gamificationStore.getEarnedAchievements(), []);
});

// Shared cooking session date validation tests.

test('rejects future cooking sessions without changing shared state', () => {
  const original = captureState();

  const futureDate = new Date(completionTime.getTime() + 60000);

  assert.throws(
    () =>
      gamificationStore.completeCookingSession(
        makeSession({
          completedAt: futureDate.toISOString(),
        }),
        completionTime,
      ),
    /cannot be in the future/,
  );

  assert.deepEqual(captureState(), original);
});

test('uses the current system time in the actual shared store', () => {
  const original = captureState();
  const futureDate = new Date(Date.now() + 60000);

  assert.throws(
    () =>
      actualGamificationStore.completeCookingSession(
        makeSession({
          completedAt: futureDate.toISOString(),
        }),
      ),
    /cannot be in the future/,
  );

  assert.deepEqual(captureState(), original);
});
