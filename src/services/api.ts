/**
 * Shelf Help - Server API Client
 *
 * The only file that talks to the ShelfHelp backend. Screens never call
 * the network directly. The server holds the Gemini and Spoonacular keys.
 *
 * Set EXPO_PUBLIC_API_URL in .env, for example http://192.168.1.20:5080
 * (a phone can't reach "localhost"; use your computer's Wi-Fi address).
 */

import type {
  DishScanResponse,
  IngredientScanResponse,
  RecipeSearchRequest,
  RecipeSearchResponse,
  RemoteRecipeDetail,
} from '../types/scan';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ?? '';

/** False when no server address is set; screens then fall back to sample data. */
export const isApiConfigured = BASE_URL.length > 0;

/** An error whose message is safe to show to the user. */
export class ApiError extends Error {}

/** Turns any thrown value into text for the user. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Try again.';
}

async function send<T>(path: string, init: RequestInit = {}, timeoutMs = 60_000): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError('The ShelfHelp server is not set up. Add EXPO_PUBLIC_API_URL to .env.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('That took too long. Check your connection and try again.');
    }

    throw new ApiError("Can't reach the ShelfHelp server. Check your connection.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let message = 'Something went wrong. Try again.';

    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // Keep the generic message.
    }

    throw new ApiError(message);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('The server sent an unreadable response.');
  }
}

// React Native's FormData accepts { uri, name, type } in place of a file.
function photoPart(uri: string, name: string): Blob {
  return { uri, name, type: 'image/jpeg' } as unknown as Blob;
}

/** Up to 4 photos of a fridge or shelf. Returns the ingredients Gemini found. */
export function scanIngredients(photoUris: string[]): Promise<IngredientScanResponse> {
  const form = new FormData();
  photoUris.forEach((uri, index) => form.append('images', photoPart(uri, `photo${index}.jpg`)));

  return send('/api/scan/ingredients', { method: 'POST', body: form });
}

/** One photo of a finished dish. Returns a best-guess recipe. */
export function scanDish(photoUri: string): Promise<DishScanResponse> {
  const form = new FormData();
  form.append('image', photoPart(photoUri, 'dish.jpg'));

  return send('/api/scan/dish', { method: 'POST', body: form });
}

export function searchRecipes(request: RecipeSearchRequest): Promise<RecipeSearchResponse> {
  return send('/api/recipes/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
}

export function getRecipe(id: number): Promise<RemoteRecipeDetail> {
  return send(`/api/recipes/${id}`);
}
