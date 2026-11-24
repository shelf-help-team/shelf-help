/**
 * Shelf Help - Pantry Management Tests
 *
 * Verifies ingredient creation, retrieval, updating,
 * removal, validation, filtering, sorting, and summaries.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  validatePantryItem,
  createPantryItem,
  addPantryItem,
  getPantryItem,
  updatePantryItem,
  removePantryItem,
  filterPantryItems,
  sortPantryByName,
  sortPantryByExpiration,
  getPantrySummary,
} = require('../.test-build/services/pantry.js');

// Fixed date for repeatable expiration tests.
const today = new Date(2026, 10, 24, 12);

// Default ingredient used throughout the tests.
function makeIngredient(overrides = {}) {
  return {
    name: 'Spinach',
    category: 'produce',
    quantity: 2,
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

// Creates a fresh sample inventory for each test.
function makeInventory() {
  return [
    createPantryItem(makeIngredient()),
    createPantryItem(
      makeIngredient({
        name: 'Milk',
        category: 'dairy',
        expirationDate: '2026-11-27',
        allergens: ['milk'],
      }),
    ),
    createPantryItem(
      makeIngredient({
        name: 'Rice',
        category: 'grains',
        storageLocation: 'pantry',
        expirationDate: '2026-12-24',
      }),
    ),
    createPantryItem(
      makeIngredient({
        name: 'Eggs',
        category: 'other',
        expirationDate: '2026-11-23',
        allergens: ['eggs'],
      }),
    ),
    createPantryItem(
      makeIngredient({
        name: 'Sauce',
        category: 'other',
        expirationDate: null,
        expirationSource: 'unknown',
        allergenInformation: 'unknown',
      }),
    ),
  ];
}

// Ingredient creation and validation.

test('accepts valid ingredient information', () => {
  assert.doesNotThrow(() => validatePantryItem(makeIngredient()));
});

test('creates an ingredient with an ID and timestamps', () => {
  const item = createPantryItem(makeIngredient());

  assert.ok(item.id);
  assert.equal(item.name, 'Spinach');
  assert.ok(Number.isFinite(Date.parse(item.createdAt)));
  assert.equal(item.createdAt, item.updatedAt);
});

test('generates different ingredient IDs', () => {
  const first = createPantryItem(makeIngredient());
  const second = createPantryItem(makeIngredient());

  assert.notEqual(first.id, second.id);
});

test('removes unnecessary whitespace from ingredient names', () => {
  const item = createPantryItem(makeIngredient({ name: '  Spinach  ' }));

  assert.equal(item.name, 'Spinach');
});

test('removes duplicate allergens', () => {
  const item = createPantryItem(
    makeIngredient({
      allergens: ['milk', 'milk', 'eggs'],
    }),
  );

  assert.deepEqual(item.allergens, ['milk', 'eggs']);
});

test('rejects an empty ingredient name', () => {
  assert.throws(
    () => createPantryItem(makeIngredient({ name: '' })),
    /Ingredient name is required/,
  );
});

test('rejects a whitespace-only ingredient name', () => {
  assert.throws(
    () => createPantryItem(makeIngredient({ name: '   ' })),
    /Ingredient name is required/,
  );
});

test('rejects a quantity of zero', () => {
  assert.throws(
    () => createPantryItem(makeIngredient({ quantity: 0 })),
    /Quantity must be greater than zero/,
  );
});

test('rejects negative quantities', () => {
  assert.throws(
    () => createPantryItem(makeIngredient({ quantity: -2 })),
    /Quantity must be greater than zero/,
  );
});

test('rejects non-finite quantities', () => {
  for (const quantity of [NaN, Infinity, -Infinity]) {
    assert.throws(
      () => createPantryItem(makeIngredient({ quantity })),
      /Quantity must be greater than zero/,
    );
  }
});

test('accepts positive fractional quantities', () => {
  const item = createPantryItem(makeIngredient({ quantity: 0.5 }));

  assert.equal(item.quantity, 0.5);
});

test('rejects invalid expiration dates', () => {
  assert.throws(
    () => createPantryItem(makeIngredient({ expirationDate: '2026-02-30' })),
    /Expiration date must be a valid/,
  );
});

test('rejects missing dates with a known expiration source', () => {
  assert.throws(
    () => createPantryItem(makeIngredient({ expirationDate: null })),
    /Missing expiration dates must have an unknown source/,
  );
});

test('rejects recorded dates with an unknown expiration source', () => {
  assert.throws(
    () => createPantryItem(makeIngredient({ expirationSource: 'unknown' })),
    /Please specify the expiration date source/,
  );
});

test('accepts missing dates with an unknown source', () => {
  const item = createPantryItem(
    makeIngredient({
      expirationDate: null,
      expirationSource: 'unknown',
    }),
  );

  assert.equal(item.expirationDate, null);
  assert.equal(item.expirationSource, 'unknown');
});

// Pantry CRUD operations.

test('adds an ingredient without modifying the original array', () => {
  const original = [];
  const updated = addPantryItem(original, makeIngredient());

  assert.equal(original.length, 0);
  assert.equal(updated.length, 1);
  assert.equal(updated[0].name, 'Spinach');
});

test('retrieves an ingredient by ID', () => {
  const items = makeInventory();

  assert.deepEqual(getPantryItem(items, items[0].id), items[0]);
});

test('returns undefined for a nonexistent ingredient', () => {
  assert.equal(getPantryItem(makeInventory(), 'missing-id'), undefined);
});

test('updates ingredient information', () => {
  const items = makeInventory();

  const updated = updatePantryItem(items, items[0].id, {
    name: 'Baby Spinach',
    quantity: 5,
  });

  assert.equal(updated[0].name, 'Baby Spinach');
  assert.equal(updated[0].quantity, 5);
});

test('preserves the original ID and creation timestamp', () => {
  const items = makeInventory();

  const updated = updatePantryItem(items, items[0].id, {
    quantity: 5,
  });

  assert.equal(updated[0].id, items[0].id);
  assert.equal(updated[0].createdAt, items[0].createdAt);
});

test('does not modify the original ingredient during updates', () => {
  const items = makeInventory();
  const original = structuredClone(items);

  updatePantryItem(items, items[0].id, {
    quantity: 10,
  });

  assert.deepEqual(items, original);
});

test('rejects invalid ingredient updates', () => {
  const items = makeInventory();
  const original = structuredClone(items);

  assert.throws(
    () =>
      updatePantryItem(items, items[0].id, {
        quantity: -5,
      }),
    /Quantity must be greater than zero/,
  );

  assert.deepEqual(items, original);
});

test('rejects updates to nonexistent ingredients', () => {
  assert.throws(
    () =>
      updatePantryItem(makeInventory(), 'missing-id', {
        quantity: 5,
      }),
    /Ingredient not found/,
  );
});

test('removes an ingredient without modifying the original array', () => {
  const items = makeInventory();
  const removedId = items[0].id;

  const updated = removePantryItem(items, removedId);

  assert.equal(updated.length, 4);
  assert.equal(items.length, 5);
  assert.equal(getPantryItem(updated, removedId), undefined);
});

test('rejects removal of nonexistent ingredients', () => {
  assert.throws(() => removePantryItem(makeInventory(), 'missing-id'), /Ingredient not found/);
});

// Searching and filtering.

test('searches ingredients without case sensitivity', () => {
  const result = filterPantryItems(makeInventory(), {
    search: '  SPIN  ',
  });

  assert.deepEqual(
    result.map((item) => item.name),
    ['Spinach'],
  );
});

test('filters ingredients by category', () => {
  const result = filterPantryItems(makeInventory(), {
    category: 'dairy',
  });

  assert.deepEqual(
    result.map((item) => item.name),
    ['Milk'],
  );
});

test('filters ingredients by storage location', () => {
  const result = filterPantryItems(makeInventory(), {
    storageLocation: 'pantry',
  });

  assert.deepEqual(
    result.map((item) => item.name),
    ['Rice'],
  );
});

test('filters ingredients by expiration status', () => {
  const result = filterPantryItems(makeInventory(), { expirationStatus: 'expiring-soon' }, today);

  assert.deepEqual(
    result.map((item) => item.name),
    ['Spinach', 'Milk'],
  );
});

test('excludes recorded allergen conflicts', () => {
  const result = filterPantryItems(makeInventory(), {
    excludeAllergens: ['milk'],
  });

  assert.ok(!result.some((item) => item.name === 'Milk'));
});

test('excludes unknown allergen information when allergies are recorded', () => {
  const result = filterPantryItems(makeInventory(), {
    excludeAllergens: ['peanuts'],
  });

  assert.ok(!result.some((item) => item.name === 'Sauce'));
});

test('supports multiple simultaneous filters', () => {
  const result = filterPantryItems(
    makeInventory(),
    {
      storageLocation: 'refrigerator',
      expirationStatus: 'expiring-soon',
      excludeAllergens: ['milk'],
    },
    today,
  );

  assert.deepEqual(
    result.map((item) => item.name),
    ['Spinach'],
  );
});

test('returns all ingredients when no filters are supplied', () => {
  assert.equal(filterPantryItems(makeInventory()).length, 5);
});

test('returns an empty array when no ingredients match', () => {
  const result = filterPantryItems(makeInventory(), {
    search: 'Chicken',
  });

  assert.deepEqual(result, []);
});

// Inventory sorting.

test('sorts ingredients alphabetically', () => {
  const result = sortPantryByName(makeInventory());

  assert.deepEqual(
    result.map((item) => item.name),
    ['Eggs', 'Milk', 'Rice', 'Sauce', 'Spinach'],
  );
});

test('sorts by expiration date with unknown dates last', () => {
  const result = sortPantryByExpiration(makeInventory(), today);

  assert.deepEqual(
    result.map((item) => item.name),
    ['Eggs', 'Spinach', 'Milk', 'Rice', 'Sauce'],
  );
});

test('sorting does not modify the original inventory', () => {
  const items = makeInventory();
  const original = structuredClone(items);

  sortPantryByName(items);
  sortPantryByExpiration(items, today);

  assert.deepEqual(items, original);
});

// Inventory summary statistics.

test('calculates accurate pantry summary statistics', () => {
  const summary = getPantrySummary(makeInventory(), today);

  assert.deepEqual(summary, {
    totalItems: 5,
    freshItems: 1,
    expiringSoonItems: 2,
    expiredItems: 1,
    unknownExpirationItems: 1,
  });
});

test('counts pantry entries rather than ingredient quantities', () => {
  const items = [createPantryItem(makeIngredient({ quantity: 100 }))];

  const summary = getPantrySummary(items, today);

  assert.equal(summary.totalItems, 1);
  assert.equal(summary.expiringSoonItems, 1);
});

test('returns zero summary counts for an empty pantry', () => {
  assert.deepEqual(getPantrySummary([], today), {
    totalItems: 0,
    freshItems: 0,
    expiringSoonItems: 0,
    expiredItems: 0,
    unknownExpirationItems: 0,
  });
});

test('handles empty inventories when filtering and sorting', () => {
  assert.deepEqual(filterPantryItems([]), []);
  assert.deepEqual(sortPantryByName([]), []);
  assert.deepEqual(sortPantryByExpiration([], today), []);
});
