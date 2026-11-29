/**
 * Shelf Help - Ingredient Name Matching Tests
 *
 * Verifies that recipe ingredients only show as "In pantry" when they
 * are the same food. A wrong "In pantry" is worse than a wrong "Need".
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { namesMatch } = require('../.test-build/services/ingredientNames.js');

// Asserts every [pantry, recipe] pair matches (or doesn't).
function expectMatches(pairs, expected) {
  for (const [pantry, recipe] of pairs) {
    assert.equal(
      namesMatch(pantry, recipe),
      expected,
      `"${pantry}" vs "${recipe}" should ${expected ? '' : 'not '}match`,
    );
  }
}

test('matches the same food with different size, case or plural', () => {
  expectMatches(
    [
      ['eggs', 'large eggs'],
      ['egg', 'Eggs'],
      ['eggs', 'beaten eggs'],
      ['milk', 'whole milk'],
      ['milk', 'low-fat milk'],
      ['tomato', 'tomatoes'],
      ['berry', 'Fresh Berries'],
      ['onion', 'chopped onions'],
      ['butter', 'unsalted butter'],
      ['flour', 'all-purpose flour'],
      ['olive oil', 'extra virgin olive oil'],
      ['chicken breast', 'boneless skinless chicken breasts'],
      ['cheddar cheese', 'shredded cheddar cheese'],
      ['garlic', 'minced garlic'],
    ],
    true,
  );
});

test('does not match eggs to foods that only contain the word', () => {
  expectMatches(
    [
      ['eggs', 'Cadbury eggs'],
      ['eggs', 'egg noodles'],
      ['eggs', 'chocolate eggs'],
      ['eggs', 'egg whites'],
    ],
    false,
  );
});

test('does not match milk to other milks or milk products', () => {
  expectMatches(
    [
      ['milk', 'coconut milk'],
      ['milk', 'milk chocolate'],
      ['milk', 'almond milk'],
      ['milk', 'chocolate milk'],
      ['milk', 'condensed milk'],
      ['milk', 'milk powder'],
    ],
    false,
  );
});

test('does not match when either side adds a different-food word', () => {
  expectMatches(
    [
      ['peanuts', 'peanut butter'],
      ['butter', 'peanut butter'],
      ['tomato', 'tomato sauce'],
      ['tomatoes', 'sun-dried tomatoes'],
      ['garlic', 'garlic powder'],
      ['chicken', 'chicken broth'],
      ['strawberry', 'strawberry flavored yogurt'],
      ['bacon', 'bacon fat'],
      ['cheese', 'cream cheese'],
      ['cheese', 'cheddar cheese'],
      ['cheddar cheese', 'cheese'],
      ['red pepper', 'pepper'],
      ['salt', 'salt and pepper'],
      ['beef', 'chicken'],
    ],
    false,
  );
});

test('does not match empty or missing names', () => {
  expectMatches(
    [
      ['', 'milk'],
      ['milk', ''],
      [null, 'milk'],
      ['milk', undefined],
      ['fresh', 'large'],
    ],
    false,
  );
});
