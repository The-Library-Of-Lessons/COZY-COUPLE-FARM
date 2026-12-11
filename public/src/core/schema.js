import { EXPANSION_1_ROWS, GRID_COLS, GRID_ROWS, SCHEMA_VERSION } from '../config/constants.js';
import { CROPS, PETS } from '../config/catalogs.js';

export function sanitizeFarmCode(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
  if (cleaned.length >= 3) return cleaned;
  return 'LOVE';
}

export function sanitizePlayerName(raw) {
  const cleaned = String(raw || '').trim().slice(0, 18);
  return cleaned || 'Farmer';
}

export function createDefaultPlots() {
  const plots = {};
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const id = `plot_${r}_${c}`;
      plots[id] = {
        state: r === 0 ? 'tilled' : 'grass',
        cropId: null,
        plantedAt: 0,
        watered: false,
        boosted: false
      };
    }
  }
  return plots;
}

export function createExpansionPlots(landTier = 1) {
  const plots = {};
  if ((Number(landTier) || 0) < 1) return plots;
  for (let r = GRID_ROWS; r < GRID_ROWS + EXPANSION_1_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const id = `plot_${r}_${c}`;
      plots[id] = {
        state: 'grass',
        cropId: null,
        plantedAt: 0,
        watered: false,
        boosted: false
      };
    }
  }
  return plots;
}

export function createDefaultSeeds() {
  const seeds = {};
  Object.keys(CROPS).forEach((cropId) => {
    seeds[cropId] = 0;
  });
  seeds.radish = 4;
  seeds.carrot = 2;
  return seeds;
}

export function createDefaultFarm(farmCode = 'LOVE', now = Date.now()) {
  const safeCode = sanitizeFarmCode(farmCode);
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: {
      farmName: `Farm ${safeCode}`,
      level: 1,
      xp: 0,
      coins: 150,
      hearts: 0,
      hoeLevel: 1,
      waterLevel: 1,
      landTier: 0,
      rodLevel: 1,
      totalHarvests: 0,
      totalHugs: 0,
      totalFish: 0,
      createdAt: now
    },
    seeds: createDefaultSeeds(),
    barn: {},
    plots: createDefaultPlots(),
    players: {},
    trees: {},
    // Reserved phase-safe branches for Phases 3–6
    animals: {},
    pet: null,
    decor: {},
    house: { tier: 1, furniture: {} },
    orders: null,
    milestones: {}
  };
}

function normalizePlot(incoming, fallback) {
  if (!incoming) return fallback;
  return {
    state: incoming.state || fallback.state,
    cropId: incoming.cropId || null,
    plantedAt: Number(incoming.plantedAt || 0),
    watered: Boolean(incoming.watered),
    boosted: Boolean(incoming.boosted)
  };
}

export function normalizeFarm(raw, farmCode = 'LOVE') {
  const base = createDefaultFarm(farmCode);
  if (!raw || typeof raw !== 'object') return base;

  const meta = {
    ...base.meta,
    ...(raw.meta || {}),
    hoeLevel: Math.max(1, Number(raw.meta?.hoeLevel) || 1),
    waterLevel: Math.max(1, Number(raw.meta?.waterLevel) || 1),
    landTier: Math.max(0, Number(raw.meta?.landTier) || 0),
    rodLevel: Math.max(1, Number(raw.meta?.rodLevel) || 1),
    totalHarvests: Math.max(0, Number(raw.meta?.totalHarvests) || 0),
    totalHugs: Math.max(0, Number(raw.meta?.totalHugs) || 0),
    totalFish: Math.max(0, Number(raw.meta?.totalFish) || 0)
  };

  const expectedPlots = {
    ...base.plots,
    ...createExpansionPlots(meta.landTier)
  };

  const normalizedPlots = {};
  Object.entries(expectedPlots).forEach(([id, defaultPlot]) => {
    normalizedPlots[id] = normalizePlot(raw.plots && raw.plots[id], defaultPlot);
  });

  if (raw.plots) {
    Object.entries(raw.plots).forEach(([id, incoming]) => {
      if (!normalizedPlots[id] && incoming) {
        normalizedPlots[id] = normalizePlot(incoming, {
          state: 'grass',
          cropId: null,
          plantedAt: 0,
          watered: false,
          boosted: false
        });
      }
    });
  }

  const normalizedSeeds = { ...base.seeds };
  if (raw.seeds && typeof raw.seeds === 'object') {
    Object.entries(raw.seeds).forEach(([k, v]) => {
      normalizedSeeds[k] = Math.max(0, Number(v) || 0);
    });
  }

  const normalizedBarn = {};
  if (raw.barn && typeof raw.barn === 'object') {
    Object.entries(raw.barn).forEach(([k, v]) => {
      const qty = Math.max(0, Number(v) || 0);
      if (qty > 0) normalizedBarn[k] = qty;
    });
  }

  const normalizedTrees = {};
  if (raw.trees && typeof raw.trees === 'object') {
    Object.entries(raw.trees).forEach(([id, t]) => {
      if (!t || typeof t !== 'object' || !t.type) return;
      normalizedTrees[id] = {
        type: String(t.type),
        x: Number(t.x || 0),
        z: Number(t.z || 0),
        slotIndex: t.slotIndex !== undefined ? Number(t.slotIndex) : 0,
        lastHarvestedAt: Number(t.lastHarvestedAt || 0)
      };
    });
  }

  const normalizedAnimals = {};
  if (raw.animals && typeof raw.animals === 'object') {
    Object.entries(raw.animals).forEach(([id, a]) => {
      if (!a || typeof a !== 'object' || !a.type) return;
      normalizedAnimals[id] = {
        type: String(a.type),
        name: sanitizePlayerName(a.name || a.type),
        fedAt: Number(a.fedAt || 0),
        readyAt: Number(a.readyAt || 0),
        pettedAt: Number(a.pettedAt || 0),
        hearts: Math.max(0, Number(a.hearts) || 0)
      };
    });
  }

  let normalizedPet = null;
  if (raw.pet && typeof raw.pet === 'object' && PETS[raw.pet.type]) {
    const petCfg = PETS[raw.pet.type];
    normalizedPet = {
      type: raw.pet.type,
      name: sanitizePlayerName(raw.pet.name || petCfg.defaultName),
      adoptedAt: Math.max(0, Number(raw.pet.adoptedAt) || 0),
      pettedAt: Math.max(0, Number(raw.pet.pettedAt) || 0),
      lastDigAt: Math.max(0, Number(raw.pet.lastDigAt) || 0),
      hearts: Math.max(0, Number(raw.pet.hearts) || 0)
    };
  }

  const normalizedMilestones = {};
  if (raw.milestones && typeof raw.milestones === 'object') {
    Object.entries(raw.milestones).forEach(([k, v]) => {
      if (/^[a-z0-9_]{1,32}$/.test(k) && v) {
        normalizedMilestones[k] = typeof v === 'number' ? v : true;
      }
    });
  }

  return {
    ...base,
    ...raw,
    schemaVersion: Math.max(SCHEMA_VERSION, Number(raw.schemaVersion) || SCHEMA_VERSION),
    meta,
    seeds: normalizedSeeds,
    barn: normalizedBarn,
    plots: normalizedPlots,
    players: raw.players || {},
    trees: normalizedTrees,
    animals: normalizedAnimals,
    pet: normalizedPet,
    decor: raw.decor || {},
    house: {
      tier: (raw.house && raw.house.tier) || 1,
      furniture: (raw.house && raw.house.furniture) || {}
    },
    orders: raw.orders || null,
    milestones: normalizedMilestones
  };
}
