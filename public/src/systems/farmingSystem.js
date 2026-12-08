import { CROPS, UPGRADES } from '../config/catalogs.js';
import {
  ANIMAL_INTERACT_RADIUS,
  COUPLE_SYNERGY_RADIUS,
  DOCK_INTERACT_RADIUS,
  FISHING_DOCK_POS,
  FORAGE_INTERACT_RADIUS,
  HUG_RADIUS,
  PET_INTERACT_RADIUS,
  PLOT_INTERACT_RADIUS,
  SELL_BIN_POS,
  SELL_INTERACT_RADIUS,
  TREE_INTERACT_RADIUS
} from '../config/constants.js';
import {
  applyXpGain,
  calculateBarnTotal,
  canBuySeed,
  canBuyUpgrade,
  computeHarvestXp,
  getPlotRemainingMs,
  getPlotStage,
  getSplashPlotIds
} from '../core/rules.js';
import { createExpansionPlots } from '../core/schema.js';
import { AppState, emit } from '../core/store.js';
import * as storage from '../net/storage.js';
import { getAnimalObjects } from '../world/animalRenderer.js';
import { getForageObjects } from '../world/forageRenderer.js';
import { getPetObject } from '../world/petRenderer.js';
import {
  getPlotObjects,
  setTargetRings,
  syncAllPlotMeshes,
  syncExpansionPlots,
  syncPlotMesh
} from '../world/plotRenderer.js';
import { spawnParticles } from '../world/sceneManager.js';
import { getTreeObjects } from '../world/treeRenderer.js';
import { interactWithAnimal } from './animalSystem.js';
import { SoundFX } from './audioSystem.js';
import { checkAndUnlockMilestones, hugPartner } from './coupleSystem.js';
import { startFishing } from './fishingSystem.js';
import { collectForage } from './foragingSystem.js';
import { interactWithPet } from './petSystem.js';
import { shakeTree } from './treeSystem.js';

let rainWaterInFlight = false;

export function isPartnerNearby() {
  const lp = AppState.localPlayer;
  return Object.values(AppState.remotePlayers).some((rp) => {
    const dx = (rp.x || 0) - lp.x;
    const dz = (rp.z || 0) - lp.z;
    return Math.hypot(dx, dz) < COUPLE_SYNERGY_RADIUS;
  });
}

export function findNearestTarget() {
  const lp = AppState.localPlayer;
  let best = null;
  let bestDist = Math.max(PLOT_INTERACT_RADIUS, TREE_INTERACT_RADIUS);

  Object.entries(AppState.remotePlayers).forEach(([id, rp]) => {
    const d = Math.hypot((rp.x || 0) - lp.x, (rp.z || 0) - lp.z);
    if (d < HUG_RADIUS && d < bestDist) {
      bestDist = d;
      best = { type: 'partner', id, name: rp.name || 'Partner', distance: d };
    }
  });

  const petObj = getPetObject();
  if (petObj) {
    const petDist = Math.hypot(petObj.x - lp.x, petObj.z - lp.z);
    if (petDist < PET_INTERACT_RADIUS && petDist < bestDist) {
      bestDist = petDist;
      best = {
        type: 'pet',
        id: 'farm_pet',
        name: petObj.name,
        petType: petObj.type,
        distance: petDist
      };
    }
  }

  const binDist = Math.hypot(SELL_BIN_POS.x - lp.x, SELL_BIN_POS.z - lp.z);
  if (binDist < SELL_INTERACT_RADIUS && binDist < bestDist) {
    bestDist = binDist;
    best = { type: 'sell', id: 'sell_bin', distance: binDist };
  }

  Object.values(getForageObjects()).forEach((fo) => {
    const d = Math.hypot(fo.x - lp.x, fo.z - lp.z);
    if (d < FORAGE_INTERACT_RADIUS && d < bestDist) {
      bestDist = d;
      best = {
        type: 'forage',
        id: fo.spotKey,
        itemId: fo.itemId,
        x: fo.x,
        z: fo.z,
        distance: d
      };
    }
  });

  Object.values(getAnimalObjects()).forEach((an) => {
    const d = Math.hypot(an.x - lp.x, an.z - lp.z);
    if (d < ANIMAL_INTERACT_RADIUS && d < bestDist) {
      bestDist = d;
      best = { type: 'animal', id: an.id, name: an.name, animalType: an.type, distance: d };
    }
  });

  const dockDist = Math.hypot(FISHING_DOCK_POS.x - lp.x, FISHING_DOCK_POS.z - lp.z);
  if (dockDist < DOCK_INTERACT_RADIUS && dockDist < bestDist) {
    bestDist = dockDist;
    best = { type: 'dock', id: 'pond_dock', distance: dockDist };
  }

  Object.values(getTreeObjects()).forEach((tr) => {
    const d = Math.hypot(tr.x - lp.x, tr.z - lp.z);
    if (d < TREE_INTERACT_RADIUS && d < bestDist) {
      bestDist = d;
      best = { type: 'tree', id: tr.id, treeType: tr.type, x: tr.x, z: tr.z, distance: d };
    }
  });

  Object.values(getPlotObjects()).forEach((p) => {
    const d = Math.hypot(p.x - lp.x, p.z - lp.z);
    if (d < PLOT_INTERACT_RADIUS && d < bestDist) {
      bestDist = d;
      best = { type: 'plot', id: p.id, x: p.x, z: p.z, distance: d };
    }
  });

  AppState.currentTarget = best;

  if (best && best.type === 'plot') {
    const now = storage.getServerNow();
    const plotObjs = getPlotObjects();
    const plot = AppState.farm.plots[best.id];
    const stage = getPlotStage(plot, now);
    const meta = AppState.farm.meta || {};

    let ringIds = [best.id];
    if (stage === 'grass' && (meta.hoeLevel || 1) >= 2) {
      ringIds = getSplashPlotIds(best.id, meta.hoeLevel, AppState.farm.plots).filter(
        (id) => getPlotStage(AppState.farm.plots[id], now) === 'grass'
      );
    } else if (stage === 'planted_dry' && (meta.waterLevel || 1) >= 2) {
      ringIds = getSplashPlotIds(best.id, meta.waterLevel, AppState.farm.plots).filter(
        (id) => getPlotStage(AppState.farm.plots[id], now) === 'planted_dry'
      );
    }
    if (ringIds.length === 0) ringIds = [best.id];
    setTargetRings(ringIds.map((id) => plotObjs[id]).filter(Boolean));
  } else {
    setTargetRings([]);
  }

  emit('target:changed', best);
}

