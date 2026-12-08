# Cozy Couple Farm — Architecture Reference

> Deep reference for on-demand reading (kept out of `AGENTS.md` to save tokens).

## 1. Prior 3D Edition
The original Three.js 3D prototype (`v0.4.0`) is safely archived on Git branch `archive/3d-edition` (tag `v0.4-3d`).

## 2. Firebase RTDB Schema (`/farms/$farmCode`)
Private 3–12 alphanumeric uppercase Couple Codes (`^[A-Z0-9]{3,12}$`). Listing `/farms` is blocked (`".read": false`).

- `/farms/$code/state`: Encoded `SharedFarmState` (`schemaVersion`, `rev`, `dayCount`, `farmName`, `lastTickServerAt`, sparse `{ rows, cols, cells }` for `field` and `forest`, plus all `PERSISTED_STATE_KEYS`). Written exclusively via `runTransaction`.
- `/farms/$code/presence/$playerId`: Ephemeral live partner state (`name`, `color`, `badge`, `zone`, `cursorX`, `cursorY`, `hoveredX`, `hoveredY`, `activeTool`, `sleepReady`, `lastSeen`), automatically removed via `onDisconnect().remove()` and filtered client-side after 45s.
- `/farms/$code/events/$eventId`: Lightweight feed of `'emote'` and `'activity'` toasts.
- `/farms/$code/shuffle`: Live 1v1 `CoupleShuffleMatch` state updated via `runTransaction`.

## 3. Hybrid Cozy Time
- **Offline Catch-Up (`src/core/cozyClock.ts`):** Advances 1 safe Farm Day per 30 real minutes, capped at 3 days (`MAX_OFFLINE_DAYS = 3`), using `computeStateForNextDay(state, false, { offlineSafe: true })`. Crops, forest, sprinklers, cow breeding/milking/fertilizer, and cellar aging progress, while crows (`processNerfs`), `processCowAttrition`, `processCellarSpoilage`, and `applyLoanInterest` pause while away.
- **Active Sleep ("Sleep Together 🌙"):** When 2 partners are online, both toggle `sleepReady: true`; the lexicographically lowest `playerId` dispatches one idempotent `SLEEP_NEXT_DAY({ expectedDayCount })` running full unmodified Farmhand rules (`offlineSafe: false`), then clears `sleepReady`.
