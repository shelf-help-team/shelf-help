/**
 * Shelf Help - Cooking Skills Service Tests
 *
 * Verifies technique grouping, the recommended next technique,
 * and skill labels.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  SKILL_CATEGORIES,
  TECHNIQUES,
  getCategoryProgress,
  getNextTechnique,
  getSkillLabel,
} = require('../.test-build/services/skills.js');

test('assigns every technique to exactly one existing category', () => {
  const categoryIds = SKILL_CATEGORIES.map(({ id }) => id);
  const techniques = TECHNIQUES.map(({ technique }) => technique);

  assert.equal(new Set(techniques).size, techniques.length);
  for (const { category } of TECHNIQUES) {
    assert.ok(categoryIds.includes(category));
  }
});

test('counts practiced techniques per category', () => {
  const progress = getCategoryProgress(['chopping', 'boiling', 'baking']);

  assert.deepEqual(
    progress.map(({ id, completed, total }) => [id, completed, total]),
    [
      ['kitchen-basics', 2, 3],
      ['cooking-techniques', 0, 3],
      ['sauces-flavor', 0, 3],
      ['baking-essentials', 1, 1],
    ],
  );
});

test('category totals add up to every technique', () => {
  const total = getCategoryProgress([]).reduce((sum, category) => sum + category.total, 0);

  assert.equal(total, TECHNIQUES.length);
});

test('recommends the first unpracticed technique', () => {
  assert.equal(getNextTechnique([]).technique, 'chopping');
  assert.equal(getNextTechnique(['chopping', 'boiling', 'steaming']).technique, 'sauteing');
});

test('recommends nothing once every technique is practiced', () => {
  assert.equal(getNextTechnique(TECHNIQUES.map(({ technique }) => technique)), null);
});

test('maps levels to skill labels', () => {
  assert.equal(getSkillLabel(1), 'Beginner');
  assert.equal(getSkillLabel(2), 'Beginner');
  assert.equal(getSkillLabel(3), 'Intermediate');
  assert.equal(getSkillLabel(4), 'Intermediate');
  assert.equal(getSkillLabel(5), 'Advanced');
});