export async function awardXp(xpAmount, statDeltas = null) {
  let didLevelUp = false;
  let newLevel = AppState.farm.meta.level;

  await storage.transactMeta((meta) => {
    const res = applyXpGain(meta, xpAmount);
    didLevelUp = res.leveledUp;
    newLevel = res.meta.level;
    if (statDeltas && typeof statDeltas === 'object') {
      Object.entries(statDeltas).forEach(([k, delta]) => {
        res.meta[k] = Math.max(0, (Number(res.meta[k]) || 0) + (Number(delta) || 0));
      });
    }
    return res.meta;
  });

  if (didLevelUp) {
    SoundFX.levelUp();
    emit('ui:toast', `🎉 LEVEL UP! Welcome to Level ${newLevel}! Check Shop & Wardrobe for unlocks!`);
  }
}

export async function performMainAction() {
  SoundFX.unlock();
  const t = AppState.currentTarget;
  if (!t) {
    emit('ui:toast', 'Walk next to a plot, fruit tree, or the Sell Bin!');
    return;
  }

  const now = storage.getServerNow();

  if (t.type === 'partner') {
    await hugPartner(t);
    return;
  }

  if (t.type === 'pet') {
    await interactWithPet();
    return;
  }

  if (t.type === 'sell') {
    emit('ui:openBarn');
    return;
  }

  if (t.type === 'forage') {
    await collectForage(t.id);
    return;
  }

  if (t.type === 'animal') {
    await interactWithAnimal(t.id);
    return;
  }

  if (t.type === 'dock') {
    startFishing();
    return;
  }

  if (t.type === 'tree') {
    await shakeTree(t.id);
    return;
  }

  if (t.type === 'plot') {
    const plot = AppState.farm.plots[t.id];
    if (!plot) return;
    const stage = getPlotStage(plot, now);
    const nearbyCouple = isPartnerNearby();
    const plotObjs = getPlotObjects();
    const meta = AppState.farm.meta || {};

    if (stage === 'grass') {
      const targetIds = getSplashPlotIds(t.id, meta.hoeLevel || 1, AppState.farm.plots).filter(
        (id) => getPlotStage(AppState.farm.plots[id], now) === 'grass'
      );
      const batch = {};
      targetIds.forEach((id) => {
        const nextPlot = { state: 'tilled', cropId: null, plantedAt: 0, watered: false, boosted: false };
        AppState.farm.plots[id] = nextPlot;
        batch[id] = nextPlot;
        if (plotObjs[id]) spawnParticles(plotObjs[id].x, plotObjs[id].z, 0x92400e, 6);
        syncPlotMesh(id, now);
      });
      SoundFX.till();
      emit(
        'ui:toast',
        targetIds.length > 1
          ? `⛏️ Copper Hoe tilled ${targetIds.length} plots!`
          : '⛏️ Soil tilled! Ready for seeds.'
      );
      await storage.setPlotsBatch(batch);
    } else if (stage === 'tilled') {
      const seedId = AppState.selectedSeed;
      const count = AppState.farm.seeds[seedId] || 0;
      const crop = CROPS[seedId];
      if (!crop || count <= 0) {
        emit('ui:toast', `Out of ${crop ? crop.name : 'crop'} seeds! Tap 🛒 Shop to buy more.`);
        emit('ui:openShop');
        return;
      }
      const nextPlot = {
        state: 'planted',
        cropId: seedId,
        plantedAt: now,
        watered: false,
        boosted: nearbyCouple
      };
      AppState.farm.seeds[seedId] = count - 1;
      AppState.farm.plots[t.id] = nextPlot;
      SoundFX.plant();
      spawnParticles(t.x, t.z, crop.leafColor, 8);
      syncPlotMesh(t.id, now);
      emit('ui:toast', `${crop.emoji} Planted ${crop.name}! Tap again to Water.`);
      await Promise.all([
        storage.setPlot(t.id, nextPlot),
        storage.transactSeeds(seedId, -1)
      ]);
    } else if (stage === 'planted_dry') {
      const targetIds = getSplashPlotIds(t.id, meta.waterLevel || 1, AppState.farm.plots).filter(
        (id) => getPlotStage(AppState.farm.plots[id], now) === 'planted_dry'
      );
      const batch = {};
      targetIds.forEach((id) => {
        const cur = AppState.farm.plots[id];
        const nextPlot = {
          ...cur,
          watered: true,
          plantedAt: now,
          boosted: Boolean(cur.boosted || nearbyCouple)
        };
        AppState.farm.plots[id] = nextPlot;
        batch[id] = nextPlot;
        if (plotObjs[id]) spawnParticles(plotObjs[id].x, plotObjs[id].z, 0x38bdf8, 8);
        syncPlotMesh(id, now);
      });
      SoundFX.water();
      if (targetIds.length > 1) {
        emit(
          'ui:toast',
          nearbyCouple
            ? `💧❤️ Splash-watered ${targetIds.length} crops with Couple Boost!`
            : `💧 Splash-watered ${targetIds.length} crops!`
        );
      } else {
        emit(
          'ui:toast',
          nearbyCouple ? '💧❤️ Watered with Couple Boost (+15% speed)!' : '💧 Watered! Growing now...'
        );
      }
      await storage.setPlotsBatch(batch);
    } else if (stage === 'sprout' || stage === 'growing') {
      const crop = CROPS[plot.cropId];
      const remSec = Math.max(1, Math.ceil(getPlotRemainingMs(plot, now) / 1000));
      emit('ui:toast', `${crop.emoji} ${crop.name} ready in ${remSec}s!`);
    } else if (stage === 'ready') {
      const crop = CROPS[plot.cropId] || CROPS.radish;
      const xpGain = computeHarvestXp(crop, nearbyCouple);
      const nextPlot = {
        state: 'tilled',
        cropId: null,
        plantedAt: 0,
        watered: false,
        boosted: false
      };
      AppState.farm.plots[t.id] = nextPlot;
      AppState.farm.barn[crop.id] = (AppState.farm.barn[crop.id] || 0) + 1;
      SoundFX.harvest();
      spawnParticles(t.x, t.z, 0xfacc15, 12);
      if (nearbyCouple) spawnParticles(t.x, t.z, 0xf43f5e, 6);
      emit('ui:popup', {
        x: t.x,
        y: 1.1,
        z: t.z,
        text: `${crop.emoji} +${xpGain} XP`,
        color: '#fef08a'
      });
      syncPlotMesh(t.id, now);
      emit(
        'ui:toast',
        nearbyCouple
          ? `${crop.emoji} Harvested ${crop.name}! ❤️ Couple Boost +${xpGain} XP`
          : `${crop.emoji} Harvested ${crop.name}! (+${xpGain} XP)`
      );
      await Promise.all([
        storage.setPlot(t.id, nextPlot),
        storage.transactBarn((barn) => ({
          ...barn,
          [crop.id]: (Number(barn[crop.id]) || 0) + 1
        })),
        awardXp(xpGain, { totalHarvests: 1 })
      ]);
      await checkAndUnlockMilestones();
    }
    emit('farm:changed');
  }
}

