import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ANIMALS, CROPS, PETS, TREES } from '../public/src/config/catalogs.js';
import { QUALITY_ORDER, QUALITY_PRESETS, STORAGE_KEYS } from '../public/src/config/constants.js';
import { ISLAND_SEASONS, SEASON_ORDER } from '../public/src/config/seasons.js';
import { THEMES, THEME_ORDER } from '../public/src/config/themes.js';
import {
  BRIDGE_ARCH_HEIGHT,
  clampToArchipelago,
  generateArchipelago,
  getBridgeElevation,
  getIslandAtPosition,
  isPointWalkable
} from '../public/src/core/archipelago.js';
import {
  createDefaultFarm,
  createExpansionPlots,
  normalizeFarm,
  sanitizeFarmCode,
  sanitizePlayerName
} from '../public/src/core/schema.js';
import {
  applyXpGain,
  calculateBarnTotal,
  canAdoptPet,
  canBuyAnimal,
  canBuySeed,
  canBuyTree,
  canBuyUpgrade,
  canPetAnimal,
  canPetCompanion,
  computeHarvestXp,
  filterActiveOpenRooms,
  findNewlyUnlockedMilestones,
  getActiveForageSpawns,
  getAnimalRemainingMs,
  getAnimalState,
  getAnimalYield,
  getBarnItemInfo,
  getCoupleLoveTier,
  getDayCycleState,
  getFishingZoneWidth,
  getMilestoneProgress,
  getPetDigRemainingMs,
  getPlotRemainingMs,
  getPlotStage,
  getSplashPlotIds,
  getTreeRemainingMs,
  getWeatherState,
  isPetDigReady,
  isPlayerOnline,
  isTreeReady,
  pickPetDigReward,
  pickRandomFish,
  xpForLevel
} from '../public/src/core/rules.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('sanitizeFarmCode and sanitizePlayerName enforce safe bounds', () => {
  assert.equal(sanitizeFarmCode('  love! '), 'LOVE');
  assert.equal(sanitizeFarmCode('ab'), 'LOVE');
  assert.equal(sanitizeFarmCode('cozy1234567890'), 'COZY12345678');
  assert.equal(sanitizePlayerName('   '), 'Farmer');
  assert.equal(sanitizePlayerName('  Jenniva  '), 'Jenniva');
});

test('createDefaultFarm creates v4 schema with 12 plots, upgrade defaults, and starter seeds', () => {
  const farm = createDefaultFarm('ROSE', 1733640000000);
  assert.equal(farm.schemaVersion, 4);
  assert.equal(farm.meta.farmName, 'Farm ROSE');
  assert.equal(farm.meta.coins, 150);
  assert.equal(farm.meta.hoeLevel, 1);
  assert.equal(farm.meta.waterLevel, 1);
  assert.equal(farm.meta.landTier, 0);
  assert.equal(farm.meta.rodLevel, 1);
  assert.equal(farm.meta.totalHarvests, 0);
  assert.equal(farm.meta.totalHugs, 0);
  assert.equal(farm.meta.totalFish, 0);
  assert.equal(farm.pet, null);
  assert.deepEqual(farm.milestones, {});
  assert.equal(Object.keys(farm.plots).length, 12);
  assert.equal(farm.plots.plot_0_0.state, 'tilled');
  assert.equal(farm.plots.plot_1_0.state, 'grass');
  assert.equal(farm.seeds.radish, 4);
  assert.equal(farm.seeds.carrot, 2);
  assert.equal(farm.seeds.wheat, 0);
});

