/**
 * Shelf Help - Expiration Service Tests
 *
 * Verifies expiration calculations, calendar validation,
 * expiration statuses, and user-facing labels.
 */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  getDaysUntilExpiration,
  getExpirationStatus,
  getExpirationLabel,
  getExpiringSoonItems,
  getExpiredItems,
  formatLongDate,
} = require('../.test-build/services/expiration.js');

// Fixed local date for consistent, repeatable tests.
const today = new Date(2026, 10, 24, 12, 0, 0);

// Days remaining calculations.

test('calculates days remaining before expiration', () => {
  assert.equal(getDaysUntilExpiration('2026-11-27', today), 3);
});

test('returns zero when an ingredient expires today', () => {
  assert.equal(getDaysUntilExpiration('2026-11-24', today), 0);
});

test('returns negative days for expired ingredients', () => {
  assert.equal(getDaysUntilExpiration('2026-11-22', today), -2);
});

test('returns null for missing expiration dates', () => {
  assert.equal(getDaysUntilExpiration(null, today), null);
});

test('rejects invalid calendar dates', () => {
  assert.equal(getDaysUntilExpiration('2026-02-30', today), null);
});

test('rejects incorrectly formatted dates', () => {
  assert.equal(getDaysUntilExpiration('11/27/2026', today), null);
});

test('rejects an invalid current date', () => {
  assert.equal(getDaysUntilExpiration('2026-11-27', new Date('invalid')), null);
});

test('calculates expiration across month boundaries', () => {
  assert.equal(getDaysUntilExpiration('2026-12-01', today), 7);
});

test('calculates expiration across year boundaries', () => {
  const december = new Date(2026, 11, 31, 12);

  assert.equal(getDaysUntilExpiration('2027-01-01', december), 1);
});

test('handles valid leap-year dates', () => {
  const february = new Date(2028, 1, 28, 12);

  assert.equal(getDaysUntilExpiration('2028-02-29', february), 1);
});

// Expiration status classification.

test('classifies ingredients beyond three days as fresh', () => {
  assert.equal(getExpirationStatus('2026-11-28', today), 'fresh');
});

test('classifies ingredients within three days as expiring soon', () => {
  assert.equal(getExpirationStatus('2026-11-27', today), 'expiring-soon');
});

test('classifies ingredients expiring today as expiring soon', () => {
  assert.equal(getExpirationStatus('2026-11-24', today), 'expiring-soon');
});

test('classifies past expiration dates as expired', () => {
  assert.equal(getExpirationStatus('2026-11-23', today), 'expired');
});

test('classifies missing dates as unknown', () => {
  assert.equal(getExpirationStatus(null, today), 'unknown');
});

// User-facing expiration labels.

test('generates the correct expiration labels', () => {
  assert.equal(getExpirationLabel('2026-11-24', today), 'Expires today');

  assert.equal(getExpirationLabel('2026-11-25', today), 'Expires tomorrow');

  assert.equal(getExpirationLabel('2026-11-27', today), 'Expires in 3 days');

  assert.equal(getExpirationLabel('2026-11-23', today), 'Expired 1 day ago');

  assert.equal(getExpirationLabel('2026-11-22', today), 'Expired 2 days ago');

  assert.equal(getExpirationLabel(null, today), 'Expiration unknown');
});

// Sample pantry inventory for filtering tests.
const pantryItems = [
  { id: '1', name: 'Milk', expirationDate: '2026-11-27' },
  { id: '2', name: 'Spinach', expirationDate: '2026-11-25' },
  { id: '3', name: 'Rice', expirationDate: '2026-12-24' },
  { id: '4', name: 'Eggs', expirationDate: '2026-11-23' },
  { id: '5', name: 'Sauce', expirationDate: null },
  { id: '6', name: 'Bread', expirationDate: '2026-11-24' },
];

test('returns expiring ingredients in urgency order', () => {
  const result = getExpiringSoonItems(pantryItems, today);

  assert.deepEqual(
    result.map((item) => item.name),
    ['Bread', 'Spinach', 'Milk'],
  );
});

test('returns only expired ingredients', () => {
  const result = getExpiredItems(pantryItems, today);

  assert.deepEqual(
    result.map((item) => item.name),
    ['Eggs'],
  );
});

test('does not modify the original pantry inventory', () => {
  const original = structuredClone(pantryItems);

  getExpiringSoonItems(pantryItems, today);
  getExpiredItems(pantryItems, today);

  assert.deepEqual(pantryItems, original);
});

test('handles an empty pantry', () => {
  assert.deepEqual(getExpiringSoonItems([], today), []);
  assert.deepEqual(getExpiredItems([], today), []);
});

test('formats dates for the pantry item form', () => {
  assert.equal(formatLongDate('2026-12-08'), 'Dec 8, 2026');
  assert.equal(formatLongDate('2027-01-31'), 'Jan 31, 2027');
  assert.equal(formatLongDate('2026-02-30'), '2026-02-30');
});