export async function buySeed(cropId) {
  const crop = CROPS[cropId];
  const check = canBuySeed(AppState.farm.meta, crop);
  if (!check.ok) {
    if (check.reason === 'locked') {
      emit('ui:toast', `🔒 Unlocks at Level ${crop.unlockLevel}!`);
    } else if (check.reason === 'insufficient_coins') {
      emit('ui:toast', 'Not enough coins! Harvest & sell crops in the Barn.');
    }
    return;
  }

  let purchased = false;
  await storage.transactMeta((meta) => {
    if ((Number(meta.coins) || 0) < crop.seedCost) return meta;
    purchased = true;
    return { ...meta, coins: meta.coins - crop.seedCost };
  });

  if (!purchased) {
    emit('ui:toast', 'Not enough coins! Harvest & sell crops in the Barn.');
    return;
  }

  AppState.selectedSeed = cropId;
  SoundFX.coin();
  await storage.transactSeeds(cropId, 1);
  emit('farm:changed');
}

export async function buyUpgrade(upgradeId) {
  const upg = UPGRADES[upgradeId];
  const check = canBuyUpgrade(AppState.farm.meta, upgradeId);
  if (!check.ok) {
    if (check.reason === 'owned') {
      emit('ui:toast', `✅ Already unlocked ${upg.name}!`);
    } else if (check.reason === 'locked') {
      emit('ui:toast', `🔒 Unlocks at Level ${upg.unlockLevel}!`);
    } else if (check.reason === 'insufficient_coins') {
      emit('ui:toast', 'Not enough coins! Harvest & sell crops in the Barn.');
    }
    return;
  }

  let purchased = false;
  await storage.transactMeta((meta) => {
    const curVal = Number(meta[upg.metaKey]) || (upg.metaKey === 'landTier' ? 0 : 1);
    if ((Number(meta.coins) || 0) < upg.cost || curVal >= upg.targetLevel) return meta;
    purchased = true;
    return {
      ...meta,
      coins: meta.coins - upg.cost,
      [upg.metaKey]: upg.targetLevel
    };
  });

  if (!purchased) {
    emit('ui:toast', 'Could not complete upgrade — try again!');
    return;
  }

  if (upgradeId === 'land_1') {
    const expPlots = createExpansionPlots(1);
    Object.entries(expPlots).forEach(([id, data]) => {
      if (!AppState.farm.plots[id]) AppState.farm.plots[id] = data;
    });
    await storage.setPlotsBatch(expPlots);
    syncExpansionPlots();
    syncAllPlotMeshes(storage.getServerNow());
    SoundFX.levelUp();
    emit('ui:toast', '🌱 South Meadow unlocked! +8 new farm plots!');
  } else {
    SoundFX.coin();
    emit('ui:toast', `${upg.emoji} Unlocked ${upg.name}!`);
  }
  emit('farm:changed');
}

