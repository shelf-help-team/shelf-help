/**
 * Shelf Help - Ingredient Name Matching
 *
 * Strict matching between ingredient names ("large eggs" vs "egg",
 * "whole milk" vs "milk"). Used to tell which pantry items a recipe uses.
 *
 * Names match only when they have the same words once size, prep and
 * filler words are dropped. Any other extra word ("Cadbury eggs", "egg
 * noodles", "coconut milk") makes it a different food, so it does not
 * match. Saying an item is in the pantry when it isn't is worse than
 * the reverse, so unsure cases don't match.
 *
 * Not used for allergy checks; those stay deliberately broad.
 */

// Words that describe size, prep or quality without changing the food.
// Only add a word here if "<word> X" is always still X.
const SKIP_WORDS = new Set([
  // Size
  'large',
  'small',
  'medium',
  'jumbo',
  // Freshness and quality
  'fresh',
  'freshly',
  'organic',
  'pure',
  'plain',
  'whole',
  // Cut and prep
  'chopped',
  'diced',
  'sliced',
  'minced',
  'ground',
  'grated',
  'shredded',
  'crushed',
  'peeled',
  'beaten',
  'softened',
  'melted',
  'finely',
  'roughly',
  'thinly',
  'packed',
  'divided',
  // State
  'dried',
  'frozen',
  'cooked',
  'raw',
  'cold',
  'room',
  'temperature',
  // Cuts of meat
  'boneless',
  'skinless',
  // Grades
  'extra',
  'virgin',
  'unsalted',
  'salted',
  'kosher',
  'granulated',
  'all',
  'purpose',
  // Filler
  'of',
  'and',
  'or',
  'the',
  'a',
  'to',
  'taste',
  'optional',
]);

// Grade phrases that only make sense as a pair ("bacon fat" is not bacon).
const SKIP_PHRASES = /\b(?:(?:low|reduced|non)[\s-]*fat|fat[\s-]*free)\b/g;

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
    .replace(SKIP_PHRASES, ' ')
    .split(/[^a-z]+/)
    .filter((word) => word.length > 0 && !SKIP_WORDS.has(word))
    .map(singular);
}

/** True when both names have exactly the same meaningful words, in any order. */
export function namesMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const wordsA = new Set(nameTokens(a));
  const wordsB = new Set(nameTokens(b));

  if (wordsA.size === 0 || wordsA.size !== wordsB.size) return false;

  return [...wordsA].every((word) => wordsB.has(word));
}
