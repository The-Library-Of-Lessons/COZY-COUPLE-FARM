import {
  ANIMALS,
  COUPLE_TIERS,
  CROPS,
  FISH,
  FORAGE_ITEMS,
  MILESTONES,
  PETS,
  TREES,
  UPGRADES
} from '../config/catalogs.js';

export function xpForLevel(level) {
  const safeLevel = Math.max(1, Number(level) || 1);
  return 100 + (safeLevel - 1) * 75;
}

export function applyXpGain(meta, xpAmount) {
  const next = { ...meta };
  next.xp = (Number(next.xp) || 0) + Math.max(0, Number(xpAmount) || 0);
  next.level = Math.max(1, Number(next.level) || 1);

  let levelsGained = 0;
  while (next.xp >= xpForLevel(next.level)) {
    next.xp -= xpForLevel(next.level);
    next.level += 1;
    levelsGained += 1;
  }

  return {
    meta: next,
    leveledUp: levelsGained > 0,
    levelsGained
  };
}

export function getPlotStage(plotData, now = Date.now()) {
  if (!plotData || plotData.state === 'grass') return 'grass';
  if (plotData.state === 'tilled') return 'tilled';

  const crop = CROPS[plotData.cropId];
  if (!crop) return 'tilled';
  if (!plotData.watered) return 'planted_dry';

  const effectiveMs = plotData.boosted ? crop.growMs * 0.85 : crop.growMs;
  const elapsed = Math.max(0, now - (plotData.plantedAt || 0));

  if (elapsed >= effectiveMs) return 'ready';
  if (elapsed >= effectiveMs * 0.45) return 'growing';
  return 'sprout';
}

export function getPlotRemainingMs(plotData, now = Date.now()) {
  if (!plotData || !plotData.cropId || !plotData.watered) return 0;
  const crop = CROPS[plotData.cropId];
  if (!crop) return 0;
  const effectiveMs = plotData.boosted ? crop.growMs * 0.85 : crop.growMs;
  const elapsed = Math.max(0, now - (plotData.plantedAt || 0));
  return Math.max(0, effectiveMs - elapsed);
}

export function computeHarvestXp(item, isCoupleNearby) {
  if (!item) return 0;
  return isCoupleNearby ? Math.round(item.xp * 1.25) : item.xp;
}

export function getBarnItemInfo(itemId) {
  if (CROPS[itemId]) {
    const c = CROPS[itemId];
    return {
      id: c.id,
      name: c.name,
      emoji: c.emoji,
      sellValue: c.sellValue
    };
  }
  const tree = Object.values(TREES).find((t) => t.fruitId === itemId);
  if (tree) {
    return {
      id: tree.fruitId,
      name: tree.fruitName,
      emoji: tree.fruitEmoji,
      sellValue: tree.sellValue
    };
  }
  const animal = Object.values(ANIMALS).find((a) => a.produceId === itemId);
  if (animal) {
    return {
      id: animal.produceId,
      name: animal.produceName,
      emoji: animal.produceEmoji,
      sellValue: animal.sellValue
    };
  }
  if (FISH[itemId]) {
    const f = FISH[itemId];
    return {
      id: f.id,
      name: f.name,
      emoji: f.emoji,
      sellValue: f.sellValue
    };
  }
  if (FORAGE_ITEMS[itemId]) {
    const fo = FORAGE_ITEMS[itemId];
    return {
      id: fo.id,
      name: fo.name,
      emoji: fo.emoji,
      sellValue: fo.sellValue
    };
  }
  return null;
}

export function calculateBarnTotal(barn) {
  if (!barn || typeof barn !== 'object') return 0;
  return Object.entries(barn).reduce((sum, [itemId, qty]) => {
    const count = Math.max(0, Number(qty) || 0);
    const info = getBarnItemInfo(itemId);
    if (!info || count <= 0) return sum;
    return sum + count * info.sellValue;
  }, 0);
}

export function canBuySeed(meta, crop) {
  if (!meta || !crop) return { ok: false, reason: 'invalid' };
  if ((Number(meta.level) || 1) < crop.unlockLevel) {
    return { ok: false, reason: 'locked' };
  }
  if ((Number(meta.coins) || 0) < crop.seedCost) {
    return { ok: false, reason: 'insufficient_coins' };
  }
  return { ok: true, reason: null };
}

export function isTreeReady(treeData, now = Date.now()) {
  if (!treeData || !TREES[treeData.type]) return false;
  if (!treeData.lastHarvestedAt) return true;
  const cfg = TREES[treeData.type];
  return Math.max(0, now - treeData.lastHarvestedAt) >= cfg.regrowMs;
}

