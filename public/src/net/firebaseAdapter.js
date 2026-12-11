import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  onDisconnect,
  runTransaction,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js';
import {
  FIREBASE_CONFIG,
  MAX_ONLINE_PLAYERS,
  OPEN_ROOM_STALE_MS,
  PLAYER_STALE_MS,
  PRESENCE_HEARTBEAT_MS,
  PRESENCE_THROTTLE_MS
} from '../config/constants.js';
import { filterActiveOpenRooms, isPlayerOnline } from '../core/rules.js';
import {
  createDefaultFarm,
  createDefaultPlots,
  createDefaultSeeds,
  createExpansionPlots,
  normalizeFarm
} from '../core/schema.js';
import { AppState, emit } from '../core/store.js';

let dbInstance = null;
let serverOffsetMs = 0;
let offsetReady = false;
let unsubs = [];
let activeFarmCode = null;
let activePlayerId = null;
let activeRoomHost = null;
let lastPresenceSentAt = 0;
let presenceTimer = null;

function ensureDb() {
  if (dbInstance) return dbInstance;
  const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
  dbInstance = getDatabase(app);

  onValue(ref(dbInstance, '.info/serverTimeOffset'), (snap) => {
    const val = snap.val();
    if (typeof val === 'number') {
      serverOffsetMs = val;
      offsetReady = true;
    }
  });

  return dbInstance;
}

function farmPath(code, sub = '') {
  return sub ? `couple_farms/${code}/${sub}` : `couple_farms/${code}`;
}

function openRoomPath(code) {
  return `open_rooms/${code}`;
}

function toRtdbPlot(plot) {
  const out = {
    state: plot.state || 'grass',
    plantedAt: Number(plot.plantedAt || 0),
    watered: Boolean(plot.watered),
    boosted: Boolean(plot.boosted)
  };
  if (plot.cropId) out.cropId = plot.cropId;
  return out;
}

function toRtdbPresence(profile, lp) {
  const payload = {
    name: profile.name || 'Farmer',
    color: profile.color || '#3b82f6',
    hat: profile.hat || 'straw',
    location: lp.location || 'exterior',
    x: Math.round(lp.x * 100) / 100,
    z: Math.round(lp.z * 100) / 100,
    rotY: Math.round(lp.rotY * 100) / 100,
    anim: lp.anim || 'idle',
    emoteAt: Number(lp.emoteAt || 0),
    chat: lp.chat || '',
    chatAt: Number(lp.chatAt || 0),
    lastSeen: serverTimestamp()
  };
  if (lp.emote) payload.emote = lp.emote;
  if (lp.holdingWith) payload.holdingWith = String(lp.holdingWith).slice(0, 28);
  return payload;
}

function getEffectiveHostMeta() {
  if (
    activeRoomHost &&
    (activeRoomHost.hostId === activePlayerId || AppState.remotePlayers[activeRoomHost.hostId])
  ) {
    return activeRoomHost;
  }
  return {
    hostId: activePlayerId,
    hostName: AppState.profile.name || 'Farmer',
    hostColor: AppState.profile.color || '#3b82f6',
    hostHat: AppState.profile.hat || 'straw'
  };
}

async function syncOpenRoomRecord() {
  if (!dbInstance || !activeFarmCode || !activePlayerId || !AppState.connected) return;
  const remoteCount = Object.keys(AppState.remotePlayers).length;
  const playerCount = Math.max(1, Math.min(2, 1 + remoteCount));
  const host = getEffectiveHostMeta();
  const payload = {
    code: activeFarmCode,
    hostId: host.hostId,
    hostName: String(host.hostName || 'Farmer').slice(0, 18),
    hostColor: String(host.hostColor || '#3b82f6').slice(0, 9),
    hostHat: String(host.hostHat || 'straw').slice(0, 16),
    farmName: String(AppState.farm?.meta?.farmName || `Farm ${activeFarmCode}`).slice(0, 32),
    level: Math.max(1, Math.min(50, Number(AppState.farm?.meta?.level) || 1)),
    playerCount,
    status: playerCount >= 2 ? 'playing' : 'waiting',
    updatedAt: serverTimestamp()
  };
  try {
    await set(ref(dbInstance, openRoomPath(activeFarmCode)), payload);
  } catch {
    // Best-effort lobby status update
  }
}

