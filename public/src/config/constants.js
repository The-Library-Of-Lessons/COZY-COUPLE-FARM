export const SCHEMA_VERSION = 4;

export const DEFAULT_FIREBASE_DB_URL =
  'https://cozy-couple-farm-default-rtdb.asia-southeast1.firebasedatabase.app';

export const FIREBASE_CONFIG = {
  projectId: 'cozy-couple-farm',
  databaseURL: DEFAULT_FIREBASE_DB_URL
};

export const MAX_ONLINE_PLAYERS = 2;
export const PLAYER_STALE_MS = 45000;
export const OPEN_ROOM_STALE_MS = 60000;
export const PRESENCE_HEARTBEAT_MS = 8000;
export const PRESENCE_THROTTLE_MS = 140;

export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const EXPANSION_1_ROWS = 2;
export const EXPANSION_1_GAP = 0.35;
export const PLOT_SPACING = 2.35;
export const PLOT_ORIGIN = { x: -3.5, z: -1.4 };

export const SELL_BIN_POS = { x: 5.4, z: -3.2 };
export const HOUSE_POS = { x: -5.2, z: -6.8 };
export const POND_POS = { x: 6.4, z: 3.4 };
export const FISHING_DOCK_POS = { x: 4.1, z: 3.4 };
export const FISHING_UNLOCK_LEVEL = 4;

export const ORCHARD_SLOTS = [
  { x: -7.8, z: -1.2 },
  { x: -7.8, z: 2.2 },
  { x: -7.8, z: 5.6 },
  { x: 7.6, z: -5.8 },
  { x: 8.2, z: -2.4 },
  { x: 7.2, z: 7.6 }
];

export const ANIMAL_ZONES = {
  chicken: { x: 0.2, z: -6.8, radius: 1.7, aquatic: false },
  duck: { x: 6.4, z: 3.4, radius: 1.35, aquatic: true },
  cow: { x: -6.4, z: 8.6, radius: 1.6, aquatic: false },
  sheep: { x: 4.4, z: -6.8, radius: 1.6, aquatic: false }
};

export const MAX_ANIMALS = 8;
export const MAX_ANIMALS_PER_TYPE = 2;

export const FORAGE_SPOTS = [
  { x: -9.6, z: -3.8 },
  { x: -9.8, z: 4.2 },
  { x: -4.8, z: 10.2 },
  { x: 0.8, z: 10.4 },
  { x: 5.6, z: 9.6 },
  { x: 10.2, z: 3.8 },
  { x: 10.2, z: -4.4 },
  { x: -1.8, z: -7.8 }
];
export const FORAGE_RESPAWN_MS = 90000;

export const WORLD_BOUNDS = {
  minX: -12.5,
  maxX: 12.5,
  minZ: -8.2,
  maxZ: 11.5
};

export const COUPLE_SYNERGY_RADIUS = 4.2;
export const HUG_RADIUS = 2.0;
export const HOLD_HANDS_RADIUS = 2.4;
export const HOLD_HANDS_BREAK_RADIUS = 4.2;
export const HOLD_HANDS_HEART_COOLDOWN_MS = 15000;

export const PET_UNLOCK_LEVEL = 8;
export const PET_INTERACT_RADIUS = 2.1;
export const PET_COOLDOWN_MS = 45000;
export const PET_DIG_COOLDOWN_MS = 120000;
export const PET_HOME_POS = { x: -3.1, z: -5.2 };

export const DAY_CYCLE_MS = 720000;
export const WEATHER_CYCLE_MS = 240000;

export const SELL_INTERACT_RADIUS = 2.4;
export const PLOT_INTERACT_RADIUS = 2.35;
export const TREE_INTERACT_RADIUS = 2.6;
export const ANIMAL_INTERACT_RADIUS = 2.2;
export const DOCK_INTERACT_RADIUS = 2.1;
export const FORAGE_INTERACT_RADIUS = 1.9;

export const STORAGE_KEYS = {
  playerId: 'cozy_farm_player_id',
  name: 'cozy_farm_name',
  code: 'cozy_farm_code',
  color: 'cozy_farm_color',
  hat: 'cozy_farm_hat',
  theme: 'cozy_farm_theme',
  quality: 'cozy_farm_quality',
  muted: 'cozy_farm_muted',
  offlinePrefix: 'cozy_farm_offline_'
};

export const DEFAULT_QUALITY_ID = 'cozy';
export const QUALITY_ORDER = ['high', 'cozy', 'lite'];
export const QUALITY_PRESETS = {
  high: {
    id: 'high',
    label: 'High',
    icon: '✨',
    maxDpr: 2,
    shadowMapSize: 2048,
    grassTuftCount: 180,
    butterflyCount: 10,
    waterWaves: true
  },
  cozy: {
    id: 'cozy',
    label: 'Cozy',
    icon: '🌿',
    maxDpr: 1.5,
    shadowMapSize: 1024,
    grassTuftCount: 90,
    butterflyCount: 5,
    waterWaves: true
  },
  lite: {
    id: 'lite',
    label: 'Lite',
    icon: '🔋',
    maxDpr: 1,
    shadowMapSize: 512,
    grassTuftCount: 0,
    butterflyCount: 0,
    waterWaves: false
  }
};
