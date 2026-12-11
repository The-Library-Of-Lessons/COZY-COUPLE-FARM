import { DEFAULT_QUALITY_ID, QUALITY_PRESETS, STORAGE_KEYS } from '../config/constants.js';
import { DEFAULT_THEME_ID } from '../config/themes.js';
import { generateArchipelago } from './archipelago.js';
import { createDefaultFarm } from './schema.js';

export function safeStorageGet(key) {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeStorageSet(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, String(val));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getOrCreatePlayerId() {
  const saved = safeStorageGet(STORAGE_KEYS.playerId);
  if (saved && /^p_[a-zA-Z0-9_-]{4,24}$/.test(saved)) {
    return saved;
  }
  const fresh = 'p_' + Math.random().toString(36).slice(2, 10);
  safeStorageSet(STORAGE_KEYS.playerId, fresh);
  return fresh;
}

const listeners = new Map();

export function on(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  return () => off(event, handler);
}

export function off(event, handler) {
  const set = listeners.get(event);
  if (set) set.delete(handler);
}

export function emit(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  set.forEach((fn) => {
    try {
      fn(payload);
    } catch (err) {
      console.error(`[store] listener error for "${event}":`, err);
    }
  });
}

const savedQuality = safeStorageGet(STORAGE_KEYS.quality);
const initialFarmCode = safeStorageGet(STORAGE_KEYS.code) || 'LOVE';

export const AppState = {
  mode: 'offline', // 'online' | 'offline'
  farmCode: initialFarmCode,
  archipelago: generateArchipelago(initialFarmCode),
  playerId: getOrCreatePlayerId(),
  selectedSeed: 'radish',
  themeId: safeStorageGet(STORAGE_KEYS.theme) || DEFAULT_THEME_ID,
  qualityId: QUALITY_PRESETS[savedQuality] ? savedQuality : DEFAULT_QUALITY_ID,
  profile: {
    name: safeStorageGet(STORAGE_KEYS.name) || 'Adrian',
    color: safeStorageGet(STORAGE_KEYS.color) || '#3b82f6',
    hat: safeStorageGet(STORAGE_KEYS.hat) || 'straw'
  },
  localPlayer: {
    x: 0.2,
    z: 4.2,
    rotY: Math.PI,
    anim: 'idle',
    animUntil: 0,
    holdingWith: null,
    location: 'exterior',
    emote: null,
    emoteAt: 0,
    chat: '',
    chatAt: 0
  },
  atmosphere: {
    phase: 'day',
    weather: 'sunny',
    nightFactor: 0,
    label: 'Day',
    icon: '☀️',
    weatherLabel: 'Clear',
    weatherIcon: '☀️'
  },
  farm: createDefaultFarm('LOVE'),
  remotePlayers: {},
  botEnabled: false,
  botState: {
    x: -2.2,
    z: 3.4,
    targetX: -2.2,
    targetZ: 1.5,
    waitUntil: 0,
    emoteAt: 0
  },
  connected: false,
  isHost: false,
  openRooms: [],
  currentTarget: null
};

export function refreshArchipelago(farmCode) {
  const code = farmCode || AppState.farmCode || 'LOVE';
  AppState.archipelago = generateArchipelago(code);
  emit('archipelago:changed', AppState.archipelago);
  return AppState.archipelago;
}