export function getTreeRemainingMs(treeData, now = Date.now()) {
  if (!treeData || !TREES[treeData.type] || !treeData.lastHarvestedAt) return 0;
  const cfg = TREES[treeData.type];
  const elapsed = Math.max(0, now - treeData.lastHarvestedAt);
  return Math.max(0, cfg.regrowMs - elapsed);
}

export function canBuyTree(meta, treeEntry, existingTreesCount, maxSlots) {
  if (!meta || !treeEntry) return { ok: false, reason: 'invalid' };
  if (existingTreesCount >= maxSlots) {
    return { ok: false, reason: 'full' };
  }
  if ((Number(meta.level) || 1) < treeEntry.unlockLevel) {
    return { ok: false, reason: 'locked' };
  }
  if ((Number(meta.coins) || 0) < treeEntry.treeCost) {
    return { ok: false, reason: 'insufficient_coins' };
  }
  return { ok: true, reason: null };
}

export function getSplashPlotIds(centerPlotId, toolLevel, availablePlots) {
  if (!availablePlots || !availablePlots[centerPlotId]) return [];
  if ((Number(toolLevel) || 1) < 2) return [centerPlotId];

  const match = /^plot_([0-9]+)_([0-9]+)$/.exec(centerPlotId);
  if (!match) return [centerPlotId];

  const r = Number(match[1]);
  const c = Number(match[2]);
  const candidates = [
    `plot_${r}_${c}`,
    `plot_${r}_${c + 1}`,
    `plot_${r + 1}_${c}`,
    `plot_${r + 1}_${c + 1}`
  ];
  return candidates.filter((id) => Boolean(availablePlots[id]));
}

export function canBuyUpgrade(meta, upgradeId) {
  const upg = UPGRADES[upgradeId];
  if (!meta || !upg) return { ok: false, reason: 'invalid' };
  const currentVal = Number(meta[upg.metaKey]) || (upg.metaKey === 'landTier' ? 0 : 1);
  if (currentVal >= upg.targetLevel) {
    return { ok: false, reason: 'owned' };
  }
  if ((Number(meta.level) || 1) < upg.unlockLevel) {
    return { ok: false, reason: 'locked' };
  }
  if ((Number(meta.coins) || 0) < upg.cost) {
    return { ok: false, reason: 'insufficient_coins' };
  }
  return { ok: true, reason: null };
}

export function getAnimalState(animal, now = Date.now()) {
  if (!animal || !ANIMALS[animal.type]) return 'hungry';
  if (!animal.readyAt) return 'hungry';
  return now >= animal.readyAt ? 'ready' : 'producing';
}

export function getAnimalRemainingMs(animal, now = Date.now()) {
  if (!animal || !animal.readyAt) return 0;
  return Math.max(0, animal.readyAt - now);
}

export function canPetAnimal(animal, now = Date.now()) {
  if (getAnimalState(animal, now) !== 'producing') return false;
  return !animal.pettedAt || animal.pettedAt < (animal.fedAt || 0);
}

export function getAnimalYield(animal) {
  return (Number(animal?.hearts) || 0) >= 5 ? 2 : 1;
}

export function canBuyAnimal(meta, animalEntry, existingAnimals, maxTotal, maxPerType) {
  if (!meta || !animalEntry) return { ok: false, reason: 'invalid' };
  const list = Object.values(existingAnimals || {});
  if (list.length >= maxTotal) {
    return { ok: false, reason: 'full' };
  }
  const sameTypeCount = list.filter((a) => a && a.type === animalEntry.id).length;
  if (sameTypeCount >= maxPerType) {
    return { ok: false, reason: 'type_full' };
  }
  if ((Number(meta.level) || 1) < animalEntry.unlockLevel) {
    return { ok: false, reason: 'locked' };
  }
  if ((Number(meta.coins) || 0) < animalEntry.cost) {
    return { ok: false, reason: 'insufficient_coins' };
  }
  return { ok: true, reason: null };
}

export function getFishingZoneWidth(rodLevel = 1) {
  return (Number(rodLevel) || 1) >= 2 ? 0.36 : 0.26;
}

export function pickRandomFish(rodLevel = 1, themeId = 'meadow', rng = Math.random, dayPhase = 'day') {
  const isUpgraded = (Number(rodLevel) || 1) >= 2;
  const isSunsetBonus = themeId === 'sunset' || dayPhase === 'sunset' || dayPhase === 'night';
  const entries = Object.values(FISH).map((f) => {
    let w = f.weight;
    if (isUpgraded && (f.rarity === 'Rare' || f.rarity === 'Ultra Rare' || f.rarity === 'Uncommon')) {
      w *= 2;
    }
    if (isSunsetBonus && f.sunsetWeightBonus) {
      w += f.sunsetWeightBonus;
    }
    return { fish: f, w };
  });

  const total = entries.reduce((sum, e) => sum + e.w, 0);
  let roll = Math.max(0, Math.min(0.999999, rng())) * total;
  for (const e of entries) {
    roll -= e.w;
    if (roll <= 0) return e.fish;
  }
  return entries[0].fish;
}