export async function sellAllBarn() {
  const snapshotTotal = calculateBarnTotal(AppState.farm.barn);
  if (snapshotTotal <= 0) {
    emit('ui:toast', 'Your Barn is empty! Harvest some crops or fruit first.');
    return;
  }

  let soldTotal = 0;
  await storage.transactBarn((barn) => {
    soldTotal = calculateBarnTotal(barn);
    if (soldTotal <= 0) return barn;
    return {};
  });

  if (soldTotal <= 0) {
    emit('ui:toast', 'Your Barn is empty! Harvest some crops or fruit first.');
    return;
  }

  await storage.transactMeta((meta) => ({
    ...meta,
    coins: (Number(meta.coins) || 0) + soldTotal
  }));

  SoundFX.coin();
  emit('ui:popup', {
    x: SELL_BIN_POS.x,
    y: 1.6,
    z: SELL_BIN_POS.z,
    text: `+${soldTotal} 🪙`,
    color: '#fde047'
  });
  emit('ui:toast', `🪙 Sold harvest for +${soldTotal} Coins!`);
  emit('farm:changed');
}

export async function waterAllDryPlotsFromRain(now = Date.now()) {
  if (rainWaterInFlight || !AppState.connected) return;
  const plots = AppState.farm.plots || {};
  const dryIds = Object.keys(plots).filter((id) => getPlotStage(plots[id], now) === 'planted_dry');
  if (dryIds.length === 0) return;

  rainWaterInFlight = true;
  try {
    const plotObjs = getPlotObjects();
    const batch = {};
    dryIds.forEach((id, idx) => {
      const cur = plots[id];
      const nextPlot = {
        ...cur,
        watered: true,
        plantedAt: now
      };
      AppState.farm.plots[id] = nextPlot;
      batch[id] = nextPlot;
      syncPlotMesh(id, now);
      if (idx < 6 && plotObjs[id]) {
        spawnParticles(plotObjs[id].x, plotObjs[id].z, 0x38bdf8, 5);
      }
    });
    await storage.setPlotsBatch(batch);
    emit('ui:toast', `🌧️ Rain shower watered ${dryIds.length} crop${dryIds.length > 1 ? 's' : ''}!`);
    emit('farm:changed');
  } finally {
    rainWaterInFlight = false;
  }
}
