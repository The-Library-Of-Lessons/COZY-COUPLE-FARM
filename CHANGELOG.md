# Changelog

All notable changes to **Cozy Couple Farm 3D** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.5.0] - 2026-12-08

### Added
- **FarmVille-Level Procedural Painterly 3D Revamp (`world/textureFactory.js`, `world/sceneManager.js`, `world/structures.js`, `world/plotRenderer.js`, `world/treeRenderer.js`, `world/animalRenderer.js`, `world/avatarRenderer.js`):** Added cached procedural CanvasTextures (furrowed wet/dry soil, mottled meadow grass, cobblestone paths, wood planks, scalloped roof shingles, cream plaster, tree bark, animated ocean caustics, gradient sky dome), `ACESFilmicToneMapping`, 3-tier sculpted diorama island (meadow, sandy beach, rocky cliff, pulsing shoreline foam), Storybook Couple Cottage with porch & flower boxes, striped Market Stall Sell Bin, mossy-stone Pond & Pier with lotus lily pads, raised timber-rimmed crop beds, multi-cluster swaying trees, rounded livestock & avatars with eye catchlights, instanced swaying grass tufts, and daytime butterflies.
- **Smart Graphics Quality Presets (`config/constants.js`, `ui/hudUi.js`):** Added `High` (`✨`), `Cozy` (`🌿`), and `Lite` (`🔋`) presets adjusting DPR, shadow map size, grass tufts, butterflies, and water ripples on the fly.
- **Mobile Fullscreen Support (`systems/fullscreenSystem.js`, `public/manifest.json`, `public/assets/icon.svg`):** Added 1-tap Fullscreen + landscape orientation lock on Android Chrome/Edge, auto-fullscreen on Create/Join/Demo tap, `100dvh` + `visualViewport` canvas resize sync, and PWA manifest + iOS Safari Add-to-Home-Screen fullscreen guide modal.
- **Storybook HUD & Floating Popups (`styles/main.css`, `ui/hudUi.js`):** Restyled HUD pills and cards into tactile warm-oak/parchment frames and added floating world-to-screen `+XP`, `+🪙`, and `+💖` popups.

### Fixed
- **Mobile Lobby Create Room & Demo Mode Clipping (`index.html`, `styles/main.css`, `ui/lobbyUi.js`):** Fixed `touch-action: none` blocking modal scrolling by adding `.modal-scroll-overlay` (`touch-action: pan-y`), redesigned `#lobby-modal` to a compact landscape-first layout so **Create Room / Join / Demo Mode** buttons stay visible and tappable on short mobile screens, and added `try/catch/finally` + 12s timeout handling for online/offline startup.

## [0.4.1] - 2026-12-08

### Added
- **Create / Detect / Join Multiplayer Lobby (`ui/lobbyUi.js`, `net/firebaseAdapter.js`, `database.rules.json`):** Added an ephemeral `/open_rooms` live lobby index so when one partner taps **🏡 Create Room**, the other partner immediately sees an active room card (`"<Name> is playing in <CODE>"`) with a 1-tap **❤️ Join** button as well as a **🤝 Join with Code** button and live code-detection hint.
- **Shareable Invite Links (`?farm=CODE`):** Clicking the Farm Code pill in the HUD copies the direct invite URL (`?farm=CODE`) which pre-fills the code automatically on the partner's device.

### Fixed
- **Cross-Device Clock Skew & Presence Reliability:** Switched `players/$pid.lastSeen` and `open_rooms/$farmCode.updatedAt` to Firebase `serverTimestamp()`, raised `PLAYER_STALE_MS` to `45s`, tracked `.info/serverTimeOffset` readiness via `isPlayerOnline()`, synced `location` inside `ingestPlayers()`, and removed the silent fallback to Offline Demo Mode on online connection errors so real errors are surfaced clearly.

## [0.4.0] - 2026-12-08

### Added
- **Couple "Life Together" (`systems/coupleSystem.js`):** Added synchronized **Hold Hands** (`🤝 Hold Hands` / `💔 Let Go`) with linked avatar posture, midpoint heart trail, side-by-side walking (including Demo Bot support), and automatic release when moving apart; upgraded to an expandable **10-Emote Wheel** (`😊`) with `dance`, `wave`, `sleepy`, and `hug` avatar animations; added **Couple Milestones & Love Meter** (`#milestones-modal` via the HUD 💖 pill) with 8 persistent milestones and 2 milestone-unlocked hats (`👑 Heart Crown`, `🐾 Cozy Ears`).
- **Adoptable Farm Pet (`world/petRenderer.js`, `systems/petSystem.js`):** Added procedural 3D **Cozy Puppy** (`🐶`) and **Cozy Kitten** (`🐱`) unlocked at Level 8 (`400 🪙`) in the Shop's Animals tab with custom naming/renaming, follow & wander AI, petting (`+1 Pet ❤️`, `-20s` dig cooldown), and periodic **Buried Treasure Digs** awarding bonus Coins or unlocked Seeds.
- **Living World Atmosphere (`world/atmosphereSystem.js`):** Added deterministic clock-synced **12-Minute Day/Night Cycle** (Dawn, Day, Dusk, Night) blending cleanly over all 3 Themes with glowing cottage windows, 2 warm path lamp posts (`world/structures.js`), and pooled `InstancedMesh` fireflies; plus deterministic **4-Minute Weather** (Clear, Drifting Petals, Rain Showers with gentle Web Audio rain ambience and automatic watering of dry planted crops).
- **Schema & Security (`SCHEMA_VERSION = 4`):** Added strict validation in `database.rules.json` for `/pet`, `/milestones`, `players/$pid.holdingWith`, and lifetime `meta` counters (`totalHarvests`, `totalHugs`, `totalFish`).

