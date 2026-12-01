import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT ?? 5080),
  geminiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite',
  spoonacularKey: process.env.SPOONACULAR_API_KEY ?? '',
  maxIncludeIngredients: Number(process.env.MAX_INCLUDE_INGREDIENTS ?? 3),
  // Express "trust proxy" value. A number is a hop count (use 1 behind Render's proxy);
  // anything else is passed through as-is (e.g. "loopback" for a local tunnel).
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY ?? 'loopback'),
};

function parseTrustProxy(value: string): number | string {
  return /^\d+$/.test(value.trim()) ? Number(value) : value.trim();
}

/** Fail fast with a clear message if the keys are missing. */
export function checkConfig(): void {
  const missing: string[] = [];
  if (!config.geminiKey.trim()) missing.push('GEMINI_API_KEY');
  if (!config.spoonacularKey.trim()) missing.push('SPOONACULAR_API_KEY');
  if (missing.length) {
    throw new Error(
      `Missing ${missing.join(' and ')}. Copy .env.example to .env and fill it in (see README).`,
    );
  }
}