test('normalizeFarm migrates Phase 1/2/3 farms to v4 with expansion plots, trees, animals, pet, and milestones', () => {
  const normalized = normalizeFarm(
    {
      schemaVersion: 1,
      meta: { farmName: 'Our Farm', level: 8, xp: 40, coins: 420, hearts: 5, landTier: 1 },
      plots: {
        plot_0_0: { state: 'planted', cropId: 'wheat', plantedAt: 1000, watered: true }
      },
      trees: {
        tree_0: { type: 'apple', x: -7.8, z: -1.2, slotIndex: 0, lastHarvestedAt: 5000 }
      },
      animals: {
        animal_0: { type: 'chicken', name: 'Clucky', fedAt: 1000, readyAt: 121000, hearts: 3 }
      },
      pet: {
        type: 'puppy',
        name: '  Biscuit  ',
        adoptedAt: 2000,
        pettedAt: 3000,
        lastDigAt: 4000,
        hearts: 2
      },
      milestones: {
        first_harvest: 12345,
        'invalid key!': true
      }
    },
    'OURFARM'
  );

  assert.equal(normalized.schemaVersion, 4);
  assert.equal(normalized.meta.hoeLevel, 1);
  assert.equal(normalized.meta.waterLevel, 1);
  assert.equal(normalized.meta.landTier, 1);
  assert.equal(normalized.meta.rodLevel, 1);
  assert.equal(normalized.meta.totalHarvests, 0);
  assert.equal(Object.keys(normalized.plots).length, 20);
  assert.equal(normalized.plots.plot_3_0.state, 'grass');
  assert.equal(normalized.plots.plot_4_3.state, 'grass');
  assert.deepEqual(normalized.barn, {});
  assert.equal(normalized.trees.tree_0.type, 'apple');
  assert.equal(normalized.animals.animal_0.name, 'Clucky');
  assert.equal(normalized.animals.animal_0.hearts, 3);
  assert.equal(normalized.pet.type, 'puppy');
  assert.equal(normalized.pet.name, 'Biscuit');
  assert.equal(normalized.pet.hearts, 2);
  assert.equal(normalized.milestones.first_harvest, 12345);
  assert.equal(normalized.milestones['invalid key!'], undefined);
});

test('createExpansionPlots returns 8 plots only when landTier >= 1', () => {
  assert.equal(Object.keys(createExpansionPlots(0)).length, 0);
  const exp = createExpansionPlots(1);
  assert.equal(Object.keys(exp).length, 8);
  assert.ok(exp.plot_3_0);
  assert.ok(exp.plot_4_3);
});

test('plot lifecycle stages and Couple Boost timing work for Phase 1 & Phase 2 crops', () => {
  const t0 = 1000000;
  assert.equal(getPlotStage({ state: 'grass' }, t0), 'grass');
  assert.equal(getPlotStage({ state: 'tilled' }, t0), 'tilled');
  assert.equal(
    getPlotStage({ state: 'planted', cropId: 'radish', plantedAt: t0, watered: false }, t0),
    'planted_dry'
  );

  const normalPlot = { state: 'planted', cropId: 'radish', plantedAt: t0, watered: true, boosted: false };
  assert.equal(getPlotStage(normalPlot, t0 + 5000), 'sprout');
  assert.equal(getPlotStage(normalPlot, t0 + 15000), 'growing');
  assert.equal(getPlotStage(normalPlot, t0 + 30000), 'ready');

  const boostedPlot = { ...normalPlot, boosted: true };
  assert.equal(getPlotStage(boostedPlot, t0 + 25500), 'ready');
  assert.equal(getPlotRemainingMs(boostedPlot, t0 + 20000), 5500);

  const wheatPlot = { state: 'planted', cropId: 'wheat', plantedAt: t0, watered: true, boosted: false };
  assert.equal(getPlotStage(wheatPlot, t0 + 149000), 'growing');
  assert.equal(getPlotStage(wheatPlot, t0 + 150000), 'ready');
});

