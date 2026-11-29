/**
 * Shelf Help - Ingredient Name Matching
 *
 * Loose matching between ingredient names ("large eggs" vs "egg",
 * "whole milk" vs "milk"). Used to tell which pantry items a recipe uses.
 */

const SKIP_WORDS = new Set([
  'fresh',
  'large',
  'small',
  'medium',
  'whole',
  'chopped',
  'diced',
  'sliced',
  'minced',
  'ground',
  'dried',
  'frozen',
  'cooked',
  'raw',
  'organic',
  'boneless',
  'skinless',
  'extra',
  'virgin',
  'of',
  'and',
  'or',
  'the',
  'a',
  'plain',
  'low',
  'fat',
  'reduced',
  'unsalted',
  'salted',
  'optional',
]);

function singular(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith('oes')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/** Splits a name into lowercase, singular, meaningful words. */
export function nameTokens(name: string | null | undefined): string[] {
  if (!name?.trim()) return [];

  return name
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length > 0 && !SKIP_WORDS.has(word))
    .map(singular);
}

/** True when every word of the shorter name appears in the longer one. */
export function namesMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const tokensA = nameTokens(a);
  const tokensB = nameTokens(b);

  if (tokensA.length === 0 || tokensB.length === 0) return false;

  const [shorter, longer] =
    tokensA.length <= tokensB.length ? [tokensA, tokensB] : [tokensB, tokensA];

  return shorter.every((word) => longer.includes(word));
}
