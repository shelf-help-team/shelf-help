# Shelf Help

Shelf Help is a mobile application that helps users discover recipes by scanning pantry ingredients or identifying prepared dishes to find recipes they can recreate.

**Team:** Cameron Sevin, Jalen Neverdon, Mark Plaisance, Rachael Tourere

Built with React Native + Expo (Expo Router).

## Getting started

You need: [Node.js](https://nodejs.org) (LTS), [Git](https://git-scm.com), and the **Expo Go** app on your phone.

```bash
git clone <repo URL>
cd shelf-help
npm install
cp .env.example .env      # then fill in real values (ask the team)
npx expo login            # free account at expo.dev
npx expo start
```

To use the hosted backend, set `EXPO_PUBLIC_API_URL=https://shelf-help-api-omon.onrender.com`
in `.env`, then restart `npx expo start`. It's on Render's free tier, so the first request after
about 15 minutes idle can take up to a minute while the server wakes up.

Scan the QR code with your phone (Camera app on iPhone, Expo Go on Android).
If it won't connect (common on campus Wi-Fi), use `npx expo start --tunnel`.

## Project structure

```
src/
  app/          screens and routes (Expo Router: each file is a screen)
  components/   shared UI: header, bottom nav, status chip, buttons, etc.
  services/     API calls (auth, pantry, scan, recipes)
  state/        app state (user, pantry, preferences)
  types/        shared TypeScript data structures
  theme/        colors and design tokens
assets/         images, fonts, logo
docs/           technical developer documentation
tests/          automated unit and integration tests
```

> Screens go in `src/app`, **not** a top-level `app` folder.

## How we work

1. Never push straight to `main`.
2. Start from an up-to-date main:
   ```bash
   git checkout main
   git pull
   git checkout -b feature/short-description
   ```
3. Commit, push your branch, and open a Pull Request on GitHub.
4. Get **one teammate's approval** and a passing CI check before merging.
5. Delete the branch after merging.

Branch names: `feature/...` for new work, `fix/...` for bug fixes.

## Secrets

API keys go in `.env`, which is **never committed**. When you add a new variable,
add its name (with no value) to `.env.example` so everyone knows it exists.

## Scripts

| Command            | What it does           |
| ------------------ | ---------------------- |
| `npx expo start`   | Run the app            |
| `npm run lint`     | Check code style       |
| `npx tsc --noEmit` | Check TypeScript types |
| `npm test`         | Run automated tests    |

## Developer documentation

- [Pantry Management, Gamification, and Food Rescue](docs/pantry-gamification.md)
