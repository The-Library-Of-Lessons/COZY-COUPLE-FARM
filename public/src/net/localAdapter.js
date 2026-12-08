import { STORAGE_KEYS } from '../config/constants.js';
import { createDefaultFarm, normalizeFarm } from '../core/schema.js';
import { AppState, emit, safeStorageGet, safeStorageSet } from '../core/store.js';

let activeCode = null;

function persist() {
  if (!activeCode) return;
  safeStorageSet(`${STORAGE_KEYS.offlinePrefix}${activeCode}`, JSON.stringify(AppState.farm));
}

export function getServerNow() {
  return Date.now();
}

export function subscribeOpenRooms(callback) {
  if (typeof callback === 'function') callback([]);
  return () => {};
}

export async function connect(farmCode, _playerId, _options) {
  activeCode = farmCode;
  const raw = safeStorageGet(`${STORAGE_KEYS.offlinePrefix}${farmCode}`);
  if (raw) {
    try {
      AppState.farm = normalizeFarm(JSON.parse(raw), farmCode);
    } catch {
      AppState.farm = createDefaultFarm(farmCode);
    }
  } else {
    AppState.farm = createDefaultFarm(farmCode);
  }
  AppState.connected = true;
  persist();
}

export async function disconnect() {
  activeCode = null;
  AppState.connected = false;
}

export function updatePresence() {
  // No-op in local offline mode
}

export async function setPlot(plotId, plotData) {
  AppState.farm.plots[plotId] = { ...plotData };
  persist();
  emit('farm:plots', AppState.farm.plots);
}

export async function setPlotsBatch(plotMap) {
  if (!plotMap) return;
  Object.entries(plotMap).forEach(([plotId, plotData]) => {
    AppState.farm.plots[plotId] = { ...plotData };
  });
  persist();
  emit('farm:plots', AppState.farm.plots);
}

export async function setTree(treeId, treeData) {
  if (!AppState.farm.trees) AppState.farm.trees = {};
  AppState.farm.trees[treeId] = { ...treeData };
  persist();
  emit('farm:trees', AppState.farm.trees);
}

export async function setAnimal(animalId, animalData) {
  if (!AppState.farm.animals) AppState.farm.animals = {};
  AppState.farm.animals[animalId] = { ...animalData };
  persist();
  emit('farm:animals', AppState.farm.animals);
}

export async function setPet(petData) {
  AppState.farm.pet = petData ? { ...petData } : null;
  persist();
  emit('farm:pet', AppState.farm.pet);
}

export async function unlockMilestone(milestoneId, unlockedAt) {
  if (!AppState.farm.milestones) AppState.farm.milestones = {};
  AppState.farm.milestones[milestoneId] = Number(unlockedAt) || Date.now();
  persist();
  emit('farm:milestones', AppState.farm.milestones);
}

export async function transactMeta(mutator) {
  const next = mutator({ ...AppState.farm.meta });
  if (next) {
    AppState.farm.meta = next;
    persist();
    emit('farm:meta', AppState.farm.meta);
  }
}

export async function transactSeeds(cropId, delta) {
  const cur = Math.max(0, Number(AppState.farm.seeds[cropId]) || 0);
  AppState.farm.seeds[cropId] = Math.max(0, cur + delta);
  persist();
  emit('farm:seeds', AppState.farm.seeds);
}

export async function transactBarn(mutator) {
  const next = mutator({ ...(AppState.farm.barn || {}) });
  AppState.farm.barn = next || {};
  persist();
  emit('farm:barn', AppState.farm.barn);
}
