# AGENTS.md — AI Engineering Contract for Cozy Couple Farm 3D

This repository is designed so any AI coding assistant can safely add features, fix bugs, and deploy updates without regressions. Follow every rule below before editing code.

---

## 1. Non-Negotiable Architecture Rules

1. **Zero-Build Static Stack (`public/`):**
   - Pure ES Modules (`type="module"`) loaded directly from `public/index.html` using an `<script type="importmap">` for Three.js and `gstatic` CDN imports for Firebase Modular Web SDK.
   - **Never introduce a bundler** (no Vite/Webpack/Babel required to deploy). `firebase deploy --only database,hosting` must always work immediately.
2. **Firebase Spark Plan Forever (100% Free Tier):**
   - Use **only** Firebase Hosting and Firebase Realtime Database (RTDB). Never add Cloud Functions, Cloud Storage, or Blaze-only APIs.
   - Root `.read` and `.write` in `database.rules.json` MUST remain `false`.
   - `/couple_farms` `.read` and `.write` MUST remain `false` (private farm codes only — never allow listing all farms).
3. **Strict Unidirectional Layer Dependencies:**
   ```text
   config/  -->  core/  -->  net/ & world/ & systems/  -->  ui/  -->  main.js
   ```
   - `public/src/config/*` and `public/src/core/*` **MUST NOT** import `three`, `firebase`, or touch `document`/`window` (except guarded `typeof localStorage !== 'undefined'` in `store.js`). This keeps `core/` 100% unit-testable in Node via `node --test`.
   - Game systems (`systems/`) **MUST NOT** branch on `online` vs `offline`; all reads/writes go through `net/storage.js` (`firebaseAdapter` or `localAdapter`).
4. **RTDB Empty-Object Pruning & Schema Safety:**
   - Firebase RTDB deletes empty `{}` objects automatically (e.g., `barn: {}` after selling everything, or `players: {}` when everyone leaves).
   - Never add `players`, `plots`, `seeds`, or `barn` to `$farmCode`'s required `hasChildren` in `database.rules.json`.
   - Never rename or delete existing RTDB keys; only add optional branches and bump `SCHEMA_VERSION` with `normalizeFarm()` in `public/src/core/schema.js`.
5. **GPU Resource Hygiene:**
   - Reuse geometries/materials via `public/src/world/assetCache.js` (`getSharedGeometry`, `getSharedMaterial`).
   - Always remove transient meshes/sprites with `disposeObject3D()` or `disposeSceneChild()` so mobile WebGL never leaks textures.

---

## 2. File Responsibility Map

