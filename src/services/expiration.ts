/**
 * Shelf Help - Expiration Service
 *
 * Calculates days remaining, determines expiration statuses,
 * and identifies ingredients that should be prioritized.
 *
 * Expiration dates are informational and do not guarantee
 * that an ingredient is safe to consume.
 */

import type { ExpirationStatus, PantryItem } from '../types/pantry';

// Ingredients within three days of their recorded date
// are classified as expiring soon.
export const EXPIRING_SOON_DAYS = 3;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Converts a YYYY-MM-DD date into a UTC timestamp.
 * Returns null for missing or invalid dates.
 */
function parseDate(date: string | null): number | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  // Reject invalid calendar dates, such as February 30.
  if (parsed.toISOString().slice(0, 10) !== date) {
    return null;
  }

  return parsed.getTime();
}

/**
 * Calculates the number of calendar days until expiration.
 *
 * Positive: days remaining.
 * Zero: recorded expiration date is today.
 * Negative: recorded expiration date has passed.
 * Null: expiration date is missing or invalid.
 */
export function getDaysUntilExpiration(
  expirationDate: string | null,
  today: Date = new Date(),
): number | null {
  const expiration = parseDate(expirationDate);

  if (expiration === null || Number.isNaN(today.getTime())) {
    return null;
  }

  // Use the user's local calendar date while avoiding
  // daylight-saving time and time-zone calculation issues.
  const currentDate = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());

  return Math.round((expiration - currentDate) / MS_PER_DAY);
}

/**
 * Determines an ingredient's date-based expiration status.
 */
export function getExpirationStatus(
  expirationDate: string | null,
  today: Date = new Date(),
): ExpirationStatus {
  const daysRemaining = getDaysUntilExpiration(expirationDate, today);

  if (daysRemaining === null) {
    return 'unknown';
  }

  if (daysRemaining < 0) {
    return 'expired';
  }

  if (daysRemaining <= EXPIRING_SOON_DAYS) {
    return 'expiring-soon';
  }

  return 'fresh';
}

/**
 * Returns a readable expiration label for the user interface.
 */
export function getExpirationLabel(
  expirationDate: string | null,
  today: Date = new Date(),
): string {
  const days = getDaysUntilExpiration(expirationDate, today);

  if (days === null) {
    return 'Expiration unknown';
  }

  if (days < 0) {
    const overdue = Math.abs(days);

    return `Expired ${overdue} day${overdue === 1 ? '' : 's'} ago`;
  }

  if (days === 0) {
    return 'Expires today';
  }

  if (days === 1) {
    return 'Expires tomorrow';
  }

  return `Expires in ${days} days`;
}

/**
 * Returns ingredients approaching their recorded expiration
 * dates, ordered from most urgent to least urgent.
 *
 * Expired items and items with unknown dates are excluded.
 * Additional food-safety checks are required before cooking.
 */
export function getExpiringSoonItems(items: PantryItem[], today: Date = new Date()): PantryItem[] {
  return items
    .filter((item) => getExpirationStatus(item.expirationDate, today) === 'expiring-soon')
    .sort((a, b) => {
      const daysA = getDaysUntilExpiration(a.expirationDate, today) ?? Infinity;

      const daysB = getDaysUntilExpiration(b.expirationDate, today) ?? Infinity;

      return daysA - daysB;
    });
}

/**
 * Returns ingredients whose recorded expiration dates
 * have already passed.
 */
export function getExpiredItems(items: PantryItem[], today: Date = new Date()): PantryItem[] {
  return items.filter((item) => getExpirationStatus(item.expirationDate, today) === 'expired');
}

/**
 * Formats a YYYY-MM-DD date as MM-DD, the short form used on
 * chips and pantry cards ("exp: 10-11").
 */
export function formatMonthDay(date: string): string {
  return date.slice(5);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats a YYYY-MM-DD date as "Dec 8, 2026" for the pantry item form.
 * Invalid dates are returned unchanged.
 */
export function formatLongDate(date: string): string {
  if (parseDate(date) === null) return date;

  const [year, month, day] = date.split('-').map(Number);

  return `${MONTHS[month - 1]} ${day}, ${year}`;
}