export function getActiveForageSpawns(now = Date.now(), respawnMs = 90000, spotCount = 8) {
  if (spotCount <= 0) return [];
  const itemKeys = Object.keys(FORAGE_ITEMS);
  if (itemKeys.length === 0) return [];

  const cycleKey = Math.floor(Math.max(0, now) / respawnMs);
  const spawnCount = Math.min(4, spotCount);
  const chosenSpots = new Set();
  const spawns = [];

  let seed = (cycleKey * 2654435761) >>> 0;
  let guard = 0;
  while (spawns.length < spawnCount && guard < 32) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const spotIndex = seed % spotCount;
    guard += 1;
    if (chosenSpots.has(spotIndex)) continue;
    chosenSpots.add(spotIndex);

    seed = (seed * 1664525 + 1013904223) >>> 0;
    const itemId = itemKeys[seed % itemKeys.length];
    spawns.push({
      spotKey: `${cycleKey}_${spotIndex}`,
      cycleKey,
      spotIndex,
      itemId
    });
  }
  return spawns;
}

export function getDayCycleState(now = Date.now(), cycleMs = 720000) {
  const safeCycle = Math.max(1000, Number(cycleMs) || 720000);
  const progress = (((Number(now) || 0) % safeCycle) + safeCycle) % safeCycle / safeCycle;

  let phase = 'day';
  let label = 'Day';
  let icon = '☀️';
  if (progress < 0.18) {
    phase = 'sunrise';
    label = 'Dawn';
    icon = '🌅';
  } else if (progress < 0.58) {
    phase = 'day';
    label = 'Day';
    icon = '☀️';
  } else if (progress < 0.76) {
    phase = 'sunset';
    label = 'Dusk';
    icon = '🌇';
  } else {
    phase = 'night';
    label = 'Night';
    icon = '🌙';
  }

  let nightFactor = 0;
  if (progress >= 0.58 && progress < 0.82) {
    nightFactor = (progress - 0.58) / 0.24;
  } else if (progress >= 0.82 && progress < 0.94) {
    nightFactor = 1;
  } else if (progress >= 0.94) {
    nightFactor = 1 - (progress - 0.94) / 0.24;
  } else if (progress < 0.18) {
    nightFactor = (0.18 - progress) / 0.24;
  }
  nightFactor = Math.max(0, Math.min(1, nightFactor));

  return {
    progress,
    phase,
    label,
    icon,
    nightFactor,
    sunAngle: progress * Math.PI * 2
  };
}

export function getWeatherState(now = Date.now(), cycleMs = 240000) {
  const safeCycle = Math.max(1000, Number(cycleMs) || 240000);
  const cycleKey = Math.floor(Math.max(0, Number(now) || 0) / safeCycle);
  const roll = ((cycleKey * 2654435761) >>> 0) % 100;

  if (roll < 55) {
    return { cycleKey, weather: 'sunny', label: 'Clear', icon: '☀️' };
  }
  if (roll < 80) {
    return { cycleKey, weather: 'petals', label: 'Petals', icon: '🌸' };
  }
  return { cycleKey, weather: 'rain', label: 'Rain', icon: '🌧️' };
}

export function canAdoptPet(meta, petEntry, existingPet) {
  if (!meta || !petEntry || !PETS[petEntry.id]) {
    return { ok: false, reason: 'invalid' };
  }
  if (existingPet) {
    return { ok: false, reason: 'already_owned' };
  }
  if ((Number(meta.level) || 1) < petEntry.unlockLevel) {
    return { ok: false, reason: 'locked' };
  }
  if ((Number(meta.coins) || 0) < petEntry.cost) {
    return { ok: false, reason: 'insufficient_coins' };
  }
  return { ok: true, reason: null };
}

export function isPetDigReady(pet, now = Date.now(), cooldownMs = 120000) {
  if (!pet) return false;
  if (!pet.lastDigAt) return true;
  return Math.max(0, now - pet.lastDigAt) >= cooldownMs;
}

export function getPetDigRemainingMs(pet, now = Date.now(), cooldownMs = 120000) {
  if (!pet || !pet.lastDigAt) return 0;
  const elapsed = Math.max(0, now - pet.lastDigAt);
  return Math.max(0, cooldownMs - elapsed);
}

export function canPetCompanion(pet, now = Date.now(), cooldownMs = 45000) {
  if (!pet) return false;
  if (!pet.pettedAt) return true;
  return Math.max(0, now - pet.pettedAt) >= cooldownMs;
}

