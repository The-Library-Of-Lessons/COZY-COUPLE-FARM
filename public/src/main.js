import { WORLD_BOUNDS } from './config/constants.js';
import { AppState } from './core/store.js';
import * as storage from './net/storage.js';
import { SoundFX } from './systems/audioSystem.js';
import { updateDemoBot } from './systems/botSystem.js';
import { updateCoupleInteraction } from './systems/coupleSystem.js';
import {
  findNearestTarget,
  performMainAction,
  waterAllDryPlotsFromRain
} from './systems/farmingSystem.js';
import { initFishingUi, isFishingActive, updateFishing } from './systems/fishingSystem.js';
import { syncForage } from './systems/foragingSystem.js';
import { initFullscreenUi } from './systems/fullscreenSystem.js';
import { getMoveVector, initInput } from './systems/inputSystem.js';
import { initHudUi, updatePartnerPointer } from './ui/hudUi.js';
import { initLobbyUi } from './ui/lobbyUi.js';
import { initModalsUi } from './ui/modalsUi.js';
import { initAnimals, syncAllAnimals, updateAnimalsAnimation } from './world/animalRenderer.js';
import { initAtmosphere, updateAtmosphere } from './world/atmosphereSystem.js';
import { updateAvatars } from './world/avatarRenderer.js';
import { updateForageAnimation } from './world/forageRenderer.js';
import { initPet, syncPetMesh, updatePetAnimation } from './world/petRenderer.js';
import {
  buildPlots,
  syncAllPlotMeshes,
  syncExpansionPlots,
  updatePlotsAnimation
} from './world/plotRenderer.js';
import { getClock, initScene, renderScene, updateEnvironment } from './world/sceneManager.js';
import { buildStructures, updateStructures } from './world/structures.js';
import { initTrees, syncAllTrees, updateTreesAnimation } from './world/treeRenderer.js';

let lastPlotCheck = 0;
let wasMoving = false;

function gameLoop() {
  requestAnimationFrame(gameLoop);

  const clock = getClock();
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const now = Date.now();
  const serverNow = storage.getServerNow();

  const { mx, mz } = getMoveVector();
  const lobbyOpen = !document.getElementById('lobby-modal').classList.contains('hidden');
  const isMoving = !lobbyOpen && !isFishingActive() && Math.hypot(mx, mz) > 0.08;
  const lp = AppState.localPlayer;

  if (isMoving) {
    const speed = 5.0;
    lp.x = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, lp.x + mx * speed * dt));
    lp.z = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, lp.z + mz * speed * dt));
    lp.rotY = Math.atan2(mx, mz);
    lp.anim = 'walk';
    lp.animUntil = 0;
    storage.updatePresence(false);
  } else if (now >= (lp.animUntil || 0)) {
    const prevAnim = lp.anim;
    lp.anim = 'idle';
    if (wasMoving || prevAnim !== 'idle') {
      storage.updatePresence(true);
    }
  }
  wasMoving = isMoving;

  updateDemoBot(dt, now);
  updateCoupleInteraction(dt, now, isMoving);
  updateAvatars(dt, t, isMoving);
  updateEnvironment(dt, lp.x, lp.z);
  const { weatherState } = updateAtmosphere(dt, t, serverNow);
  SoundFX.setRainAmbience(weatherState.weather === 'rain');
  updateStructures(t);
  updatePlotsAnimation(t);
  updateTreesAnimation(dt, t);
  updateAnimalsAnimation(dt, t);
  updatePetAnimation(dt, t);
  updateForageAnimation(t);
  updateFishing(dt, now);
  updatePartnerPointer();

  if (now - lastPlotCheck > 250) {
    lastPlotCheck = now;
    syncAllPlotMeshes(serverNow);
    syncAllTrees(serverNow);
    syncAllAnimals(serverNow);
    syncPetMesh(serverNow);
    syncForage(serverNow);
    if (weatherState.weather === 'rain') {
      waterAllDryPlotsFromRain(serverNow);
    }
    findNearestTarget();
  }

  renderScene();
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  initScene(canvas, AppState.themeId);
  initAtmosphere();
  buildStructures();
  buildPlots();
  initTrees();
  initAnimals();
  initPet();
  syncExpansionPlots();
  syncAllPlotMeshes(Date.now());
  syncAllTrees(Date.now());
  syncAllAnimals(Date.now());
  syncPetMesh(Date.now());
  syncForage(Date.now());

  initInput(() => performMainAction());
  initFishingUi();
  initFullscreenUi();
  initLobbyUi();
  initHudUi();
  initModalsUi();

  window.addEventListener('beforeunload', () => {
    storage.disconnectFarm();
  });

  gameLoop();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
