/**
 * Shelf Help - Pantry Item Form Tests
 *
 * Verifies the Add item / Edit item form values: estimates,
 * date stepping, allergen choices, and conversion to pantry items.
 */

const assert = require('node:assert/strict');
const test = require('node:test');

const { validatePantryItem } = require('../.test-build/services/pantry.js');
const {
  CATEGORY_SHELF_LIFE_DAYS,
  newPantryForm,
  pantryFormFromItem,
  pantryFormToItem,
  stepDays,
  toggleAllergen,
  withAllergensUnknown,
  withCategory,
  withNoAllergens,
  withUnknownDate,
} = require('../.test-build/services/pantryForm.js');

const today = new Date(2026, 10, 27); // 27 Nov 2026, local time

function savedItem(overrides = {}) {
  return {
    id: 'item-1',
    name: 'Milk',
    category: 'dairy',
    quantity: 2,
    unit: 'l',
    storageLocation: 'refrigerator',
    expirationDate: '2026-12-01',
    expirationSource: 'package',
    allergens: ['milk'],
    allergenInformation: 'known',
    source: 'scan',
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
    ...overrides,
  };
}

test('a new form estimates the date from its category', () => {
  const form = newPantryForm('dairy');

  assert.equal(form.days, CATEGORY_SHELF_LIFE_DAYS.dairy);
  assert.equal(form.expirationSource, 'estimated');
  assert.equal(form.storageLocation, 'refrigerator');
  assert.equal(form.allergenInformation, 'unknown');
  assert.equal(form.source, 'manual');
});

test('every category has a positive shelf-life estimate', () => {
  for (const days of Object.values(CATEGORY_SHELF_LIFE_DAYS)) {
    assert.ok(Number.isInteger(days) && days > 0);
  }
});

test('changing category re-estimates a date the user has not set', () => {
  const form = withCategory(newPantryForm('other'), 'meat', true);

  assert.equal(form.category, 'meat');
  assert.equal(form.days, CATEGORY_SHELF_LIFE_DAYS.meat);
  assert.equal(form.storageLocation, 'refrigerator');
});

test('changing category keeps a date the user set', () => {
  const stepped = stepDays(newPantryForm('other'), 1);
  const form = withCategory(stepped, 'meat', true);

  assert.equal(form.days, stepped.days);
  assert.equal(form.expirationSource, 'manual');
});

test('changing category keeps the date when not re-estimating', () => {
  const form = withCategory(pantryFormFromItem(savedItem(), today), 'frozen', false);

  assert.equal(form.days, 4);
  assert.equal(form.storageLocation, 'freezer');
});

test('stepping moves by a day, or a week past two weeks, and marks the date manual', () => {
  const form = { ...newPantryForm('other'), days: 3 };

  assert.equal(stepDays(form, 1).days, 4);
  assert.equal(stepDays(form, -1).days, 2);
  assert.equal(stepDays({ ...form, days: 14 }, 1).days, 21);
  assert.equal(stepDays({ ...form, days: 14 }, -1).days, 13);
  assert.equal(stepDays({ ...form, days: 21 }, -1).days, 14);
  assert.equal(stepDays(form, 1).expirationSource, 'manual');
});

test('stepping an unknown date starts from the category estimate', () => {
  const form = stepDays(withUnknownDate(newPantryForm('produce')), 1);

  assert.equal(form.days, CATEGORY_SHELF_LIFE_DAYS.produce);
  assert.equal(form.expirationSource, 'manual');
});

test('stepping stays within the allowed range', () => {
  const form = newPantryForm('other');

  assert.equal(stepDays({ ...form, days: 730 }, 1).days, 730);
  assert.equal(stepDays({ ...form, days: -365 }, -1).days, -365);
});

test('allergen choices record known and unknown information', () => {
  let form = newPantryForm();

  form = toggleAllergen(form, 'eggs');
  assert.deepEqual(form.allergens, ['eggs']);
  assert.equal(form.allergenInformation, 'known');

  form = toggleAllergen(form, 'eggs');
  assert.deepEqual(form.allergens, []);
  assert.equal(form.allergenInformation, 'known');

  form = withAllergensUnknown(toggleAllergen(form, 'soy'));
  assert.deepEqual(form.allergens, []);
  assert.equal(form.allergenInformation, 'unknown');

  form = withNoAllergens(toggleAllergen(form, 'soy'));
  assert.deepEqual(form.allergens, []);
  assert.equal(form.allergenInformation, 'known');
});

test('a filled-in new form becomes a valid pantry item', () => {
  const item = pantryFormToItem(
    { ...newPantryForm('produce'), name: '  Spinach ', quantity: '1,5', unit: 'package' },
    today,
  );

  assert.equal(item.name, 'Spinach');
  assert.equal(item.quantity, 1.5);
  assert.equal(item.expirationDate, '2026-12-02');
  assert.equal(item.expirationSource, 'estimated');
  assert.doesNotThrow(() => validatePantryItem(item));
});

test('an unknown date becomes a null date with an unknown source', () => {
  const item = pantryFormToItem({ ...withUnknownDate(newPantryForm()), name: 'Sauce' }, today);

  assert.equal(item.expirationDate, null);
  assert.equal(item.expirationSource, 'unknown');
  assert.doesNotThrow(() => validatePantryItem(item));
});

test('bad names and quantities are left for validation to reject', () => {
  const blank = pantryFormToItem(newPantryForm(), today);
  assert.throws(() => validatePantryItem(blank), /name is required/);

  for (const quantity of ['', '0', '-1', 'abc']) {
    const item = pantryFormToItem({ ...newPantryForm(), name: 'Rice', quantity }, today);
    assert.throws(() => validatePantryItem(item), /Quantity/);
  }
});

test('an existing item round-trips through the form unchanged', () => {
  const original = savedItem();
  const item = pantryFormToItem(pantryFormFromItem(original, today), today);

  assert.equal(item.name, original.name);
  assert.equal(item.quantity, original.quantity);
  assert.equal(item.unit, original.unit);
  assert.equal(item.expirationDate, original.expirationDate);
  assert.equal(item.expirationSource, 'package');
  assert.deepEqual(item.allergens, original.allergens);
  assert.equal(item.source, 'scan');
});

test('an existing item with no date opens as unknown', () => {
  const form = pantryFormFromItem(
    savedItem({ expirationDate: null, expirationSource: 'unknown' }),
    today,
  );

  assert.equal(form.days, null);
  assert.equal(form.expirationSource, 'unknown');
});