test('XP leveling, Couple Boost XP, unified Barn valuation across all 5 categories, and Seed shop rules', () => {
  assert.equal(xpForLevel(1), 100);
  assert.equal(xpForLevel(2), 175);

  const xpResult = applyXpGain({ level: 1, xp: 90, coins: 150, hearts: 0 }, 200);
  assert.equal(xpResult.leveledUp, true);
  assert.equal(xpResult.levelsGained, 2);
  assert.equal(xpResult.meta.level, 3);
  assert.equal(xpResult.meta.xp, 15);

  assert.equal(computeHarvestXp(CROPS.radish, false), 18);
  assert.equal(computeHarvestXp(CROPS.radish, true), 23);

  assert.equal(getBarnItemInfo('apple')?.name, 'Apple');
  assert.equal(getBarnItemInfo('wheat')?.name, 'Wheat');
  assert.equal(getBarnItemInfo('egg')?.name, 'Egg');
  assert.equal(getBarnItemInfo('koi')?.name, 'Ribbon Koi');
  assert.equal(getBarnItemInfo('clover')?.name, 'Four-Leaf Clover');

  const barnTotal = calculateBarnTotal({
    radish: 2,
    apple: 1,
    egg: 2,
    koi: 1,
    clover: 1,
    unknown: 5
  });
  assert.equal(barnTotal, 2 * 22 + 26 + 2 * 42 + 180 + 36);

  assert.deepEqual(canBuySeed({ level: 3, coins: 150 }, CROPS.wheat), {
    ok: false,
    reason: 'locked'
  });
  assert.deepEqual(canBuySeed({ level: 4, coins: 20 }, CROPS.wheat), {
    ok: false,
    reason: 'insufficient_coins'
  });
  assert.deepEqual(canBuySeed({ level: 4, coins: 50 }, CROPS.wheat), {
    ok: true,
    reason: null
  });
});

test('orchard tree readiness, regrow timers, and purchase validation', () => {
  const t0 = 500000;
  const freshTree = { type: 'apple', x: -7.8, z: -1.2, lastHarvestedAt: 0 };
  assert.equal(isTreeReady(freshTree, t0), true);
  assert.equal(getTreeRemainingMs(freshTree, t0), 0);

  const regrowingTree = { type: 'apple', x: -7.8, z: -1.2, lastHarvestedAt: t0 };
  assert.equal(isTreeReady(regrowingTree, t0 + 60000), false);
  assert.equal(getTreeRemainingMs(regrowingTree, t0 + 60000), 120000);
  assert.equal(isTreeReady(regrowingTree, t0 + 180000), true);

  assert.deepEqual(canBuyTree({ level: 5, coins: 500 }, TREES.apple, 6, 6), {
    ok: false,
    reason: 'full'
  });
  assert.deepEqual(canBuyTree({ level: 2, coins: 500 }, TREES.apple, 0, 6), {
    ok: false,
    reason: 'locked'
  });
  assert.deepEqual(canBuyTree({ level: 3, coins: 100 }, TREES.apple, 0, 6), {
    ok: false,
    reason: 'insufficient_coins'
  });
  assert.deepEqual(canBuyTree({ level: 3, coins: 200 }, TREES.apple, 1, 6), {
    ok: true,
    reason: null
  });
});

test('animal states, petting rules, 2x heart yield, and buy limits', () => {
  const t0 = 1000000;
  const hungry = { type: 'chicken', name: 'Clucky', fedAt: 0, readyAt: 0, pettedAt: 0, hearts: 0 };
  assert.equal(getAnimalState(hungry, t0), 'hungry');
  assert.equal(canPetAnimal(hungry, t0), false);
  assert.equal(getAnimalYield(hungry), 1);

  const producing = {
    type: 'chicken',
    name: 'Clucky',
    fedAt: t0,
    readyAt: t0 + 120000,
    pettedAt: 0,
    hearts: 4
  };
  assert.equal(getAnimalState(producing, t0 + 20000), 'producing');
  assert.equal(getAnimalRemainingMs(producing, t0 + 20000), 100000);
  assert.equal(canPetAnimal(producing, t0 + 20000), true);

  const petted = { ...producing, pettedAt: t0 + 20000, hearts: 5 };
  assert.equal(canPetAnimal(petted, t0 + 30000), false);
  assert.equal(getAnimalState(petted, t0 + 120000), 'ready');
  assert.equal(getAnimalYield(petted), 2);

  assert.deepEqual(canBuyAnimal({ level: 3, coins: 500 }, ANIMALS.chicken, {}, 8, 2), {
    ok: false,
    reason: 'locked'
  });
  assert.deepEqual(
    canBuyAnimal(
      { level: 4, coins: 500 },
      ANIMALS.chicken,
      { a0: { type: 'chicken' }, a1: { type: 'chicken' } },
      8,
      2
    ),
    { ok: false, reason: 'type_full' }
  );
  assert.deepEqual(canBuyAnimal({ level: 4, coins: 500 }, ANIMALS.chicken, {}, 8, 2), {
    ok: true,
    reason: null
  });
});

