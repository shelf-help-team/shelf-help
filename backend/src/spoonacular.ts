import { config } from './config.js';
import { UpstreamError, fetchWithTimeout } from './errors.js';
import { normalizeUnits } from './quality.js';

export interface SpoonSearch {
  include: string | null;
  query: string | null;
  intolerances: string | null;
  diets: string | null;
  equipment: string | null;
  maxMinutes: number | null;
  number: number;
}

export interface RawIngredient {
  name: string;
  original: string;
}

export interface RawRecipe {
  id: number;
  title: string;
  image: string | null;
  readyInMinutes: number | null;
  servings: number | null;
  sourceUrl: string | null;
  ingredients: RawIngredient[];
  steps: string[];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const int = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export async function searchRecipes(p: SpoonSearch): Promise<RawRecipe[]> {
  const q = new URLSearchParams({
    number: String(p.number),
    addRecipeInformation: 'true',
    fillIngredients: 'true',
    instructionsRequired: 'true',
  });
  const add = (k: string, v: string | null) => {
    if (v && v.trim()) q.set(k, v);
  };

  add('query', p.query);
  add('includeIngredients', p.include);
  if (p.include) {
    add('sort', 'min-missing-ingredients');
    add('ignorePantry', 'true');
  } else {
    // Spoonacular allows one sort; without pantry items, popular recipes tend to be the real ones.
    add('sort', 'popularity');
    add('sortDirection', 'desc');
  }
  add('intolerances', p.intolerances);
  add('diet', p.diets);
  add('equipment', p.equipment);
  if (p.maxMinutes) add('maxReadyTime', String(p.maxMinutes));

  const json = await getJson(`recipes/complexSearch?${q.toString()}`);
  return isObj(json) ? arr(json.results).filter(isObj).map(parseRecipe) : [];
}

export async function getInformation(id: number): Promise<RawRecipe | null> {
  try {
    const json = await getJson(`recipes/${id}/information?includeNutrition=false`);
    return isObj(json) ? parseRecipe(json) : null;
  } catch (err) {
    if (err instanceof UpstreamError && err.status === 404) return null;
    throw err;
  }
}

async function getJson(path: string): Promise<unknown> {
  let resp: Response;
  try {
    resp = await fetchWithTimeout(
      `https://api.spoonacular.com/${path}`,
      { headers: { 'x-api-key': config.spoonacularKey } },
      20_000,
    );
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new UpstreamError('Recipes took too long to load. Try again.', 503);
    }
    console.warn('Could not reach Spoonacular:', err);
    throw new UpstreamError("Couldn't reach the recipe service. Try again.", 503);
  }

  const text = await resp.text();
  if (!resp.ok) {
    console.warn(`Spoonacular returned ${resp.status}: ${text.slice(0, 400)}`);
    if (resp.status === 401 || resp.status === 403)
      throw new UpstreamError('The recipe service rejected the API key.', 500);
    if (resp.status === 402)
      throw new UpstreamError('The daily recipe limit has been reached. Try again tomorrow.', 503);
    if (resp.status === 404) throw new UpstreamError('Recipe not found.', 404);
    if (resp.status === 429)
      throw new UpstreamError('The recipe service is busy. Try again in a minute.', 503);
    throw new UpstreamError('The recipe service had a problem. Try again.', 500);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new UpstreamError('The recipe service sent an unreadable response.', 500);
  }
}

function parseRecipe(e: Obj): RawRecipe {
  const ingredients: RawIngredient[] = [];
  const seen = new Set<string>();

  // usedIngredients/missedIngredients are recipe ingredients (relative to the search).
  // unusedIngredients are the *searcher's* items, so they are deliberately skipped.
  for (const listName of ['extendedIngredients', 'usedIngredients', 'missedIngredients']) {
    for (const ing of arr(e[listName])) {
      if (!isObj(ing)) continue;
      const name = (str(ing.name) ?? str(ing.nameClean))?.trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      ingredients.push({ name, original: normalizeUnits(str(ing.original) ?? name) });
    }
  }

  const steps: string[] = [];
  for (const block of arr(e.analyzedInstructions)) {
    if (!isObj(block)) continue;
    for (const s of arr(block.steps)) {
      const t = isObj(s) ? str(s.step)?.trim() : null;
      if (t) steps.push(t);
    }
  }
  const html = str(e.instructions);
  if (steps.length === 0 && html && html.trim()) {
    const plain = html.replace(/<.*?>/g, ' ');
    steps.push(
      ...plain
        .split(/(?<=\.)\s+/)
        .map((x) => x.trim())
        .filter((x) => x.length > 3),
    );
  }

  return {
    id: int(e.id) ?? 0,
    title: str(e.title) ?? 'Untitled recipe',
    image: str(e.image),
    readyInMinutes: int(e.readyInMinutes),
    servings: int(e.servings),
    sourceUrl: str(e.sourceUrl),
    ingredients,
    steps,
  };
}