export function pickPetDigReward(level = 1, rng = Math.random) {
  const r1 = Math.max(0, Math.min(0.999999, rng()));
  const r2 = Math.max(0, Math.min(0.999999, rng()));
  if (r1 < 0.55) {
    return {
      kind: 'coins',
      amount: 25 + Math.floor(r2 * 36)
    };
  }
  const safeLevel = Math.max(1, Number(level) || 1);
  const unlocked = Object.values(CROPS).filter((c) => c.unlockLevel <= safeLevel);
  const pool = unlocked.length > 0 ? unlocked : [CROPS.radish];
  const chosen = pool[Math.floor(r2 * pool.length)] || CROPS.radish;
  return {
    kind: 'seed',
    cropId: chosen.id,
    qty: r2 > 0.65 ? 2 : 1
  };
}

export function getCoupleLoveTier(hearts = 0) {
  const safeHearts = Math.max(0, Number(hearts) || 0);
  let current = COUPLE_TIERS[0];
  let next = COUPLE_TIERS[1] || null;
  for (let i = 0; i < COUPLE_TIERS.length; i++) {
    if (safeHearts >= COUPLE_TIERS[i].minHearts) {
      current = COUPLE_TIERS[i];
      next = COUPLE_TIERS[i + 1] || null;
    }
  }
  if (!next) {
    return { current, next: null, progressPct: 100 };
  }
  const span = Math.max(1, next.minHearts - current.minHearts);
  const pct = Math.min(100, Math.round(((safeHearts - current.minHearts) / span) * 100));
  return { current, next, progressPct: pct };
}

export function getMilestoneProgress(milestoneId, farm, context = {}) {
  const cfg = MILESTONES[milestoneId];
  if (!cfg) return { current: 0, target: 1, unlocked: false };

  const meta = farm?.meta || {};
  const unlocked = Boolean(farm?.milestones && farm.milestones[milestoneId]);
  const hearts = Number(meta.hearts) || 0;
  const harvests = Number(meta.totalHarvests) || 0;
  const hugs = Number(meta.totalHugs) || 0;
  const fish = Number(meta.totalFish) || 0;

  let rawVal = 0;
  switch (milestoneId) {
    case 'first_harvest':
    case 'master_planters':
      rawVal = harvests;
      break;
    case 'cozy_hug':
      rawVal = hugs;
      break;
    case 'sweethearts_10':
      rawVal = hearts;
      break;
    case 'first_catch':
      rawVal = fish;
      break;
    case 'heartfish_catch':
      rawVal =
        unlocked || context.caughtFishId === 'heartfish' || Number(farm?.barn?.heartfish) > 0
          ? 1
          : 0;
      break;
    case 'pet_parents':
      rawVal = farm?.pet ? 1 : 0;
      break;
    case 'love_devotion':
      rawVal = Math.max(hearts, hugs * 2);
      break;
    default:
      rawVal = 0;
  }

  const current = unlocked ? cfg.target : Math.min(cfg.target, Math.max(0, rawVal));
  return { current, target: cfg.target, unlocked };
}

export function findNewlyUnlockedMilestones(farm, context = {}) {
  if (!farm) return [];
  return Object.values(MILESTONES).filter((m) => {
    if (farm.milestones && farm.milestones[m.id]) return false;
    const prog = getMilestoneProgress(m.id, farm, context);
    return prog.current >= prog.target;
  });
}

export function isPlayerOnline(playerData, now = Date.now(), staleMs = 45000, offsetReady = true) {
  if (!playerData || !playerData.lastSeen) return false;
  if (!offsetReady) return true;
  return now - Number(playerData.lastSeen) <= staleMs;
}

export function filterActiveOpenRooms(roomsMap, now = Date.now(), staleMs = 60000, offsetReady = true) {
  if (!roomsMap || typeof roomsMap !== 'object') return [];
  return Object.entries(roomsMap)
    .map(([key, r]) => {
      if (!r || typeof r !== 'object') return null;
      const code = String(r.code || key || '').toUpperCase();
      const status = r.status === 'waiting' || r.status === 'playing' ? r.status : null;
      const updatedAt = Number(r.updatedAt || 0);
      if (!code || !r.hostName || !status || updatedAt <= 0) return null;
      if (offsetReady && now - updatedAt > staleMs) return null;
      return {
        code,
        hostId: String(r.hostId || ''),
        hostName: String(r.hostName).slice(0, 18),
        hostColor: String(r.hostColor || '#3b82f6'),
        hostHat: String(r.hostHat || 'straw'),
        farmName: String(r.farmName || `Farm ${code}`).slice(0, 32),
        level: Math.max(1, Number(r.level) || 1),
        playerCount: Math.max(1, Math.min(2, Number(r.playerCount) || 1)),
        status,
        updatedAt
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'waiting' ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
}
