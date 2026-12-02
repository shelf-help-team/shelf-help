import { createHash } from 'node:crypto';
import * as Allergy from './allergy.js';
import { TtlCache } from './cache.js';
import { config } from './config.js';
import { matches } from './names.js';
import { hasUsableSteps, preferSourced } from './quality.js';
import { getInformation, searchRecipes, type RawRecipe } from './spoonacular.js';
import type {
  Difficulty,
  PantryIngredient,
  RecipeCard,
  RecipeDetail,
  RecipeSearchRequest,
  RecipeSearchResponse,
} from './types.js';

const EXPIRING_SOON_DAYS = 3;

// Ingredients nobody counts as "missing".
const STAPLES = new Set([
  'salt',
  'pepper',
  'black pepper',
  'water',
  'ice',
  'oil',
  'olive oil',
  'vegetable oil',
  'cooking oil',
  'canola oil',
  'cooking spray',
  'kosher salt',
  'sea salt',
]);

const searchCache = new TtlCache<RecipeSearchResponse>();
const detailCache = new TtlCache<RecipeDetail>();

/**
 * Pantry + preferences -> ranked recipe cards: search Spoonacular, drop recipes that may contain an
 * allergen, then rank locally so recipes using soon-to-expire items and needing the fewest extras come first.
 */
export async function search(req: RecipeSearchRequest): Promise<RecipeSearchResponse> {
  const number = Math.min(20, Math.max(1, Math.round(req.number ?? 10)));

  // Merge duplicates, keep the soonest expiry, most urgent first.
  const byName = new Map<string, PantryIngredient>();
  for (const p of req.pantry ?? []) {
    const name = (p.name ?? '').trim().toLowerCase();
    if (!name) continue;
    const days = p.daysUntilExpiry ?? null;
    const prev = byName.get(name);
    if (!prev) byName.set(name, { name, daysUntilExpiry: days });
    else if (days !== null && (prev.daysUntilExpiry == null || days < prev.daysUntilExpiry))
      prev.daysUntilExpiry = days;
  }
  const pantry = [...byName.values()].sort(
    (a, b) =>
      (a.daysUntilExpiry ?? Number.MAX_SAFE_INTEGER) -
      (b.daysUntilExpiry ?? Number.MAX_SAFE_INTEGER),
  );

  const query = req.query?.trim() ? req.query.trim() : null;
  if (pantry.length === 0 && !query) {
    return { recipes: [], notice: 'Your pantry is empty. Scan some ingredients first.' };
  }

  const allergyIds = Allergy.expand(req.allergies, req.diets);
  const { intolerances, diets } = Allergy.toSpoonacular(req.allergies, req.diets);
  const equipment = req.equipment?.length
    ? req.equipment
        .map((e) => e.trim().toLowerCase())
        .sort()
        .join(',')
    : null;
  const maxMinutes = req.maxMinutes ?? null;

  const cacheKey =
    'search:' +
    createHash('sha256')
      .update(
        JSON.stringify({
          pantry,
          allergyIds: [...allergyIds].sort(),
          diets,
          equipment,
          maxMinutes,
          query,
          number,
        }),
      )
      .digest('hex');
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  // Each Spoonacular call costs quota, so: at most two calls per search.
  // Call 1 uses the most urgent pantry items, call 2 the next ones (only if call 1 came up short).
  const perCall = Math.max(1, config.maxIncludeIngredients);
  const includes: (string | null)[] = [];
  if (query) includes.push(null);
  else {
    const names = pantry.map((p) => p.name);
    for (let i = 0; i < names.length && includes.length < 2; i += perCall) {
      includes.push(names.slice(i, i + perCall).join(','));
    }
  }

  const fetchCount = Math.min(number * 2, 25);
  const found = new Map<number, RawRecipe>();
  for (const include of includes) {
    const batch = await searchRecipes({
      include,
      query,
      intolerances,
      diets,
      equipment,
      maxMinutes,
      number: fetchCount,
    });
    // Junk recipes (missing, one-line or non-English steps) never count toward the result.
    for (const r of batch) {
      if (found.has(r.id)) continue;
      const ingredientNames = r.ingredients.map((i) => i.name);
      if (hasUsableSteps(r.steps, ingredientNames)) found.set(r.id, r);
    }
    if (found.size >= number) break;
  }

  const scored: { card: RecipeCard; score: number }[] = [];
  let hidden = 0;
  for (const r of found.values()) {
    if (
      Allergy.findAllergen(
        r.ingredients.map((i) => i.name),
        allergyIds,
      ) !== null
    ) {
      hidden++;
      continue;
    }
    scored.push(buildCard(r, pantry));
  }

  const ranked = scored
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.card.readyInMinutes ?? Number.MAX_SAFE_INTEGER) -
          (b.card.readyInMinutes ?? Number.MAX_SAFE_INTEGER),
    )
    .map((s) => s.card);
  const recipes = preferSourced(ranked, (c) => c.sourceUrl ?? null, number);

  let notice: string | null = null;
  if (hidden > 0) {
    notice =
      hidden === 1
        ? '1 recipe was hidden because it may contain one of your allergens.'
        : `${hidden} recipes were hidden because they may contain your allergens.`;
  } else if (recipes.length === 0) {
    notice = 'No recipes matched. Try removing a filter or scanning more items.';
  }

  const response: RecipeSearchResponse = { recipes, notice };
  searchCache.set(cacheKey, response, 30 * 60_000);
  return response;
}

