import { config } from './config.js';
import { UpstreamError, fetchWithTimeout } from './errors.js';
import type { DishScanResponse, ScannedItem } from './types.js';

const INGREDIENTS_PROMPT = `You are helping a cooking app build a pantry list from a photo of a fridge, pantry shelf, or groceries.
List every distinct FOOD or DRINK ingredient you can identify.
Return ONLY JSON in exactly this shape:
{"items":[{"name":"...","confidence":0.0,"category":"produce|dairy|meat|seafood|grains|canned|condiments|snacks|beverages|frozen|other","shelfLifeDays":0}]}
Rules:
- name: simple, generic, lowercase, singular, the way a recipe site writes it ("egg", "whole milk", "cheddar cheese", "spinach"). No brand names, sizes, or packaging words.
- confidence: 0 to 1, your honest certainty. Use below 0.6 when the item is partly hidden or unclear.
- shelfLifeDays: realistic number of days this item typically stays good as stored in the photo (fridge, freezer, or pantry).
- Skip non-food objects. Do not guess items you cannot see. If there is no food, return {"items":[]}.`;

const DISH_PROMPT = `You are helping a cooking app work out how to recreate a dish from a photo.
Return ONLY JSON in exactly this shape:
{"dishName":"...","confidence":0.0,"cuisine":"...","ingredients":[{"name":"...","amount":"..."}],"steps":["..."],"note":"..."}
Rules:
- dishName: the most likely common name of the dish.
- confidence: 0 to 1, how sure you are of the dish AND of the ingredient list. Be honest: below 0.6 if the dish could be several things or key ingredients are hidden.
- ingredients: the likely ingredients with rough amounts for 2 servings. Generic lowercase names ("egg", "soy sauce").
- steps: 5 to 10 short, clear home-cooking steps a beginner can follow.
- note: one sentence about what you are unsure of or what could vary (for example sauce or seasoning).
- If the photo does not show a prepared dish, set dishName to "unknown", confidence to 0, and leave the lists empty.`;

// ---- Forgiving readers: AI output is not always the exact type we asked for ----
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null =>
  typeof v === 'string' ? v : typeof v === 'number' ? String(v) : null;
const num = (v: unknown): number | null => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export async function scanIngredients(image: Buffer, mime: string): Promise<ScannedItem[]> {
  const root = await generateJson(INGREDIENTS_PROMPT, image, mime);
  const items: ScannedItem[] = [];
  for (const e of arr(root.items)) {
    if (!isObj(e)) continue;
    const name = str(e.name)?.trim().toLowerCase();
    if (!name) continue;
    const shelf = num(e.shelfLifeDays);
    items.push({
      name,
      confidence: clamp(num(e.confidence) ?? 0.5, 0, 1),
      category: str(e.category),
      shelfLifeDays: shelf !== null && shelf > 0 ? clamp(Math.round(shelf), 1, 730) : null,
    });
  }
  return items;
}

export async function scanDish(image: Buffer, mime: string): Promise<DishScanResponse> {
  const root = await generateJson(DISH_PROMPT, image, mime);

  const ingredients = arr(root.ingredients).flatMap((e) => {
    if (!isObj(e)) return [];
    const name = str(e.name)?.trim().toLowerCase();
    return name ? [{ name, amount: str(e.amount) }] : [];
  });
  const steps = arr(root.steps)
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter((s) => s.length > 0);

  return {
    dishName: str(root.dishName)?.trim() || 'unknown',
    confidence: clamp(num(root.confidence) ?? 0, 0, 1),
    cuisine: str(root.cuisine),
    ingredients,
    steps,
    note: str(root.note),
  };
}

async function generateJson(prompt: string, image: Buffer, mime: string): Promise<Obj> {
  const body = {
    contents: [
      {
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mime, data: image.toString('base64') } },
        ],
      },
    ],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
  };

  let resp: Response;
  try {
    resp = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.geminiKey },
        body: JSON.stringify(body),
      },
      40_000,
    );
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new UpstreamError('The scan took too long. Try again.', 504);
    }
    console.warn('Could not reach Gemini:', err);
    throw new UpstreamError("Couldn't reach the scan service. Try again.", 502);
  }

  const text = await resp.text();
  if (!resp.ok) {
    console.warn(`Gemini returned ${resp.status}: ${text.slice(0, 600)}`);
    if (resp.status === 429)
      throw new UpstreamError('The scan service is busy. Try again in a minute.', 503);
    if ([400, 401, 403, 404].includes(resp.status)) {
      throw new UpstreamError(
        'The scan service rejected the request. Check the Gemini API key and model name on the server.',
        502,
      );
    }
    throw new UpstreamError('The scan service had a problem. Try again.', 502);
  }

  let modelText: string | null = null;
  try {
    const outer: unknown = JSON.parse(text);
    if (isObj(outer)) {
      for (const c of arr(outer.candidates)) {
        if (!isObj(c) || !isObj(c.content)) continue;
        for (const p of arr(c.content.parts)) {
          const t = isObj(p) ? str(p.text) : null;
          if (t && t.trim()) {
            modelText = t;
            break;
          }
        }
        if (modelText) break;
      }
    }
  } catch {
    throw new UpstreamError('The scan result was unreadable. Try another photo.', 502);
  }
  if (!modelText)
    throw new UpstreamError("The photo couldn't be analyzed. Try a clearer shot.", 502);

  try {
    const parsed: unknown = JSON.parse(stripFences(modelText));
    if (!isObj(parsed)) throw new Error('not an object');
    return parsed;
  } catch {
    console.warn('Gemini returned unreadable JSON');
    throw new UpstreamError('The scan result was unreadable. Try another photo.', 502);
  }
}

function stripFences(s: string): string {
  s = s.trim();
  if (s.startsWith('```')) {
    const nl = s.indexOf('\n');
    if (nl >= 0) s = s.slice(nl + 1);
    const last = s.lastIndexOf('```');
    if (last >= 0) s = s.slice(0, last);
  }
  return s.trim();
}