function syncOpenRoomOnDisconnect() {
  if (!dbInstance || !activeFarmCode) return;
  const openRef = ref(dbInstance, openRoomPath(activeFarmCode));
  const remoteCount = Object.keys(AppState.remotePlayers).length;
  if (remoteCount === 0) {
    onDisconnect(openRef).remove().catch(() => {});
  } else {
    onDisconnect(openRef).cancel().catch(() => {});
  }
}

function ingestPlayers(playersObj) {
  const now = getServerNow();
  const prevCount = Object.keys(AppState.remotePlayers).length;
  const activeIds = new Set();

  Object.entries(playersObj || {}).forEach(([id, data]) => {
    if (id === AppState.playerId || !data) return;
    if (!isPlayerOnline(data, now, PLAYER_STALE_MS, offsetReady)) return;
    activeIds.add(id);

    const nextLoc = data.location || 'exterior';
    const existing = AppState.remotePlayers[id];
    if (!existing) {
      AppState.remotePlayers[id] = {
        ...data,
        location: nextLoc,
        targetX: data.x || 0,
        targetZ: data.z || 0,
        targetRotY: data.rotY || 0
      };
      emit('remote:joined', { id, player: AppState.remotePlayers[id] });
    } else {
      const appearanceChanged =
        existing.name !== data.name ||
        existing.color !== data.color ||
        existing.hat !== data.hat;
      const locChanged = (existing.location || 'exterior') !== nextLoc;

      existing.name = data.name || existing.name;
      existing.color = data.color || existing.color;
      existing.hat = data.hat || existing.hat;
      existing.location = nextLoc;
      existing.targetX = data.x || 0;
      existing.targetZ = data.z || 0;
      existing.targetRotY = data.rotY || 0;
      if (locChanged) {
        existing.x = data.x || 0;
        existing.z = data.z || 0;
      }
      existing.anim = data.anim || 'idle';
      existing.holdingWith = data.holdingWith || null;
      existing.lastSeen = data.lastSeen;

      if (appearanceChanged) {
        emit('remote:updated', { id, player: existing });
      }
      if (data.emoteAt && data.emoteAt !== existing.emoteAt) {
        existing.emote = data.emote;
        existing.emoteAt = data.emoteAt;
        emit('remote:bubble', { id, text: data.emote });
      }
      if (data.chatAt && data.chatAt !== existing.chatAt) {
        existing.chat = data.chat;
        existing.chatAt = data.chatAt;
        emit('remote:bubble', { id, text: data.chat });
      }
    }
  });

  Object.keys(AppState.remotePlayers).forEach((id) => {
    if (!activeIds.has(id)) {
      delete AppState.remotePlayers[id];
      emit('remote:left', { id });
    }
  });

  const nextCount = Object.keys(AppState.remotePlayers).length;
  if (AppState.connected && nextCount !== prevCount) {
    syncOpenRoomOnDisconnect();
    syncOpenRoomRecord();
  }

  emit('players:changed');
}

export function getServerNow() {
  return Date.now() + serverOffsetMs;
}

export function subscribeOpenRooms(callback) {
  const db = ensureDb();
  let latestRaw = null;

  const pushFiltered = () => {
    const active = filterActiveOpenRooms(latestRaw, getServerNow(), OPEN_ROOM_STALE_MS, offsetReady);
    AppState.openRooms = active;
    if (typeof callback === 'function') callback(active);
  };

  const roomsUnsub = onValue(
    ref(db, 'open_rooms'),
    (snap) => {
      latestRaw = snap.val() || {};
      pushFiltered();
    },
    (err) => {
      console.warn('[firebaseAdapter] subscribeOpenRooms error:', err);
      latestRaw = {};
      pushFiltered();
    }
  );

  const staleSweepTimer = setInterval(pushFiltered, 10000);

  return () => {
    try {
      roomsUnsub();
    } catch {
      // Ignore unsubscribe error
    }
    clearInterval(staleSweepTimer);
  };
}