test('fishing rarity roll and zone width respect rod level and sunset theme', () => {
  assert.equal(getFishingZoneWidth(1), 0.26);
  assert.equal(getFishingZoneWidth(2), 0.36);

  const commonFish = pickRandomFish(1, 'meadow', () => 0.01);
  assert.equal(commonFish.id, 'carp');

  // Sunset theme or night dayPhase boosts heartfish weight at top end of roll
  const sunsetRare = pickRandomFish(2, 'sunset', () => 0.99);
  assert.equal(sunsetRare.id, 'heartfish');
  const nightRare = pickRandomFish(2, 'meadow', () => 0.99, 'night');
  assert.equal(nightRare.id, 'heartfish');
});

test('deterministic Day/Night cycle and Weather state produce valid synced phases', () => {
  const cycle = 720000;
  const dawn = getDayCycleState(0.05 * cycle, cycle);
  const day = getDayCycleState(0.35 * cycle, cycle);
  const dusk = getDayCycleState(0.65 * cycle, cycle);
  const night = getDayCycleState(0.88 * cycle, cycle);

  assert.equal(dawn.phase, 'sunrise');
  assert.equal(day.phase, 'day');
  assert.equal(day.nightFactor, 0);
  assert.equal(dusk.phase, 'sunset');
  assert.ok(dusk.nightFactor > 0 && dusk.nightFactor < 1);
  assert.equal(night.phase, 'night');
  assert.equal(night.nightFactor, 1);

  const w1 = getWeatherState(240000 * 10 + 1000, 240000);
  const w2 = getWeatherState(240000 * 10 + 180000, 240000);
  assert.deepEqual(w1, w2);
  assert.ok(['sunny', 'petals', 'rain'].includes(w1.weather));
});

test('pet adoption, dig timers, petting cooldowns, and treasure rewards work', () => {
  assert.deepEqual(canAdoptPet({ level: 7, coins: 500 }, PETS.puppy, null), {
    ok: false,
    reason: 'locked'
  });
  assert.deepEqual(canAdoptPet({ level: 8, coins: 200 }, PETS.puppy, null), {
    ok: false,
    reason: 'insufficient_coins'
  });
  assert.deepEqual(canAdoptPet({ level: 8, coins: 400 }, PETS.puppy, { type: 'puppy' }), {
    ok: false,
    reason: 'already_owned'
  });
  assert.deepEqual(canAdoptPet({ level: 8, coins: 400 }, PETS.kitten, null), {
    ok: true,
    reason: null
  });

  const t0 = 500000;
  const pet = { type: 'puppy', name: 'Biscuit', pettedAt: t0, lastDigAt: t0, hearts: 1 };
  assert.equal(isPetDigReady(pet, t0 + 60000, 120000), false);
  assert.equal(getPetDigRemainingMs(pet, t0 + 60000, 120000), 60000);
  assert.equal(isPetDigReady(pet, t0 + 120000, 120000), true);
  assert.equal(canPetCompanion(pet, t0 + 10000, 45000), false);
  assert.equal(canPetCompanion(pet, t0 + 45000, 45000), true);

  const coinReward = pickPetDigReward(8, () => 0.1);
  assert.equal(coinReward.kind, 'coins');
  assert.ok(coinReward.amount >= 25 && coinReward.amount <= 60);

  const seedReward = pickPetDigReward(8, () => 0.8);
  assert.equal(seedReward.kind, 'seed');
  assert.ok(CROPS[seedReward.cropId]);
  assert.ok(seedReward.qty >= 1);
});

