// Spoonacular has some junk recipes (joke steps, one-line "instructions", steps in another
// language). These checks keep them out of search results before they reach the app.

const MIN_STEPS = 2;
const MIN_STEP_WORDS = 12;
const MIN_SINGLE_STEP_WORDS = 40;
const MIN_LATIN_SHARE = 0.9;
const MIN_ENGLISH_SHARE = 0.15;

// Common English words plus everyday cooking words. Real instructions are full of these;
// steps in another language (even written in Latin letters) hit very few of them.
const ENGLISH_WORDS = new Set(
  (
    'a an the and or but if then until when while with without of to in into on onto at by for ' +
    'from over under about it its is are be this that these those each all some more less ' +
    'your you up out off down as so not no well again also just ' +
    'add stir mix heat cook bake boil simmer fry saute serve pour place cut chop slice dice ' +
    'remove combine whisk beat season cover let set put turn bring reduce drain transfer ' +
    'spread sprinkle preheat oven pan pot bowl skillet minutes minute hour hours medium high ' +
    'low water salt pepper oil butter sauce golden brown tender done top side sides ' +
    'large small together evenly mixture dough plate warm hot cold room temperature ' +
    'rinse toss fold blend grill roast sear flip marinate garnish knead whip melt cool chill ' +
    'grate grated chopped sliced diced minced fluff fork according package directions ' +
    'immediately crisp cubes pieces skewers sheet tray dish lid heatproof seconds degrees'
  ).split(/\s+/),
);

/**
 * True when the steps look like real English instructions worth showing. Words from the
 * recipe's own ingredient names are left out of the English check, so terse steps that are
 * mostly ingredient lists ("Toss with cucumber, feta, olives") still pass.
 */
export function hasUsableSteps(steps: string[], ingredientNames: string[] = []): boolean {
  const clean = steps.map((s) => s.trim()).filter(Boolean);
  if (clean.length === 0) return false;
  const text = clean.join(' ');
  const words = wordCount(text);
  // Many real recipes are stored as one long paragraph, so a single step is fine if it's long.
  if (clean.length < MIN_STEPS && words < MIN_SINGLE_STEP_WORDS) return false;
  return words >= MIN_STEP_WORDS && looksEnglish(text, ingredientNames);
}

export function looksEnglish(text: string, ignoreWordsFrom: string[] = []): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) return false;
  const latin = letters.filter((c) => /[a-z]/i.test(c)).length;
  if (latin / letters.length < MIN_LATIN_SHARE) return false;

  const ignore = new Set(ignoreWordsFrom.flatMap((n) => n.toLowerCase().match(/[a-z]+/g) ?? []));
  const words = (text.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !ignore.has(w));
  if (words.length === 0) return false;
  const english = words.filter((w) => ENGLISH_WORDS.has(w)).length;
  return english / words.length >= MIN_ENGLISH_SHARE;
}

/** User-submitted recipes have no source or point back at spoonacular.com itself. */
export function hasRealSource(sourceUrl: string | null): boolean {
  if (!sourceUrl) return false;
  try {
    const url = new URL(sourceUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    return host !== 'spoonacular.com' && !host.endsWith('.spoonacular.com');
  } catch {
    return false;
  }
}

/**
 * Keeps recipes with a real source website first. User-submitted ones only fill the list
 * when there aren't enough sourced ones. Order within each group is preserved.
 */
export function preferSourced<T>(
  items: T[],
  sourceUrl: (item: T) => string | null,
  limit: number,
): T[] {
  const sourced = items.filter((i) => hasRealSource(sourceUrl(i)));
  const rest = items.filter((i) => !hasRealSource(sourceUrl(i)));
  return [...sourced, ...rest].slice(0, limit);
}

// Odd unit abbreviations Spoonacular passes through from user recipes, e.g. "1 pch Salt".
const UNITS: Record<string, [singular: string, plural: string]> = {
  pch: ['pinch', 'pinches'],
  pchs: ['pinch', 'pinches'],
  dsh: ['dash', 'dashes'],
  dshs: ['dash', 'dashes'],
  drp: ['drop', 'drops'],
  drps: ['drop', 'drops'],
  sprg: ['sprig', 'sprigs'],
  sprgs: ['sprig', 'sprigs'],
  bnch: ['bunch', 'bunches'],
  smdg: ['smidgen', 'smidgens'],
};

/** "1 pch Salt" -> "1 pinch Salt", "2 dsh hot sauce" -> "2 dashes hot sauce". */
export function normalizeUnits(line: string): string {
  return line.replace(
    /(^|\s)(\d+(?:[./]\d+)?|[½⅓⅔¼¾⅛])(\s*)([a-z]+)\.?(?=\s|$)/gi,
    (match, lead: string, qty: string, gap: string, unit: string) => {
      const forms = UNITS[unit.toLowerCase()];
      if (!forms) return match;
      return `${lead}${qty}${gap || ' '}${quantity(qty) <= 1 ? forms[0] : forms[1]}`;
    },
  );
}

function quantity(qty: string): number {
  if (/^[½⅓⅔¼¾⅛]$/.test(qty)) return 0.5;
  const [a, b] = qty.split('/').map(Number);
  return b ? a / b : a;
}

function wordCount(text: string): number {
  return (text.match(/\S+/g) ?? []).length;
}