## [0.3.0] - 2026-12-08

### Added
- **Livestock & Barn Animals (`world/animalRenderer.js`, `systems/animalSystem.js`):** Added Chickens (Lv 4), Pond Ducks (Lv 6), Dairy Cows (Lv 7), and Fluffy Sheep (Lv 10) with procedural 3D models, home landmarks (Coop, Pasture, Hay Bale), wandering/swimming AI, crop-or-hay feeding, petting (+1 heart & timer boost), 2× produce at 5+ hearts, and a new **🐾 Animals** Shop tab.
- **Pond Dock Fishing Mini-Game (`systems/fishingSystem.js`, `world/structures.js`):** Added pond dock casting (unlocks Lv 4), 3D bobber splash indicator, one-thumb timing-bar reel overlay (`#fishing-overlay`), 6 fish species (including Sunset Heartfish with Sunset theme bonus & `+2 Love Hearts`), and the **Fiberglass Fishing Rod** upgrade (Lv 10).
- **Wild Foraging (`world/forageRenderer.js`, `systems/foragingSystem.js`):** Deterministic 90-second perimeter spawns for Forest Mushrooms, Four-Leaf Clovers, Wild Berries, and Riverside Shells.
- **Schema & Security (`SCHEMA_VERSION = 3`):** Added `meta.rodLevel` and strict `/animals/$animalId` validation in `database.rules.json` plus unified Barn valuation across all 5 item categories.

## [0.2.0] - 2026-12-08

### Added
- **Expanded Crops (Levels 4–7):** Added Wheat (🌾), Tomato (🍅), Corn (🌽), and Potato (🥔) with distinct procedural 3D ready crop meshes and a horizontally scrollable Seed Bar.
- **Fruit Trees & Orchards (`world/treeRenderer.js`, `systems/treeSystem.js`):** Added Apple (🍎), Orange (🍊), and Peach (🍑) trees across 6 scenic orchard slots with shake animations, regrow timers, Couple Boost, and Barn fruit selling.
- **Shared Tool Upgrades & Land Expansion #1:** Added Copper Hoe (2×2 Till), Splash Watering Can (2×2 Water), multi-tile target ring previews, batch RTDB plot writes (`setPlotsBatch`), and South Meadow Expansion (+8 plots for 20 total plots).
- **In-Game Appearance Wardrobe (`#wardrobe-modal`):** Live editor for character name, 7 outfit colors, and 5 headwear options including unlockable Flower Crown (Lv 3) and Chef Hat (Lv 6), synced in real time.
- **Schema & Security (`SCHEMA_VERSION = 2`):** Backward-compatible migration in `core/schema.js` plus strict `database.rules.json` validation for `/trees/$treeId` and `meta` upgrade fields.

## [0.1.0] - 2026-12-08

### Added
- **Modular Zero-Build Architecture (`public/src/`):** Split the Phase 1 prototype into clean ES modules across `config/`, `core/`, `net/`, `world/`, `systems/`, and `ui/`.
- **Firebase Modular Web SDK Sync (`net/firebaseAdapter.js`):** Replaced REST polling with real-time `onValue` listeners, `onDisconnect().remove()` presence cleanup, atomic `runTransaction` updates on shared `meta`, `seeds`, and `barn`, `.info/serverTimeOffset` clock sync, and a 2-player online cap per couple farm.
- **Permanent Spark-Plan Security Rules (`database.rules.json`):** Locked root reads/writes and `/couple_farms` directory listing while enforcing schema validation on private `/couple_farms/$farmCode` paths.
- **GPU Asset Hygiene (`world/assetCache.js`):** Shared Three.js geometry/material cache and explicit `CanvasTexture` / transient particle material disposal.
- **Phase 1 Polish:**
  - Wired up live **Off-Screen Partner Pointer** (`#partner-pointer`) with directional arrow rotation.
  - Added 3 selectable cozy world themes (**Sunny Meadow**, **Sakura Spring**, **Golden Sunset**) persisted in `localStorage`.
  - Expanded reaction bar to 8 cozy emotes (`❤️`, `👋`, `✨`, `😂`, `😍`, `🥳`, `😘`, `🤗`) plus Love Hearts counter in HUD.
- **AI Governance & Testing:** Added `AGENTS.md`, `CHANGELOG.md`, `README.md`, `docs/ROADMAP.md`, and zero-dependency Node unit tests (`tests/core.test.mjs`).