test('couple love tiers and milestone unlock detection track progress accurately', () => {
  const t0 = getCoupleLoveTier(0);
  assert.equal(t0.current.title, 'Budding Sprouts');
  assert.equal(t0.next.minHearts, 10);

  const t25 = getCoupleLoveTier(25);
  assert.equal(t25.current.title, 'Cozy Soulmates');

  const farm = createDefaultFarm('LOVE');
  farm.meta.totalHarvests = 1;
  farm.meta.hearts = 10;
  farm.pet = { type: 'kitten', name: 'Mochi', pettedAt: 0, lastDigAt: 0, hearts: 0 };

  const unlocked = findNewlyUnlockedMilestones(farm, { caughtFishId: 'heartfish' }).map((m) => m.id);
  assert.ok(unlocked.includes('first_harvest'));
  assert.ok(unlocked.includes('sweethearts_10'));
  assert.ok(unlocked.includes('pet_parents'));
  assert.ok(unlocked.includes('heartfish_catch'));

  farm.milestones.first_harvest = 12345;
  const prog = getMilestoneProgress('first_harvest', farm);
  assert.equal(prog.unlocked, true);
  assert.equal(prog.current, 1);
});

test('deterministic wild foraging yields identical spawns for same cycle', () => {
  const s1 = getActiveForageSpawns(180500, 90000, 8);
  const s2 = getActiveForageSpawns(220000, 90000, 8);
  const nextCycle = getActiveForageSpawns(270500, 90000, 8);

  assert.equal(s1.length, 4);
  assert.deepEqual(s1, s2);
  assert.notEqual(s1[0].cycleKey, nextCycle[0].cycleKey);
  assert.equal(new Set(s1.map((x) => x.spotIndex)).size, 4);
});

test('getSplashPlotIds computes 1x1 and 2x2 splash patches within unlocked plots', () => {
  const basePlots = createDefaultFarm('LOVE').plots;

  assert.deepEqual(getSplashPlotIds('plot_0_0', 1, basePlots), ['plot_0_0']);
  assert.deepEqual(getSplashPlotIds('plot_0_0', 2, basePlots), [
    'plot_0_0',
    'plot_0_1',
    'plot_1_0',
    'plot_1_1'
  ]);
  assert.deepEqual(getSplashPlotIds('plot_2_3', 2, basePlots), ['plot_2_3']);

  const expandedPlots = { ...basePlots, ...createExpansionPlots(1) };
  assert.deepEqual(getSplashPlotIds('plot_2_2', 2, expandedPlots), [
    'plot_2_2',
    'plot_2_3',
    'plot_3_2',
    'plot_3_3'
  ]);
});

test('canBuyUpgrade validates level, coins, and already-owned upgrades including rod_2', () => {
  assert.deepEqual(canBuyUpgrade({ level: 2, coins: 500, hoeLevel: 1 }, 'hoe_2'), {
    ok: false,
    reason: 'locked'
  });
  assert.deepEqual(canBuyUpgrade({ level: 3, coins: 50, hoeLevel: 1 }, 'hoe_2'), {
    ok: false,
    reason: 'insufficient_coins'
  });
  assert.deepEqual(canBuyUpgrade({ level: 3, coins: 200, hoeLevel: 1 }, 'hoe_2'), {
    ok: true,
    reason: null
  });
  assert.deepEqual(canBuyUpgrade({ level: 5, coins: 500, hoeLevel: 2 }, 'hoe_2'), {
    ok: false,
    reason: 'owned'
  });
  assert.deepEqual(canBuyUpgrade({ level: 10, coins: 500, rodLevel: 1 }, 'rod_2'), {
    ok: true,
    reason: null
  });
});

test('themes config covers all ordered theme entries and painterly colors', () => {
  assert.ok(THEME_ORDER.length >= 3);
  THEME_ORDER.forEach((id) => {
    assert.ok(THEMES[id], `Missing theme "${id}"`);
    assert.equal(typeof THEMES[id].sky, 'number');
    assert.equal(typeof THEMES[id].skyZenith, 'number');
    assert.equal(typeof THEMES[id].skyHorizon, 'number');
    assert.equal(typeof THEMES[id].beach, 'number');
    assert.equal(typeof THEMES[id].cliff, 'number');
    assert.equal(THEMES[id].foliage.length, 3);
  });
});

test('quality presets and storage keys cover high, cozy, and lite tiers', () => {
  assert.deepEqual(QUALITY_ORDER, ['high', 'cozy', 'lite']);
  assert.equal(typeof STORAGE_KEYS.quality, 'string');
  QUALITY_ORDER.forEach((id) => {
    const q = QUALITY_PRESETS[id];
    assert.ok(q, `Missing quality preset "${id}"`);
    assert.ok(q.maxDpr >= 1 && q.maxDpr <= 2);
    assert.ok(q.shadowMapSize >= 512);
    assert.equal(typeof q.waterWaves, 'boolean');
  });
});

