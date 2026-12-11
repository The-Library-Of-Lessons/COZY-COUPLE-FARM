import { FORAGE_ITEMS } from '../config/catalogs.js';
import { FORAGE_RESPAWN_MS, FORAGE_SPOTS } from '../config/constants.js';
import { computeHarvestXp, getActiveForageSpawns } from '../core/rules.js';
import { AppState, emit } from '../core/store.js';
import * as storage from '../net/storage.js';
import { getForageObjects, syncForageMeshes } from '../world/forageRenderer.js';
import { spawnParticles } from '../world/sceneManager.js';
import { SoundFX } from './audioSystem.js';
import { awardXp, isPartnerNearby } from './farmingSystem.js';

const pickedKeys = new Set();
let lastCycleKey = -1;

export function syncForage(now = Date.now()) {
  const islands = AppState.archipelago?.islands || [{ id: 'home', cx: 0, cz: 0 }];
  const allSpawns = [];
  let currentCycle = -1;

  islands.forEach((isl, idx) => {
    const islandSpawns = getActiveForageSpawns(
      now + idx * 1337,
      FORAGE_RESPAWN_MS,
      FORAGE_SPOTS.length
    );
    const limited = idx === 0 ? islandSpawns : islandSpawns.slice(0, 3);
    limited.forEach((s) => {
      if (currentCycle === -1 && idx === 0) currentCycle = s.cycleKey;
      const base = FORAGE_SPOTS[s.spotIndex];
      if (!base) return;
      allSpawns.push({
        ...s,
        spotKey: `${isl.id}_${s.spotKey}`,
        islandId: isl.id,
        x: isl.cx + base.x,
        z: isl.cz + base.z
      });
    });
  });

  if (currentCycle !== lastCycleKey) {
    pickedKeys.clear();
    lastCycleKey = currentCycle;
  }
  const visible = allSpawns.filter((s) => !pickedKeys.has(s.spotKey));
  syncForageMeshes(visible);
}

export async function collectForage(spotKey) {
  const obj = getForageObjects()[spotKey];
  if (!obj) return;
  const item = FORAGE_ITEMS[obj.itemId];
  if (!item) return;

  pickedKeys.add(spotKey);
  syncForage(storage.getServerNow());

  const nearbyCouple = isPartnerNearby();
  const xpGain = computeHarvestXp(item, nearbyCouple);

  AppState.farm.barn[item.id] = (AppState.farm.barn[item.id] || 0) + 1;
  SoundFX.plant();
  spawnParticles(obj.x, obj.z, item.color, 10);

  emit(
    'ui:toast',
    nearbyCouple
      ? `${item.emoji} Foraged ${item.name}! ❤️ Couple Boost +${xpGain} XP`
      : `${item.emoji} Foraged ${item.name}! (+${xpGain} XP)`
  );

  await Promise.all([
    storage.transactBarn((barn) => ({
      ...barn,
      [item.id]: (Number(barn[item.id]) || 0) + 1
    })),
    awardXp(xpGain)
  ]);
  emit('farm:changed');
}
