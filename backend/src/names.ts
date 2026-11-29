// Loose matching between ingredient names ("large eggs" vs "egg", "whole milk" vs "milk").
// Shared by the backend (ranking) and the app (pantry update after cooking). Keep identical in both.

const SKIP = new Set([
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

function singular(t: string): string {
  if (t.length > 4 && t.endsWith('ies')) return t.slice(0, -3) + 'y';
  if (t.length > 4 && t.endsWith('oes')) return t.slice(0, -2);
  if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
  return t;
}

export function tokens(name?: string | null): string[] {
  if (!name || !name.trim()) return [];
  return name
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((t) => t.length > 0 && !SKIP.has(t))
    .map(singular);
}

/** True when all words of the shorter name appear in the longer one. */
export function matches(a?: string | null, b?: string | null): boolean {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.length === 0 || tb.length === 0) return false;
  const [shorter, longer] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  return shorter.every((t) => longer.includes(t));
}