export async function connect(farmCode, playerId, options = {}) {
  await disconnect();
  const db = ensureDb();
  const now = getServerNow();
  const intent = options?.intent === 'join' ? 'join' : 'create';
  const rootRef = ref(db, farmPath(farmCode));
  const snap = await get(rootRef);

  if (intent === 'join' && (!snap.exists() || !snap.val()?.meta)) {
    throw new Error('ROOM_NOT_FOUND');
  }

  let othersActive = [];
  if (!snap.exists() || !snap.val()?.meta) {
    const fresh = createDefaultFarm(farmCode, now);
    const rtdbPlots = {};
    Object.entries(fresh.plots).forEach(([k, v]) => {
      rtdbPlots[k] = toRtdbPlot(v);
    });
    await set(rootRef, {
      schemaVersion: fresh.schemaVersion,
      meta: fresh.meta,
      seeds: fresh.seeds,
      plots: rtdbPlots,
      house: { tier: 1 }
    });
    AppState.farm = fresh;
  } else {
    const raw = snap.val();
    othersActive = Object.entries(raw.players || {}).filter(([id, p]) => {
      if (id === playerId || !p) return false;
      return isPlayerOnline(p, now, PLAYER_STALE_MS, offsetReady);
    });
    if (othersActive.length >= MAX_ONLINE_PLAYERS) {
      throw new Error('FARM_FULL');
    }
    AppState.farm = normalizeFarm(raw, farmCode);
  }

  activeFarmCode = farmCode;
  activePlayerId = playerId;

  if (intent === 'join') {
    try {
      const openSnap = await get(ref(db, openRoomPath(farmCode)));
      const existingRoom = openSnap.val();
      if (existingRoom && existingRoom.hostId) {
        activeRoomHost = {
          hostId: existingRoom.hostId,
          hostName: existingRoom.hostName || 'Partner',
          hostColor: existingRoom.hostColor || '#3b82f6',
          hostHat: existingRoom.hostHat || 'straw'
        };
      }
    } catch {
      activeRoomHost = null;
    }
  }

  if (!activeRoomHost) {
    activeRoomHost = {
      hostId: playerId,
      hostName: AppState.profile.name || 'Farmer',
      hostColor: AppState.profile.color || '#3b82f6',
      hostHat: AppState.profile.hat || 'straw'
    };
  }
  AppState.isHost = intent === 'create' || othersActive.length === 0;

  const playerRef = ref(db, farmPath(farmCode, `players/${playerId}`));
  const connUnsub = onValue(ref(db, '.info/connected'), (connSnap) => {
    if (connSnap.val() === true && activeFarmCode && activePlayerId) {
      const pRef = ref(db, farmPath(activeFarmCode, `players/${activePlayerId}`));
      onDisconnect(pRef).remove().catch(() => {});
      syncOpenRoomOnDisconnect();
    }
  });

  await set(playerRef, toRtdbPresence(AppState.profile, AppState.localPlayer));

  const metaUnsub = onValue(ref(db, farmPath(farmCode, 'meta')), (s) => {
    const val = s.val();
    if (val) {
      AppState.farm.meta = { ...AppState.farm.meta, ...val };
      const expPlots = createExpansionPlots(AppState.farm.meta.landTier || 0);
      Object.entries(expPlots).forEach(([id, def]) => {
        if (!AppState.farm.plots[id]) AppState.farm.plots[id] = def;
      });
      emit('farm:meta', AppState.farm.meta);
    }
  });

  const plotsUnsub = onValue(ref(db, farmPath(farmCode, 'plots')), (s) => {
    const incoming = s.val() || {};
    const defaults = {
      ...createDefaultPlots(),
      ...createExpansionPlots(AppState.farm.meta.landTier || 0)
    };
    const merged = {};
    Object.keys({ ...defaults, ...incoming }).forEach((id) => {
      const src = incoming[id] || defaults[id];
      merged[id] = {
        state: src.state || 'grass',
        cropId: src.cropId || null,
        plantedAt: Number(src.plantedAt || 0),
        watered: Boolean(src.watered),
        boosted: Boolean(src.boosted)
      };
    });
    AppState.farm.plots = merged;
    emit('farm:plots', AppState.farm.plots);
  });

  const seedsUnsub = onValue(ref(db, farmPath(farmCode, 'seeds')), (s) => {
    const defaults = createDefaultSeeds();
    const incoming = s.val() || {};
    AppState.farm.seeds = { ...defaults, ...incoming };
    emit('farm:seeds', AppState.farm.seeds);
  });

  const barnUnsub = onValue(ref(db, farmPath(farmCode, 'barn')), (s) => {
    AppState.farm.barn = s.val() || {};
    emit('farm:barn', AppState.farm.barn);
  });

  const treesUnsub = onValue(ref(db, farmPath(farmCode, 'trees')), (s) => {
    AppState.farm.trees = s.val() || {};
    emit('farm:trees', AppState.farm.trees);
  });

  const animalsUnsub = onValue(ref(db, farmPath(farmCode, 'animals')), (s) => {
    AppState.farm.animals = s.val() || {};
    emit('farm:animals', AppState.farm.animals);
  });

  const petUnsub = onValue(ref(db, farmPath(farmCode, 'pet')), (s) => {
    AppState.farm.pet = s.val() || null;
    emit('farm:pet', AppState.farm.pet);
  });

  const milestonesUnsub = onValue(ref(db, farmPath(farmCode, 'milestones')), (s) => {
    AppState.farm.milestones = s.val() || {};
    emit('farm:milestones', AppState.farm.milestones);
  });

  const playersUnsub = onValue(ref(db, farmPath(farmCode, 'players')), (s) => {
    ingestPlayers(s.val() || {});
  });

  unsubs = [
    connUnsub,
    metaUnsub,
    plotsUnsub,
    seedsUnsub,
    barnUnsub,
    treesUnsub,
    animalsUnsub,
    petUnsub,
    milestonesUnsub,
    playersUnsub
  ];
  AppState.connected = true;
  await syncOpenRoomRecord();

  // Heartbeat keeps lastSeen and open room status fresh even while standing still
  presenceTimer = setInterval(() => {
    updatePresence(true);
    syncOpenRoomRecord();
  }, PRESENCE_HEARTBEAT_MS);
}

