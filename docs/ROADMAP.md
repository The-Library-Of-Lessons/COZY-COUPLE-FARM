# Cozy Couple Farm 3D — Upgraded Modular Roadmap

> Archived original design document: [cozy_couple_farm_master_plan.txt](../other%20files/cozy_couple_farm_master_plan.txt)

This roadmap preserves every gameplay feature across **Levels 1–20** while aligning each phase to our layered ES architecture (`config/` → `core/` → `net/` + `world/` + `systems/` → `ui/`) and Firebase Spark Plan RTDB rules.

---

## Phase 1 — Modular Foundation & Core Farming Loop *(Current: v0.1.0)*

- **Implemented Modules:**
  - `config/`: `constants.js`, `catalogs.js`, `themes.js` (Meadow, Sakura, Sunset)
  - `core/`: `schema.js`, `rules.js`, `store.js`
  - `net/`: `storage.js`, `firebaseAdapter.js` (`onValue`, `onDisconnect`, `runTransaction`, `.info/serverTimeOffset`), `localAdapter.js`
  - `world/`: `assetCache.js`, `sceneManager.js`, `structures.js`, `plotRenderer.js`, `avatarRenderer.js`
  - `systems/`: `audioSystem.js`, `inputSystem.js`, `farmingSystem.js`, `botSystem.js`
  - `ui/`: `lobbyUi.js`, `hudUi.js` (with Off-Screen Partner Pointer & 8 emotes), `modalsUi.js`
- **Gameplay:** 12 starter plots (Till → Plant → Water → Harvest), 4 crops (Radish, Carrot, Strawberry, Lettuce), shared Coins/Hearts/XP/Level/Barn/Seeds, Couple Synergy Boost (+25% XP, +15% growth speed), Hug (+1 Love Heart), Quick Chat, and Solo Demo Mode with Partner Bot.
- **Verification:** `node --test tests/core.test.mjs` + live `database.rules.json` + Firebase Hosting.

---

## Phase 2 — Expanded Crops, Orchards, Tool Upgrades & Customization *(v0.2.0)*

- **Implemented Modules & Upgrades:**
  - Added Levels 4–7 crops to `CROPS` (`wheat`, `tomato`, `corn`, `potato`) with distinct 3D ready meshes.
  - Added `TREES` (`apple` Lv 3, `orange` Lv 5, `peach` Lv 8) with `world/treeRenderer.js` and `systems/treeSystem.js`.
  - Added shared tool upgrades (`hoe_2` 2×2 Till, `water_2` 2×2 Water) and Land Expansion #1 (`land_1` +8 South Meadow plots) with atomic `meta` transactions and `setPlotsBatch()`.
  - Added live In-Game Wardrobe (`#wardrobe-modal`) with 7 outfit colors + unlockable 🌸 Flower Crown (Lv 3) and 👨‍🍳 Chef Hat (Lv 6).
  - Updated `database.rules.json` with strict `/trees/$treeId` and optional `meta` upgrade field validation.

---

## Phase 3 — Livestock, Pond Fishing & Wild Foraging *(v0.3.0)*

- **Implemented Modules & Features:**
  - Added `ANIMALS` (`chicken` Lv 4, `duck` Lv 6, `cow` Lv 7, `sheep` Lv 10), `FISH` (6 species + `rod_2` Fiberglass Rod Lv 10), and `FORAGE_ITEMS` (mushroom, clover, wild_berry, shell).
  - Added `world/animalRenderer.js` + `systems/animalSystem.js` for livestock landmarks, wandering/swimming AI, crop-or-hay feeding, petting, and 2× produce at 5+ hearts.
  - Added `systems/fishingSystem.js` + pond dock bobber in `world/structures.js` with a one-thumb timing-bar reel mini-game.
  - Added `world/forageRenderer.js` + `systems/foragingSystem.js` for deterministic 90s perimeter spawns.
  - Updated `database.rules.json` with `meta.rodLevel` and strict `/animals/$animalId` validation.

---

## Phase 4 — Couple "Life Together", Pets & Living World *(Current: v0.4.0)*

- **Implemented Modules & Features:**
  - `public/src/systems/coupleSystem.js` — synchronized **Hold Hands**, expandable 10-Emote Wheel with avatar animations (`dance`, `wave`, `sleepy`, `hug`), Love Meter tiers, and 8 permanent Couple Milestones (`#milestones-modal`) unlocking `👑 Heart Crown` & `🐾 Cozy Ears` hats.
  - `public/src/world/petRenderer.js` & `public/src/systems/petSystem.js` — adoptable Puppy or Kitten (Lv 8), custom naming/renaming, follow & wander AI, petting, and buried treasure/seed digs.
  - `public/src/world/atmosphereSystem.js` — deterministic 12-minute Day/Night cycle derived from `storage.getServerNow()` (smooth sunrise/day/sunset/night tinting layered over Themes, glowing cottage windows & path lamp posts, pooled `InstancedMesh` fireflies) + deterministic 4-minute Weather (Clear, Drifting Petals, Rain Showers with gentle Web Audio ambience & automatic crop watering).
- **Schema & RTDB Rules Update (`SCHEMA_VERSION = 4`):** Strict validation under `/pet`, `/milestones`, `players/$pid.holdingWith`, and lifetime `meta` counters (`totalHarvests`, `totalHugs`, `totalFish`).

---

## Phase 5 — Walkable House Interior, Decorating & Cooking

- **New Modules:**
  - `public/src/world/houseInteriorRenderer.js` — smooth scene transition when entering Wooden Cottage (Lv 5+); only avatars sharing `location: 'interior' | 'exterior'` render in the same scene.
  - `public/src/systems/decorSystem.js` — Layout Wrench mode to place, rotate, and store indoor furniture (Double Bed, Sofa, Rugs, Couple Memory Wall) and outdoor decor (fences, lamps, 2-seat Couple Bench).
  - `public/src/systems/cookingSystem.js` — Kitchen Stove (Lv 6), Dairy & Mill Station (Lv 9), and Daily Couple Order Board (3 shared requests for 2x Coins + XP + Love Hearts).
- **RTDB Rules Update:** Validate `/decor/$decId`, `/house`, and `/orders`.

---

## Phase 6 — Endgame Progression (Levels 11–20) & Ambient Audio

- **Catalogs & World:**
  - Endgame crops (Eggplant, Pumpkin, Watermelon, Pineapple, Golden Sunflower, Rare Heart-Berry), trees (Mango, Coconut Palm, Cherry Blossom), livestock (Bee Hives, Pigs/Truffles), House tiers (Two-Story Farmhouse Lv 12, Dream Couple Villa Lv 18), and Land Expansions #2 & #3.
- **Audio & Polish:**
  - Gentle procedural Web Audio ambient melody (toggleable in HUD) + Memory Wall Milestone Badges + mobile battery/FPS instanced-mesh pass.
