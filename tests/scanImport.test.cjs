const assert = require('node:assert/strict');
const test = require('node:test');

const { namesMatch } = require('../.test-build/services/ingredientNames.js');
const { validatePantryItem } = require('../.test-build/services/pantry.js');
const {
  categoryFromScan,
  clampShelfLife,
  pantryItemsUsedBy,
  shelfLifeToDate,
  storageForCategory,
  toNewPantryItem,
  toSearchPantry,
} = require('../.test-build/services/scanImport.js');

const today = new Date(2026, 10, 27); // 27 Nov 2026, local time

function pantryItem(name, expirationDate) {
  return {
    ...toNewPantryItem({ name }, 'scan', today),
    id: name,
    createdAt: '2026-11-27T00:00:00.000Z',
    updatedAt: '2026-11-27T00:00:00.000Z',
    expirationDate,
    expirationSource: expirationDate === null ? 'unknown' : 'estimated',
  };
}

test('namesMatch ignores plurals, size words and word order', () => {
  assert.equal(namesMatch('egg', 'large eggs'), true);
  assert.equal(namesMatch('whole milk', 'milk'), true);
  assert.equal(namesMatch('tomato', 'Tomatoes'), true);
  assert.equal(namesMatch('beef', 'chicken'), false);
  assert.equal(namesMatch('', 'milk'), false);
});

test('shelfLifeToDate adds days to the local calendar date', () => {
  assert.equal(shelfLifeToDate(0, today), '2026-11-27');
  assert.equal(shelfLifeToDate(7, today), '2026-12-04');
  assert.equal(shelfLifeToDate(35, today), '2027-01-01');
});

test('clampShelfLife keeps estimates sensible', () => {
  assert.equal(clampShelfLife(null), 7);
  assert.equal(clampShelfLife(undefined), 7);
  assert.equal(clampShelfLife(0), 1);
  assert.equal(clampShelfLife(2.6), 3);
  assert.equal(clampShelfLife(99999), 730);
});

test('categoryFromScan maps Gemini words onto pantry categories', () => {
  assert.equal(categoryFromScan('Dairy'), 'dairy');
  assert.equal(categoryFromScan('condiments'), 'spices');
  assert.equal(categoryFromScan('snacks'), 'other');
  assert.equal(categoryFromScan(null), 'other');
});

test('storageForCategory picks a likely storage place', () => {
  assert.equal(storageForCategory('dairy'), 'refrigerator');
  assert.equal(storageForCategory('frozen'), 'freezer');
  assert.equal(storageForCategory('grains'), 'pantry');
});

test('toNewPantryItem passes pantry validation and is marked as estimated', () => {
  const scanned = toNewPantryItem(
    { name: '  Whole Milk ', shelfLifeDays: 6, category: 'dairy' },
    'scan',
    today,
  );

  assert.doesNotThrow(() => validatePantryItem(scanned));
  assert.equal(scanned.name, 'whole milk');
  assert.equal(scanned.expirationDate, '2026-12-03');
  assert.equal(scanned.expirationSource, 'estimated');
  assert.equal(scanned.allergenInformation, 'unknown');
  assert.equal(scanned.storageLocation, 'refrigerator');

  const manual = toNewPantryItem({ name: 'rice' }, 'manual', today);

  assert.doesNotThrow(() => validatePantryItem(manual));
  assert.equal(manual.source, 'manual');
  assert.equal(manual.expirationDate, '2026-12-04');
});

test('toSearchPantry drops expired items and reports days left', () => {
  const result = toSearchPantry(
    [
      pantryItem('egg', '2026-11-29'),
      pantryItem('old yogurt', '2026-11-20'),
      pantryItem('salt', null),
    ],
    today,
  );

  assert.deepEqual(result, [
    { name: 'egg', daysUntilExpiry: 2 },
    { name: 'salt', daysUntilExpiry: null },
  ]);
});

test('pantryItemsUsedBy finds pantry items a recipe uses', () => {
  const items = [pantryItem('egg', '2026-11-29'), pantryItem('bacon', '2026-11-30')];
  const used = pantryItemsUsedBy(['large eggs', 'butter'], items);

  assert.deepEqual(
    used.map((item) => item.name),
    ['egg'],
  );
});
