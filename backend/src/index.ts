import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { checkConfig, config } from './config.js';
import { UpstreamError } from './errors.js';
import { scanDish, scanIngredients } from './gemini.js';
import { getDetail, search } from './recipes.js';
import type { ApiError, IngredientScanResponse, RecipeSearchRequest } from './types.js';

checkConfig();

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 4 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype.toLowerCase())) cb(null, true);
    else cb(new UpstreamError('Use a JPEG, PNG, WEBP, or HEIC photo.', 400));
  },
});

const app = express();
// A local tunnel (cloudflared) connects from loopback and sends the phone's address in
// X-Forwarded-For. By default, trust that header only from loopback, so the rate limit sees
// each client and nobody on the LAN can fake their address. Behind a hosting proxy
// (Render), set TRUST_PROXY=1 so the rate limit doesn't lump every client together.
app.set('trust proxy', config.trustProxy);
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Protects your API quota: 30 requests per minute per client address.
app.use(
  '/api',
  rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests. Slow down a little.' } satisfies ApiError,
  }),
);

// Wraps async handlers so thrown errors reach the error middleware.
const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Photos of a fridge / pantry / shelf  ->  ingredient list (up to 4 photos per request).
app.post(
  '/api/scan/ingredients',
  upload.array('images', 4),
  wrap(async (req, res) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) throw new UpstreamError('Send at least one photo.', 400);

    const results = await Promise.all(files.map((f) => scanIngredients(f.buffer, f.mimetype)));

    // Merge by name, keeping the most confident reading of each item.
    const best = new Map<string, IngredientScanResponse['items'][number]>();
    for (const item of results.flat()) {
      const prev = best.get(item.name);
      if (!prev || item.confidence > prev.confidence) best.set(item.name, item);
    }
    const items = [...best.values()].sort((a, b) => b.confidence - a.confidence);
    res.json({ items } satisfies IngredientScanResponse);
  }),
);

// Photo of a finished dish  ->  best-guess recipe with a confidence level.
app.post(
  '/api/scan/dish',
  upload.single('image'),
  wrap(async (req, res) => {
    if (!req.file) throw new UpstreamError('Send a photo.', 400);
    res.json(await scanDish(req.file.buffer, req.file.mimetype));
  }),
);

// Pantry + preferences  ->  ranked recipe cards.
app.post(
  '/api/recipes/search',
  wrap(async (req, res) => {
    const body = (req.body ?? {}) as Partial<RecipeSearchRequest>;
    res.json(
      await search({
        pantry: Array.isArray(body.pantry) ? body.pantry : [],
        allergies: Array.isArray(body.allergies) ? body.allergies : [],
        diets: Array.isArray(body.diets) ? body.diets : [],
        equipment: Array.isArray(body.equipment) ? body.equipment : [],
        maxMinutes: typeof body.maxMinutes === 'number' ? body.maxMinutes : null,
        query: typeof body.query === 'string' ? body.query : null,
        number: typeof body.number === 'number' ? body.number : 10,
      }),
    );
  }),
);

app.get(
  '/api/recipes/:id',
  wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new UpstreamError('Recipe not found.', 404);
    const detail = await getDetail(id);
    if (!detail) throw new UpstreamError('Recipe not found.', 404);
    res.json(detail);
  }),
);

// Turn failures into clean JSON errors the app can show.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof UpstreamError) {
    res.status(err.status).json({ message: err.message } satisfies ApiError);
    return;
  }
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'That photo is too large (8 MB max).'
        : err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT'
          ? 'Send up to 4 photos at a time.'
          : 'That upload could not be read.';
    res.status(400).json({ message } satisfies ApiError);
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Try again.' } satisfies ApiError);
});

app.listen(config.port, '0.0.0.0', () => {
  console.log(`ShelfHelp API listening on http://0.0.0.0:${config.port}`);
});