| Path | Role |
| :--- | :--- |
| `firebase.json`, `.firebaserc` | Firebase Hosting (`public/`) + RTDB rules binding (`cozy-couple-farm`) |
| `database.rules.json` | Permanent Spark-plan schema validation & private farm code rules |
| `public/index.html` | Static shell, importmap (`three`), lobby/HUD/modal markup |
| `public/styles/main.css` | Landscape viewport lock, safe-area padding, glass pills, joystick |
| `public/src/config/constants.js` | Firebase DB URL, world coordinates, radii, storage keys |
| `public/src/config/catalogs.js` | Crops, outfit colors, hats, emotes, preset chats, future phase stubs |
| `public/src/config/themes.js` | Selectable world color palettes (`meadow`, `sakura`, `sunset`) |
| `public/src/core/schema.js` | `createDefaultFarm`, `normalizeFarm`, input sanitizers |
| `public/src/core/rules.js` | Pure math/rules: XP curve, plot stage, Couple Boost, Barn value |
| `public/src/core/store.js` | `AppState` singleton + lightweight event bus (`on`, `off`, `emit`) |
| `public/src/net/storage.js` | Unified facade delegating to `firebaseAdapter` or `localAdapter` |
| `public/src/net/firebaseAdapter.js` | RTDB SDK (`onValue`, `onDisconnect`, `runTransaction`, serverTimeOffset) |
| `public/src/net/localAdapter.js` | `localStorage` adapter for Solo / Demo Mode |
| `public/src/world/assetCache.js` | Shared Three.js geometry/material cache, text sprites, disposal |
| `public/src/world/sceneManager.js` | Renderer, camera, theme lighting, island terrain, particles, screen projection |
| `public/src/world/structures.js` | Starter cottage + smoke, Sell Bin, Pond + dock |
| `public/src/world/plotRenderer.js` | Plot tiles, expansion plots, 2×2 target rings, crop meshes, ready bounce |
| `public/src/world/treeRenderer.js` | Procedural orchard fruit trees, shake animation, ripe fruit markers |
| `public/src/world/animalRenderer.js` | Procedural livestock (Chickens, Ducks, Cows, Sheep), coop/pasture, wandering AI |
| `public/src/world/forageRenderer.js` | Deterministic perimeter collectibles (mushrooms, clovers, berries, shells) |
| `public/src/world/avatarRenderer.js` | Procedural chibi avatars, headwear, walking animation, bubbles |
| `public/src/systems/audioSystem.js` | Web Audio API synthesized SFX + persisted mute toggle |
| `public/src/systems/inputSystem.js` | Mobile virtual joystick + desktop WASD/Arrow/Space/E |
| `public/src/systems/farmingSystem.js` | Target selection, 2×2 Till/Water, Plant/Harvest, Hug, Shop, Upgrades, Barn sell |
| `public/src/systems/treeSystem.js` | Orchard tree planting, shaking, regrow sync, Couple Boost |
| `public/src/systems/animalSystem.js` | Livestock adoption, feeding (crop or hay), petting, produce collection |
| `public/src/systems/fishingSystem.js` | Pond dock cast, bobber splash, one-thumb timing-bar mini-game |
| `public/src/systems/foragingSystem.js` | Deterministic 90s perimeter foraging collection & Barn/XP sync |
| `public/src/systems/botSystem.js` | Demo Mode roaming Partner Bot AI |
| `public/src/ui/lobbyUi.js` | Welcome/join modal, starter avatar customization, error handling |
| `public/src/ui/hudUi.js` | Top/bottom HUD, seed bar, 8-emote strip, theme toggle, partner pointer |
| `public/src/ui/modalsUi.js` | Barn, 4-tab Shop (Seeds/Trees/Animals/Upgrades), Wardrobe, Quick Chat, Rotate modal |
| `public/src/main.js` | Bootstrapper and 60fps `requestAnimationFrame` loop |
| `tests/core.test.mjs` | Zero-dependency Node unit tests for `core/` and `database.rules.json` |
| `docs/ROADMAP.md` | Upgraded Phases 1–6 roadmap for Levels 1–20 |
| `other files/cozy_couple_farm_master_plan.txt` | Original master script archive (do not delete) |

---

## 3. Common Change Recipes

### Add a New Crop
1. Add the crop entry to `CROPS` in `public/src/config/catalogs.js` (`id`, `name`, `emoji`, `unlockLevel`, `growMs`, `seedCost`, `sellValue`, `xp`, `color`, `leafColor`).
2. `createDefaultSeeds()` in `schema.js`, `Shop`, `Seed Bar`, `Barn`, and `plotRenderer.js` read `CROPS` dynamically — no extra UI wiring needed.
3. Update `tests/core.test.mjs` if needed and run `node --test tests/core.test.mjs`.

### Add a New World Theme
1. Add a theme object to `THEMES` and its key to `THEME_ORDER` in `public/src/config/themes.js`.
2. `applyTheme()` in `public/src/world/sceneManager.js` and `#cycle-theme-btn` in `public/src/ui/hudUi.js` pick it up automatically.

### Add a New Gameplay Feature (Phases 2–6)
1. Define catalog data in `public/src/config/catalogs.js`.
2. Add pure state/rule helpers in `public/src/core/` and unit tests in `tests/core.test.mjs`.
3. Add RTDB validation under the corresponding branch in `database.rules.json` (remember `$other: false` is set on `$farmCode`, `meta`, `players/$pid`, and `plots/$plotId`).
4. Add adapter methods in both `firebaseAdapter.js` and `localAdapter.js`, exposed via `net/storage.js`.
5. Add world renderer in `world/`, controller logic in `systems/`, and UI controls in `ui/`.
6. Document the change in `CHANGELOG.md` and update `docs/ROADMAP.md`.

---

## 4. Mandatory Verification Before Every Deploy

Run all three checks in PowerShell from the repository root:

```powershell
# 1. Pure core & rules unit tests
node --test tests/core.test.mjs

# 2. Syntax check every ES module
Get-ChildItem -Path public\src -Filter *.js -Recurse | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE -ne 0) { exit 1 } }

# 3. JSON config validation
Get-Content firebase.json | ConvertFrom-Json | Out-Null
Get-Content database.rules.json | ConvertFrom-Json | Out-Null
Get-Content .firebaserc | ConvertFrom-Json | Out-Null
```

Then deploy to Spark Plan Hosting + RTDB:

```powershell
firebase deploy --only database,hosting
```