export async function disconnect() {
  if (presenceTimer) {
    clearInterval(presenceTimer);
    presenceTimer = null;
  }
  unsubs.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore cleanup errors
    }
  });
  unsubs = [];

  if (dbInstance && activeFarmCode && activePlayerId) {
    const pRef = ref(dbInstance, farmPath(activeFarmCode, `players/${activePlayerId}`));
    try {
      await remove(pRef);
    } catch {
      // Best-effort cleanup
    }
    if (Object.keys(AppState.remotePlayers).length === 0) {
      try {
        await remove(ref(dbInstance, openRoomPath(activeFarmCode)));
      } catch {
        // Best-effort cleanup
      }
    }
  }
  activeFarmCode = null;
  activePlayerId = null;
  activeRoomHost = null;
  AppState.connected = false;
  AppState.isHost = false;
}

export function updatePresence(force = false) {
  if (!dbInstance || !activeFarmCode || !activePlayerId || !AppState.connected) return;
  const now = Date.now();
  if (!force && now - lastPresenceSentAt < PRESENCE_THROTTLE_MS) return;
  lastPresenceSentAt = now;

  const pRef = ref(dbInstance, farmPath(activeFarmCode, `players/${activePlayerId}`));
  set(pRef, toRtdbPresence(AppState.profile, AppState.localPlayer)).catch(() => {});
}

