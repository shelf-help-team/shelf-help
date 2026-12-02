# ShelfHelp backend

Small Node + TypeScript server. It holds the API keys and talks to Gemini (reads photos) and
Spoonacular (recipes). The app never sees the keys.

## Run it

```bash
cd backend
npm install
cp env.example .env   # then fill in the two keys (ask the group chat). Never commit .env.
npm run dev
```

Check it works: open `http://localhost:5080/api/health`.

Run the tests with `npm test` (no API keys needed).

## Endpoints

| Endpoint                     | What it does                                                    |
| ---------------------------- | --------------------------------------------------------------- |
| `GET /api/health`            | Is the server up                                                |
| `POST /api/scan/ingredients` | Up to 4 photos (`images`) → ingredient list from Gemini         |
| `POST /api/scan/dish`        | One photo (`image`) → best-guess dish, ingredients, steps       |
| `POST /api/recipes/search`   | Pantry + allergies/diets/equipment → ranked Spoonacular recipes |
| `GET /api/recipes/:id`       | Full recipe (ingredients and steps)                             |

## Test it without the app

```bash
curl -F "images=@fridge.jpg;type=image/jpeg" http://localhost:5080/api/scan/ingredients
curl -X POST http://localhost:5080/api/recipes/search -H "Content-Type: application/json" \
  -d '{"pantry":[{"name":"egg","daysUntilExpiry":2}],"allergies":["peanuts"]}'
```

## Notes

- Spoonacular free plan is small (about 50 points a day). Results are cached for 30 minutes.
- Gemini model name is `GEMINI_MODEL` in `.env`. If scans fail with "rejected", check the
  current name in Google AI Studio.
- Allergy filtering helps but is not a guarantee.
- Low-quality recipes are dropped before ranking (see `src/quality.ts`): steps that are missing,
  under 12 words, a single step under 40 words, or don't look like English. Recipes with a real source website come before
  user-submitted ones, and odd units like "pch" are shown as "pinch".
- A phone can't reach `localhost`. Use your computer's Wi-Fi address when testing on a device.

## Deploy (Render)

Production runs compiled JavaScript, not `tsx`:

```bash
npm ci --include=dev && npm run build   # compiles src/ to dist/
npm start                               # node dist/index.js
```

Render settings: Root Directory `backend`, Build Command `npm ci --include=dev && npm run build`,
Start Command `npm start`, Health Check Path `/api/health`. Set `GEMINI_API_KEY`,
`SPOONACULAR_API_KEY` and `TRUST_PROXY=1` as environment variables. Render sets `PORT` itself.
Node version comes from `engines` in `package.json`.

The free tier sleeps after about 15 minutes idle, so the first request after that can take
up to a minute.
