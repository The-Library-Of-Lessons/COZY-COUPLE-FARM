# Cozy Couple Farm 3D

A cozy, real-time 2-player co-op 3D farming game built for mobile landscape (and desktop testing) using **Three.js**, **Tailwind CSS**, **Web Audio API**, and **Firebase Realtime Database + Hosting** on the 100% free-forever **Firebase Spark Plan**.

## Features (v0.1.0)
- **Private Couple Farms:** Enter any shared 3–12 character code (e.g., `LOVE`) to farm together in real time with up to 2 players, or test solo in **Demo Mode** with a roaming Partner Bot.
- **Core Farming Loop:** Till grass, plant seeds (Radish, Carrot, Strawberry, Lettuce), water crops, and harvest into your shared Barn.
- **Co-op Couple Synergy:** Farming near your partner triggers **Couple Boost** (+25% XP and +15% faster crop growth); standing next to each other unlocks **Hug (+1 Love Heart)**.
- **Mobile-First Landscape Controls:** Virtual joystick on the left thumb, contextual Action button + 8 cozy emotes + Quick Chat on the right thumb (plus `WASD`/Arrow keys + `Space`/`E` on desktop).
- **Selectable Cozy Themes:** Switch between **Meadow**, **Sakura**, and **Sunset** themes saved locally.
- **Off-Screen Partner Pointer:** Directional edge badge points toward your partner whenever they walk off-screen.

## Project Structure
- `public/` — Zero-build ES module web app (`index.html`, `styles/`, `src/config/`, `src/core/`, `src/net/`, `src/world/`, `src/systems/`, `src/ui/`).
- `database.rules.json` — Permanent Spark Plan RTDB security rules blocking root reads/writes and farm listing.
- `tests/core.test.mjs` — Zero-dependency Node unit tests.
- `AGENTS.md` — Engineering contract & change recipes for AI coding assistants.
- `docs/ROADMAP.md` — Phased roadmap for Levels 1–20.

## Local Preview & Verification
```powershell
# Run unit tests
node --test tests/core.test.mjs

# Preview locally (any static server works)
npx serve public
```

## Deploy to Firebase (Spark Plan)
```powershell
firebase deploy --only database,hosting
```
