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
- A phone can't reach `localhost`. Use your computer's Wi-Fi address when testing on a device.