export async function getDetail(id: number): Promise<RecipeDetail | null> {
  const key = `detail:${id}`;
  const cached = detailCache.get(key);
  if (cached) return cached;

  const r = await getInformation(id);
  if (!r) return null;

  const detail: RecipeDetail = {
    id: r.id,
    title: r.title,
    imageUrl: r.image,
    readyInMinutes: r.readyInMinutes,
    servings: r.servings,
    difficulty: difficulty(r.readyInMinutes, r.steps.length, r.ingredients.length),
    ingredients: r.ingredients.map((i) => ({ name: i.name, original: i.original })),
    steps: r.steps,
    sourceUrl: r.sourceUrl,
  };
  detailCache.set(key, detail, 24 * 60 * 60_000);
  return detail;
}

function buildCard(r: RawRecipe, pantry: PantryIngredient[]): { card: RecipeCard; score: number } {
  const recipeNames = r.ingredients.map((i) => i.name);

  const usedPantry = pantry.filter((p) => recipeNames.some((n) => matches(p.name, n)));
  const usesExpiring = usedPantry
    .filter((p) => p.daysUntilExpiry != null && p.daysUntilExpiry <= EXPIRING_SOON_DAYS)
    .map((p) => p.name);

  const seen = new Set<string>();
  const missing = recipeNames.filter((n) => {
    const key = n.trim().toLowerCase();
    if (STAPLES.has(key) || seen.has(key)) return false;
    if (pantry.some((p) => matches(p.name, n))) return false;
    seen.add(key);
    return true;
  });

  const score = usesExpiring.length * 3 + usedPantry.length - missing.length * 1.5;

  return {
    score,
    card: {
      id: r.id,
      title: r.title,
      imageUrl: r.image,
      readyInMinutes: r.readyInMinutes,
      difficulty: difficulty(r.readyInMinutes, r.steps.length, r.ingredients.length),
      usesExpiring: usesExpiring.slice(0, 2),
      usedCount: usedPantry.length,
      missing,
      sourceUrl: r.sourceUrl,
    },
  };
}

/** Spoonacular has no difficulty rating, so estimate one from time, steps and ingredient count. */
export function difficulty(minutes: number | null, steps: number, ingredients: number): Difficulty {
  let points = 0;
  if (minutes != null && minutes >= 60) points += 2;
  else if (minutes != null && minutes >= 30) points += 1;
  if (steps >= 10) points += 2;
  else if (steps >= 6) points += 1;
  if (ingredients >= 12) points += 2;
  else if (ingredients >= 8) points += 1;
  return points <= 1 ? 'Beginner' : points <= 3 ? 'Intermediate' : 'Advanced';
}
