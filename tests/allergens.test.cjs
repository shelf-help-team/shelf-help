/**
 * Shelf Help - Allergen Service Tests
 *
 * Verifies recorded allergen matching, missing information,
 * ingredient filtering, and safety-related warnings.
 *
 * These tests verify software behavior, not actual food safety.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  ALLERGEN_LABELS,
  ALLERGEN_DISCLAIMER,
  getMatchingAllergens,
  checkIngredientAllergens,
  getAllergenConflicts,
  getUnknownAllergenItems,
  filterIngredientsByAllergies,
} = require('../.test-build/services/allergens.js');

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
    createdAt: '2026-11-24T12:00:00.000Z',
    updatedAt: '2026-11-24T12:00:00.000Z',
    ...overrides,
  };
}

// Creates sample ingredients with different allergen information.
function makeInventory() {
  return [
    makeIngredient({
      id: '1',
      name: 'Spinach',
    }),
    makeIngredient({
      id: '2',
      name: 'Milk',
      allergens: ['milk'],
    }),
    makeIngredient({
      id: '3',
      name: 'Peanut Butter',
      allergens: ['peanuts'],
    }),
    makeIngredient({
      id: '4',
      name: 'Bread',
      allergens: ['wheat', 'soy'],
    }),
    makeIngredient({
      id: '5',
      name: 'Homemade Sauce',
      allergenInformation: 'unknown',
    }),
  ];
}

// Allergen definitions and matching.

test('provides labels for all nine supported allergens', () => {
  const expected = [
    'milk',
    'eggs',
    'fish',
    'shellfish',
    'tree-nuts',
    'peanuts',
    'wheat',
    'soy',
    'sesame',
  ];

  assert.deepEqual(Object.keys(ALLERGEN_LABELS).sort(), expected.sort());
});

test('detects a single matching allergen', () => {
  assert.deepEqual(getMatchingAllergens(['milk'], ['milk']), ['milk']);
});

test('detects multiple matching allergens', () => {
  assert.deepEqual(getMatchingAllergens(['milk', 'wheat', 'soy'], ['milk', 'soy']), [
    'milk',
    'soy',
  ]);
});

test('does not report unrelated allergens as matches', () => {
  assert.deepEqual(getMatchingAllergens(['milk'], ['peanuts']), []);
});

test('does not return duplicate allergen matches', () => {
  assert.deepEqual(getMatchingAllergens(['milk', 'milk', 'eggs'], ['milk', 'milk']), ['milk']);
});

test('handles an empty ingredient allergen list', () => {
  assert.deepEqual(getMatchingAllergens([], ['milk']), []);
});

test('handles an empty user allergy list', () => {
  assert.deepEqual(getMatchingAllergens(['milk', 'eggs'], []), []);
});

test('distinguishes peanuts from tree nuts', () => {
  assert.deepEqual(getMatchingAllergens(['peanuts'], ['tree-nuts']), []);
});

test('distinguishes fish from shellfish', () => {
  assert.deepEqual(getMatchingAllergens(['fish'], ['shellfish']), []);
});

// Individual ingredient checks.

test('reports detected status for a recorded allergy conflict', () => {
  const item = makeIngredient({
    name: 'Milk',
    allergens: ['milk'],
  });

  const result = checkIngredientAllergens(item, ['milk']);

  assert.equal(result.status, 'detected');
  assert.deepEqual(result.matchedAllergens, ['milk']);
});

test('includes ingredient and allergen names in warnings', () => {
  const item = makeIngredient({
    name: 'Peanut Butter',
    allergens: ['peanuts'],
  });

  const result = checkIngredientAllergens(item, ['peanuts']);

  assert.match(result.message, /Peanut Butter/);
  assert.match(result.message, /Peanuts/);
});

test('reports multiple allergens in a warning', () => {
  const item = makeIngredient({
    allergens: ['milk', 'wheat'],
  });

  const result = checkIngredientAllergens(item, ['milk', 'wheat']);

  assert.equal(result.status, 'detected');
  assert.match(result.message, /Milk/);
  assert.match(result.message, /Wheat/);
});

test('reports unknown status when allergen information is missing', () => {
  const item = makeIngredient({
    allergenInformation: 'unknown',
  });

  const result = checkIngredientAllergens(item, ['peanuts']);

  assert.equal(result.status, 'unknown');
  assert.deepEqual(result.matchedAllergens, []);
});

test('reports unknown information even without recorded allergies', () => {
  const item = makeIngredient({
    allergenInformation: 'unknown',
  });

  const result = checkIngredientAllergens(item, []);

  assert.equal(result.status, 'unknown');
});

test('prioritizes known conflicts over unknown information', () => {
  const item = makeIngredient({
    allergens: ['milk'],
    allergenInformation: 'unknown',
  });

  const result = checkIngredientAllergens(item, ['milk']);

  assert.equal(result.status, 'detected');
  assert.deepEqual(result.matchedAllergens, ['milk']);
});

test('reports no-match when recorded allergens do not conflict', () => {
  const item = makeIngredient({
    allergens: ['milk'],
  });

  const result = checkIngredientAllergens(item, ['peanuts']);

  assert.equal(result.status, 'no-match');
  assert.deepEqual(result.matchedAllergens, []);
});

test('requires verification even when no allergens match', () => {
  const result = checkIngredientAllergens(makeIngredient(), ['peanuts']);

  assert.equal(result.status, 'no-match');
  assert.match(result.message, /verify/i);
});

// Inventory-level allergen checks.

test('returns ingredients with recorded allergen conflicts', () => {
  const result = getAllergenConflicts(makeInventory(), ['milk', 'peanuts']);

  assert.deepEqual(
    result.map((item) => item.name),
    ['Milk', 'Peanut Butter'],
  );
});

test('returns ingredients with unknown allergen information', () => {
  const result = getUnknownAllergenItems(makeInventory());

  assert.deepEqual(
    result.map((item) => item.name),
    ['Homemade Sauce'],
  );
});

test('returns no conflicts when no allergies are recorded', () => {
  assert.deepEqual(getAllergenConflicts(makeInventory(), []), []);
});

// Recipe ingredient filtering.

test('excludes known conflicts and unknown information', () => {
  const result = filterIngredientsByAllergies(makeInventory(), ['milk', 'peanuts']);

  assert.deepEqual(
    result.map((item) => item.name),
    ['Spinach', 'Bread'],
  );
});

test('excludes unknown information even without a known conflict', () => {
  const result = filterIngredientsByAllergies(makeInventory(), ['shellfish']);

  assert.equal(result.length, 4);

  assert.ok(!result.some((item) => item.allergenInformation === 'unknown'));
});

test('supports multiple allergy preferences', () => {
  const result = filterIngredientsByAllergies(makeInventory(), ['milk', 'peanuts', 'wheat']);

  assert.deepEqual(
    result.map((item) => item.name),
    ['Spinach'],
  );
});

test('returns all ingredients when no allergies are recorded', () => {
  const items = makeInventory();

  const result = filterIngredientsByAllergies(items, []);

  assert.deepEqual(result, items);
  assert.notStrictEqual(result, items);
});

test('does not modify the original pantry inventory', () => {
  const items = makeInventory();
  const original = structuredClone(items);

  getAllergenConflicts(items, ['milk']);
  getUnknownAllergenItems(items);
  filterIngredientsByAllergies(items, ['milk']);

  assert.deepEqual(items, original);
});

test('handles an empty pantry inventory', () => {
  assert.deepEqual(getAllergenConflicts([], ['milk']), []);
  assert.deepEqual(getUnknownAllergenItems([]), []);
  assert.deepEqual(filterIngredientsByAllergies([], ['milk']), []);
});

// Safety disclaimer.

test('provides a disclaimer explaining allergen limitations', () => {
  assert.match(ALLERGEN_DISCLAIMER, /may miss allergens/i);
  assert.match(ALLERGEN_DISCLAIMER, /cross-contact/i);
  assert.match(ALLERGEN_DISCLAIMER, /cannot guarantee/i);
});
