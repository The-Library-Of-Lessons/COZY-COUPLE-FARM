# Cozy Couple Farm — AI Engineering Contract

> **Core Rule:** Keep edits minimal, typed, pure in `src/core/`, and always finish with `npm run verify`.

## 1. Non-Negotiable Constraints
1. **100% Firebase Spark Plan:** Client-only SPA (`dist/`) + Realtime Database (`/farms/$farmCode`). Never add Cloud Functions, paid APIs, or open root/list reads in `database.rules.json`.
2. **GPL-2.0 Attribution:** Core game logic & sprites derive from `jeremyckahn/farmhand` (GPL-2.0). Preserve `LICENSE` and credits.
3. **Windows PowerShell 5.1:** Use `;` (never `&&`) between PowerShell commands, and set `git -c http.sslBackend=openssl` for GitHub HTTPS.
4. **Keep Files Small:** Target `< 300` lines per UI component/module. Split large views into focused panels (`src/ui/views/<feature>/`).

---

## 2. Unidirectional Architecture & Zone Map
Dependencies flow strictly left-to-right (enforced by `tests/architecture.test.ts`):

`src/farmhand/` → `src/core/` → `src/net/` & `src/systems/` → `src/state/` → `src/ui/`

- **`src/farmhand/` (Upstream Isolated Zone):** Adopted `jeremyckahn/farmhand` reducers, data catalogs, services, pixel art, and pure unit tests. **Keep diffs minimal here** (only `getCowImage.ts`, `computeStateForNextDay.ts`, `processCellar.ts`).
- **`src/core/` (Pure Co-op Engine — ZERO React/Firebase/DOM):**
  - `farmActions.ts` — Typed `FarmAction` union + `applyFarmAction()` + `createInitialSharedFarmState()`
  - `cozyClock.ts` — Hybrid Cozy Time (`OFFLINE_DAY_INTERVAL_MS`, `MAX_OFFLINE_DAYS = 3`, `computeOfflineCatchup`)
  - `coupleShuffle.ts` — Deterministic 1v1 live Couple Shuffle rules engine
  - `profile.ts` & `seasonTheme.ts` — Partner profile sanitizers & 4-season palette/weather detection
- **`src/net/` & `src/systems/`:** `stateCodec.ts` (RTDB matrix codec), `firebaseFarmAdapter.ts` (`runTransaction`, presence, sleep sync, events), `localFarmAdapter.ts`, `audio.ts`, `fullscreen.ts`.
- **`src/state/`:** `FarmProvider.tsx` (React bridge).
- **`src/ui/`:** Zero-MUI Storybook 2D views (`entry/`, `layout/`, `components/`, `views/`).

---

## 3. Change Recipes

### A. Add a New Gameplay Action
1. Add action variant to `FarmAction` in `src/core/farmActions.ts`.
2. Handle it inside `applyFarmAction()` (use `src/farmhand/game-logic/reducers/*`; guard funds before calling `purchase*` reducers).
3. Add a test in `tests/farmActions.test.ts`.
4. Dispatch via `dispatch({ type: ... })` from `useFarm()`. Firebase sync, achievements, learned recipes, and level-ups run automatically.

### B. Add a Persisted State Field
1. Add field + default in `farmhand.d.ts` (or `SharedFarmState`), `createInitialSharedFarmState()`, and `PERSISTED_STATE_KEYS` (`src/farmhand/constants.ts`) if Farmhand-level.
2. **CRITICAL:** Add encode/decode normalization in `src/net/stateCodec.ts` (Firebase RTDB strips `null`, `undefined`, and empty `{}`/`[]`).
3. Verify round-trip in `tests/stateCodec.test.ts`.

### C. Add a Crop / Recipe / Achievement
1. Add data entry under `src/farmhand/data/` (register in `items-map.ts` / `maps.ts` / `levels.ts` / `shop-inventory.ts` as needed).
2. Add or verify sprite key in `src/farmhand/img/index.ts`.
3. Existing `src/farmhand/data/*.test.ts` + UI views pick it up automatically.

### D. Add a UI View or Panel
1. Create a small `<300`-line component in `src/ui/views/` using `.wood-panel`, `.wood-card`, `.btn-cozy`, and `PixelSprite`.
2. Never import `@mui/*` or `@emotion/*` anywhere except `src/ui/views/shuffle/BotShuffleLazy.tsx`.

### E. Update RTDB Rules
1. Edit `database.rules.json` under `/farms/$farmCode`.
2. Never enable `.read: true` or `.write: true` on root `/` or `/farms`.
3. Verify `tests/rules.test.ts` passes.

---

## 4. Critical Pitfalls
- **RTDB Pruning:** Never store raw `(plot | null)[][]` matrices in RTDB; always go through `stateCodec.ts`.
- **Dual Sleep Race:** `SLEEP_NEXT_DAY` requires `expectedDayCount` and is triggered only by the active player with the lowest `playerId`.
- **MUI Bundle Bloat:** Keep `@jeremyckahn/farmhand-shuffle` & `@mui/material` strictly behind `React.lazy` in `BotShuffleLazy.tsx`.

---

## 5. Mandatory Verification Gate
Before finishing any edit, run:
```powershell
npm run verify
```
This single command runs `tsc --noEmit`, all Vitest suites (adopted Farmhand + `tests/*.test.ts`), and `vite build`.