export async function setPlot(plotId, plotData) {
  if (!dbInstance || !activeFarmCode) return;
  const plotRef = ref(dbInstance, farmPath(activeFarmCode, `plots/${plotId}`));
  await set(plotRef, toRtdbPlot(plotData));
}

export async function setPlotsBatch(plotMap) {
  if (!dbInstance || !activeFarmCode || !plotMap) return;
  const entries = Object.entries(plotMap);
  if (entries.length === 0) return;
  const rtdbPatch = {};
  entries.forEach(([plotId, plotData]) => {
    rtdbPatch[plotId] = toRtdbPlot(plotData);
  });
  await update(ref(dbInstance, farmPath(activeFarmCode, 'plots')), rtdbPatch);
}

export async function setTree(treeId, treeData) {
  if (!dbInstance || !activeFarmCode) return;
  const treeRef = ref(dbInstance, farmPath(activeFarmCode, `trees/${treeId}`));
  await set(treeRef, {
    type: String(treeData.type),
    x: Number(treeData.x || 0),
    z: Number(treeData.z || 0),
    slotIndex: Number(treeData.slotIndex || 0),
    lastHarvestedAt: Number(treeData.lastHarvestedAt || 0)
  });
}

export async function setAnimal(animalId, animalData) {
  if (!dbInstance || !activeFarmCode) return;
  const animalRef = ref(dbInstance, farmPath(activeFarmCode, `animals/${animalId}`));
  await set(animalRef, {
    type: String(animalData.type),
    name: String(animalData.name || animalData.type),
    fedAt: Number(animalData.fedAt || 0),
    readyAt: Number(animalData.readyAt || 0),
    pettedAt: Number(animalData.pettedAt || 0),
    hearts: Number(animalData.hearts || 0)
  });
}

export async function setPet(petData) {
  if (!dbInstance || !activeFarmCode || !petData) return;
  const petRef = ref(dbInstance, farmPath(activeFarmCode, 'pet'));
  await set(petRef, {
    type: String(petData.type),
    name: String(petData.name || petData.type),
    adoptedAt: Number(petData.adoptedAt || 0),
    pettedAt: Number(petData.pettedAt || 0),
    lastDigAt: Number(petData.lastDigAt || 0),
    hearts: Number(petData.hearts || 0)
  });
}

export async function unlockMilestone(milestoneId, unlockedAt) {
  if (!dbInstance || !activeFarmCode || !milestoneId) return;
  const mRef = ref(dbInstance, farmPath(activeFarmCode, `milestones/${milestoneId}`));
  await set(mRef, Number(unlockedAt) || getServerNow());
}

export async function transactMeta(mutator) {
  if (!dbInstance || !activeFarmCode) return;
  const metaRef = ref(dbInstance, farmPath(activeFarmCode, 'meta'));
  await runTransaction(metaRef, (current) => {
    const base = current ? { ...current } : { ...AppState.farm.meta };
    return mutator(base);
  });
}

export async function transactSeeds(cropId, delta) {
  if (!dbInstance || !activeFarmCode) return;
  const seedRef = ref(dbInstance, farmPath(activeFarmCode, `seeds/${cropId}`));
  await runTransaction(seedRef, (current) => {
    const cur = Math.max(0, Number(current) || 0);
    return Math.max(0, cur + delta);
  });
}

export async function transactBarn(mutator) {
  if (!dbInstance || !activeFarmCode) return;
  const barnRef = ref(dbInstance, farmPath(activeFarmCode, 'barn'));
  await runTransaction(barnRef, (current) => {
    const base = current ? { ...current } : {};
    const next = mutator(base);
    if (!next || Object.keys(next).length === 0) return null;
    return next;
  });
}
