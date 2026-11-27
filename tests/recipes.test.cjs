/**
 * Shelf Help - Recipe Service Tests
 *
 * Verifies allergy exclusions, pantry matching, ranking,
 * and the "Uses your …" label.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { getRecipeRecommendations, getUsesLabel } = require('../.test-build/services/recipes.js');

// Fixed local date for consistent, repeatable tests.
const today = new Date(2026, 10, 24, 12, 0, 0);

function pantryItem(name, expirationDate) {
  return {
    id: name,
    name,
    category: 'other',
    quantity: 1,
    unit: 'count',
    storageLocation: 'pantry',
    expirationDate,
    expirationSource: expirationDate ? 'package' : 'unknown',
    allergens: [],
    allergenInformation: 'known',
    source: 'manual',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };
}

function recipe(id, ingredients, allergens = []) {
  return {
    id,
    title: id,
    image: null,
    difficulty: 'Beginner',
    timeMinutes: 10,
    ingredients,
    steps: [],
    equipment: [],
    allergens,
  };
}

const ids = (recommendations) => recommendations.map(({ recipe }) => recipe.id);

test('excludes recipes containing the user’s allergens', () => {
  const recipes = [recipe('toast', ['Bread'], ['wheat']), recipe('salad', ['Lettuce'])];

  assert.deepEqual(ids(getRecipeRecommendations(recipes, [], ['wheat'], today)), ['salad']);
});

test('ranks recipes using expiring items first', () => {
  const pantry = [pantryItem('Rice', '2026-12-30'), pantryItem('Eggs', '2026-11-26')];
  const recipes = [recipe('rice-bowl', ['Rice']), recipe('omelette', ['Eggs'])];

  assert.deepEqual(ids(getRecipeRecommendations(recipes, pantry, [], today)), [
    'omelette',
    'rice-bowl',
  ]);
});

test('then ranks by pantry items used, then by fewest missing ingredients', () => {
  const pantry = [pantryItem('Rice', '2026-12-30'), pantryItem('Beans', '2026-12-30')];
  const recipes = [
    recipe('long', ['Tofu', 'Kale', 'Leeks']),
    recipe('short', ['Tofu']),
    recipe('rice-and-beans', ['Rice', 'Beans']),
  ];

  assert.deepEqual(ids(getRecipeRecommendations(recipes, pantry, [], today)), [
    'rice-and-beans',
    'short',
    'long',
  ]);
});

test('keeps the original order for ties', () => {
  const recipes = [recipe('first', ['Tofu']), recipe('second', ['Kale'])];

  assert.deepEqual(ids(getRecipeRecommendations(recipes, [], [], today)), ['first', 'second']);
});

test('ignores expired pantry items when matching', () => {
  const pantry = [pantryItem('Milk', '2026-11-20')];
  const [result] = getRecipeRecommendations([recipe('latte', ['Milk'])], pantry, [], today);

  assert.deepEqual(result.usesItems, []);
  assert.deepEqual(result.missingIngredients, ['Milk']);
});

test('matches ingredient names regardless of case and spacing', () => {
  const pantry = [pantryItem(' eggs ', '2026-11-26')];
  const [result] = getRecipeRecommendations([recipe('omelette', ['Eggs'])], pantry, [], today);

  assert.equal(result.usesItems.length, 1);
});

test('labels up to two used items, soonest-expiring first', () => {
  const pantry = [
    pantryItem('Eggs', '2026-11-26'),
    pantryItem('Milk', '2026-11-25'),
    pantryItem('Butter', '2026-12-20'),
  ];
  const [result] = getRecipeRecommendations(
    [recipe('french-toast', ['Bread', 'Eggs', 'Milk', 'Butter'])],
    pantry,
    [],
    today,
  );

  assert.equal(getUsesLabel(result), 'Uses your milk + eggs');
});

test('returns no label when nothing from the pantry is used', () => {
  const [result] = getRecipeRecommendations([recipe('pasta', ['Pasta'])], [], [], today);

  assert.equal(getUsesLabel(result), null);
});