test('firebase.json and database.rules.json uphold Spark Plan and Phase 4 rules', () => {
  const firebaseJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8'));
  const rulesJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'database.rules.json'), 'utf8'));

  assert.equal(firebaseJson.hosting.public, 'public');
  assert.equal(firebaseJson.database.rules, 'database.rules.json');

  assert.equal(rulesJson.rules['.read'], false);
  assert.equal(rulesJson.rules['.write'], false);
  assert.equal(rulesJson.rules.couple_farms['.read'], false);
  assert.equal(rulesJson.rules.couple_farms['.write'], false);

  const farmRules = rulesJson.rules.couple_farms['$farmCode'];
  assert.ok(farmRules['.read'].includes('^[A-Z0-9]{3,12}$'));
  assert.ok(farmRules.meta.hoeLevel['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.meta.waterLevel['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.meta.landTier['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.meta.rodLevel['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.meta.totalHarvests['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.meta.totalHugs['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.meta.totalFish['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.players['$pid'].holdingWith['.validate'].includes('!newData.exists()'));
  assert.ok(farmRules.trees['$treeId']['.validate'].includes('^tree_[0-9]{1,2}$'));
  assert.ok(farmRules.animals['$animalId']['.validate'].includes('^animal_[0-9]{1,2}$'));
  assert.ok(farmRules.pet['.validate'].includes("hasChildren(['type', 'name', 'pettedAt'])"));
  assert.ok(farmRules.milestones['$milestoneId']['.validate'].includes('^[a-z0-9_]{1,32}$'));

  const openRoomsRules = rulesJson.rules.open_rooms;
  assert.equal(openRoomsRules['.read'], true);
  assert.equal(openRoomsRules['.write'], false);
  assert.ok(openRoomsRules['$farmCode']['.write'].includes('^[A-Z0-9]{3,12}$'));
  assert.ok(openRoomsRules['$farmCode']['.validate'].includes("hasChildren(['code', 'hostId', 'hostName'"));
  assert.equal(openRoomsRules['$farmCode']['$other']['.validate'], false);
});

test('isPlayerOnline handles clock skew before offsetReady and stale thresholds', () => {
  const now = 1000000;
  assert.equal(isPlayerOnline(null, now, 45000, true), false);
  assert.equal(isPlayerOnline({ lastSeen: 0 }, now, 45000, true), false);
  assert.equal(isPlayerOnline({ lastSeen: now - 20000 }, now, 45000, true), true);
  assert.equal(isPlayerOnline({ lastSeen: now - 46000 }, now, 45000, true), false);
  // Before .info/serverTimeOffset resolves, skewed timestamps still count as online
  assert.equal(isPlayerOnline({ lastSeen: now - 120000 }, now, 45000, false), true);
  // Server timestamp slightly ahead of local clock is still online
  assert.equal(isPlayerOnline({ lastSeen: now + 5000 }, now, 45000, true), true);
});

test('filterActiveOpenRooms filters stale rooms and prioritizes waiting rooms', () => {
  const now = 2000000;
  const active = filterActiveOpenRooms(
    {
      LOVE: {
        code: 'LOVE',
        hostId: 'p_1111',
        hostName: 'Adrian',
        hostColor: '#3b82f6',
        hostHat: 'straw',
        farmName: 'Farm LOVE',
        level: 3,
        playerCount: 2,
        status: 'playing',
        updatedAt: now - 5000
      },
      COZY: {
        code: 'COZY',
        hostId: 'p_2222',
        hostName: 'Jenniva',
        hostColor: '#f43f5e',
        hostHat: 'bow',
        farmName: 'Farm COZY',
        level: 2,
        playerCount: 1,
        status: 'waiting',
        updatedAt: now - 12000
      },
      OLD1: {
        code: 'OLD1',
        hostId: 'p_3333',
        hostName: 'Ghost',
        hostColor: '#10b981',
        hostHat: 'cap',
        farmName: 'Old Farm',
        level: 1,
        playerCount: 1,
        status: 'waiting',
        updatedAt: now - 90000
      },
      BAD: { status: 'waiting' }
    },
    now,
    60000,
    true
  );

  assert.equal(active.length, 2);
  assert.equal(active[0].code, 'COZY');
  assert.equal(active[1].code, 'LOVE');
});

test('generateArchipelago builds 5 non-overlapping seasonal islands and 4 bridges seeded by farmCode', () => {
  const loveA = generateArchipelago('LOVE');
  const loveB = generateArchipelago('love');
  const cozy = generateArchipelago('COZY');

  assert.deepEqual(loveA, loveB);
  assert.equal(loveA.islands.length, 5);
  assert.equal(loveA.bridges.length, 4);
  assert.equal(loveA.islands[0].id, 'home');
  assert.equal(loveA.islands[0].cx, 0);
  assert.equal(loveA.islands[0].cz, 0);

  const seasonalIds = loveA.islands.slice(1).map((i) => i.seasonId).sort();
  assert.deepEqual(seasonalIds, [...SEASON_ORDER].sort());
  SEASON_ORDER.forEach((s) => assert.ok(ISLAND_SEASONS[s], `Missing season ${s}`));

  // Different farm codes produce distinct random island placements
  assert.notDeepEqual(
    loveA.islands.slice(1).map((i) => [i.cx, i.cz]),
    cozy.islands.slice(1).map((i) => [i.cx, i.cz])
  );

  // Every pair of islands has clear water separation and stays within [-150, 150]
  for (let i = 0; i < loveA.islands.length; i++) {
    const a = loveA.islands[i];
    assert.ok(Math.abs(a.cx) + a.radius < 150);
    assert.ok(Math.abs(a.cz) + a.radius < 150);
    for (let j = i + 1; j < loveA.islands.length; j++) {
      const b = loveA.islands[j];
      const dist = Math.hypot(a.cx - b.cx, a.cz - b.cz);
      assert.ok(dist >= 40, `Islands ${a.id} and ${b.id} too close (${dist})`);
    }
  }
});

test('clampToArchipelago, getBridgeElevation, and getIslandAtPosition work across islands and bridges', () => {
  const arch = generateArchipelago('LOVE');
  const bridge = arch.bridges[0];
  const targetIsl = arch.islands.find((i) => i.id === bridge.toId);

  // Walkable on Home, bridge midpoint, and target seasonal island
  assert.equal(isPointWalkable(0, 0, arch), true);
  const midX = (bridge.sx + bridge.ex) * 0.5;
  const midZ = (bridge.sz + bridge.ez) * 0.5;
  assert.equal(isPointWalkable(midX, midZ, arch), true);
  assert.equal(isPointWalkable(targetIsl.cx, targetIsl.cz, arch), true);

  // Bridge elevation is 0 on islands and peaks at BRIDGE_ARCH_HEIGHT in the middle
  assert.equal(getBridgeElevation(0, 0, arch), 0);
  const midElev = getBridgeElevation(midX, midZ, arch);
  assert.ok(midElev > BRIDGE_ARCH_HEIGHT * 0.9 && midElev <= BRIDGE_ARCH_HEIGHT + 1e-6);

  // Out-of-bounds ocean point clamps back onto walkable archipelago
  const clamped = clampToArchipelago(140, 140, arch);
  assert.equal(isPointWalkable(clamped.x, clamped.z, arch), true);

  assert.equal(getIslandAtPosition(0, 0, arch).id, 'home');
  assert.equal(getIslandAtPosition(midX, midZ, arch).id, 'bridge');
  assert.equal(getIslandAtPosition(targetIsl.cx, targetIsl.cz, arch).id, targetIsl.id);
});

test('database.rules.json permits archipelago player coordinates in [-150, 150]', () => {
  const rulesJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'database.rules.json'), 'utf8'));
  const playerRules = rulesJson.rules.couple_farms['$farmCode'].players['$pid'];
  assert.ok(playerRules.x['.validate'].includes('-150'));
  assert.ok(playerRules.x['.validate'].includes('150'));
  assert.ok(playerRules.z['.validate'].includes('-150'));
  assert.ok(playerRules.z['.validate'].includes('150'));
});
