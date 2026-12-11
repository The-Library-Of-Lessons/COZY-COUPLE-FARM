import { HATS, OUTFIT_COLORS, RANDOM_CODE_WORDS } from '../config/catalogs.js';
import { STORAGE_KEYS } from '../config/constants.js';
import { isPointWalkable } from '../core/archipelago.js';
import { sanitizeFarmCode, sanitizePlayerName } from '../core/schema.js';
import { AppState, emit, refreshArchipelago, safeStorageGet, safeStorageSet } from '../core/store.js';
import * as storage from '../net/storage.js';
import { SoundFX } from '../systems/audioSystem.js';
import { spawnDemoBot } from '../systems/botSystem.js';
import { enterFullscreen } from '../systems/fullscreenSystem.js';
import { clearAllRemoteAvatars, rebuildLocalAvatar } from '../world/avatarRenderer.js';
import { syncAllPlotMeshes } from '../world/plotRenderer.js';

let openRoomsUnsub = null;
let connecting = false;

function renderColorPicker() {
  const container = document.getElementById('color-picker');
  container.innerHTML = '';
  OUTFIT_COLORS.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.color = c.hex;
    btn.title = c.label;
    const isSelected = AppState.profile.color === c.hex;
    btn.className = `color-swatch w-8 h-8 rounded-full ${c.bgClass} border-2 transition ${
      isSelected ? 'border-amber-950 scale-110' : 'border-white'
    }`;
    btn.addEventListener('click', () => {
      AppState.profile.color = c.hex;
      safeStorageSet(STORAGE_KEYS.color, c.hex);
      renderColorPicker();
    });
    container.appendChild(btn);
  });
}

function renderHatPicker() {
  const container = document.getElementById('hat-picker');
  container.innerHTML = '';
  HATS.filter((hat) => (hat.unlockLevel || 1) <= 1 && !hat.unlockMilestone).forEach((hat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.hat = hat.id;
    const isSelected = AppState.profile.hat === hat.id;
    btn.className = isSelected
      ? 'hat-btn px-2.5 py-1.5 rounded-lg bg-emerald-100 border-2 border-emerald-600 text-xs font-bold min-h-[38px]'
      : 'hat-btn px-2.5 py-1.5 rounded-lg bg-white border-2 border-amber-200 text-xs font-bold min-h-[38px]';
    btn.textContent = hat.label;
    btn.addEventListener('click', () => {
      AppState.profile.hat = hat.id;
      safeStorageSet(STORAGE_KEYS.hat, hat.id);
      renderHatPicker();
    });
    container.appendChild(btn);
  });
}

function setLobbyBusy(isBusy) {
  connecting = isBusy;
  ['create-room-btn', 'join-room-btn', 'play-offline-btn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.disabled = isBusy;
    btn.classList.toggle('opacity-60', isBusy);
  });
}

function updateCodeDetectHint() {
  const hintEl = document.getElementById('code-detect-hint');
  const codeInput = document.getElementById('farm-code-input');
  if (!hintEl || !codeInput) return;

  const code = sanitizeFarmCode(codeInput.value);
  const match = (AppState.openRooms || []).find((r) => r.code === code);
  if (match && match.status === 'waiting') {
    hintEl.className = 'text-[11px] font-bold text-emerald-700 mt-1 min-h-[16px]';
    hintEl.textContent = `🟢 ${match.hostName} is playing in "${match.code}" (1/2) — tap Join!`;
  } else if (match && match.playerCount >= 2) {
    hintEl.className = 'text-[11px] font-bold text-rose-700 mt-1 min-h-[16px]';
    hintEl.textContent = `🔒 "${match.code}" currently has 2/2 players online.`;
  } else {
    hintEl.className = 'text-[11px] font-semibold text-amber-800 mt-1 min-h-[16px]';
    hintEl.textContent = `Ready to create or join "${code}"`;
  }
}

function renderOpenRooms(rooms) {
  const listEl = document.getElementById('open-rooms-list');
  const badgeEl = document.getElementById('open-rooms-badge');
  if (!listEl || !badgeEl) return;

  listEl.innerHTML = '';
  const list = Array.isArray(rooms) ? rooms : [];
  const waitingCount = list.filter((r) => r.status === 'waiting').length;

  if (list.length === 0) {
    badgeEl.textContent = 'Listening...';
    badgeEl.className =
      'px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-[10px] font-bold';
    listEl.innerHTML =
      '<div class="text-[11px] font-semibold text-emerald-900/80 py-1">No active room detected yet — tap Create Room below so your partner sees you!</div>';
    updateCodeDetectHint();
    return;
  }

  badgeEl.textContent = waitingCount > 0 ? `${waitingCount} Waiting!` : `${list.length} Active`;
  badgeEl.className =
    waitingCount > 0
      ? 'px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold animate-pulse'
      : 'px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-bold';

  list.forEach((room) => {
    const row = document.createElement('div');
    row.className =
      'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 shadow-xs';

    const left = document.createElement('div');
    left.className = 'flex items-center gap-2 min-w-0';

    const dot = document.createElement('span');
    dot.className = 'w-3 h-3 rounded-full shrink-0 border border-amber-900/20';
    dot.style.backgroundColor = room.hostColor || '#3b82f6';

    const info = document.createElement('div');
    info.className = 'min-w-0';

    const title = document.createElement('div');
    title.className = 'text-xs font-bold text-amber-950 truncate';
    title.textContent = `${room.hostName} is playing in ${room.code}`;

    const sub = document.createElement('div');
    sub.className = 'text-[10px] font-semibold text-amber-800';
    sub.textContent = `${room.farmName} • Lv ${room.level} • ${room.playerCount}/2`;

    info.append(title, sub);
    left.append(dot, info);
    row.appendChild(left);

    if (room.status === 'waiting' && room.playerCount < 2) {
      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.className =
        'px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 active:scale-95 text-white text-xs font-bold whitespace-nowrap min-h-[36px]';
      joinBtn.textContent = `❤️ Join ${room.code}`;
      joinBtn.addEventListener('click', () => {
        document.getElementById('farm-code-input').value = room.code;
        startGame('online', 'join');
      });
      row.appendChild(joinBtn);
    } else {
      const fullTag = document.createElement('span');
      fullTag.className =
        'px-2.5 py-1 rounded-xl bg-amber-100 text-amber-800 text-[10px] font-bold whitespace-nowrap';
      fullTag.textContent = 'In Progress (2/2)';
      row.appendChild(fullTag);
    }

    listEl.appendChild(row);
  });

  updateCodeDetectHint();
}

function startLobbyRoomSubscription() {
  if (openRoomsUnsub) return;
  openRoomsUnsub = storage.subscribeOpenRooms(renderOpenRooms);
}

function stopLobbyRoomSubscription() {
  if (openRoomsUnsub) {
    openRoomsUnsub();
    openRoomsUnsub = null;
  }
}

function enterWorld() {
  stopLobbyRoomSubscription();
  const arch = refreshArchipelago(AppState.farmCode);
  if (!isPointWalkable(AppState.localPlayer.x, AppState.localPlayer.z, arch)) {
    AppState.localPlayer.x = 0.2;
    AppState.localPlayer.z = 4.2;
  }
  rebuildLocalAvatar();
  syncAllPlotMeshes(storage.getServerNow());
  document.getElementById('lobby-modal').classList.add('hidden');
  document.getElementById('hud-layer').classList.remove('hidden');
  emit('farm:changed');
  emit('players:changed');
}

async function startGame(mode, intent = 'create') {
  if (connecting) return;
  SoundFX.unlock();
  const statusEl = document.getElementById('lobby-status');
  const nameVal = sanitizePlayerName(document.getElementById('player-name-input').value);
  const codeVal = sanitizeFarmCode(document.getElementById('farm-code-input').value);

  document.getElementById('player-name-input').value = nameVal;
  document.getElementById('farm-code-input').value = codeVal;

  AppState.profile.name = nameVal;
  AppState.farmCode = codeVal;
  safeStorageSet(STORAGE_KEYS.name, nameVal);
  safeStorageSet(STORAGE_KEYS.code, codeVal);

  clearAllRemoteAvatars();
  Object.keys(AppState.remotePlayers).forEach((id) => delete AppState.remotePlayers[id]);
  AppState.botEnabled = false;

  if (mode === 'online') {
    setLobbyBusy(true);
    statusEl.className = 'text-center text-xs font-semibold text-emerald-800 mt-1 min-h-[16px]';
    statusEl.textContent =
      intent === 'create'
        ? `Creating Room "${codeVal}"...`
        : `Joining Room "${codeVal}"...`;
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('CONNECT_TIMEOUT')), 12000)
      );
      await Promise.race([
        storage.connectFarm('online', codeVal, AppState.playerId, { intent }),
        timeoutPromise
      ]);
      statusEl.textContent = '';
      enterWorld();
      emit(
        'ui:toast',
        intent === 'create'
          ? `🏡 Room "${codeVal}" is live! Your partner will see it & can tap Join.`
          : `❤️ Joined Farm "${codeVal}"!`
      );
    } catch (err) {
      statusEl.className = 'text-center text-xs font-semibold text-rose-700 mt-1 min-h-[16px]';
      if (err && err.message === 'ROOM_NOT_FOUND') {
        statusEl.textContent = `No room found for code "${codeVal}" yet. Tap "🏡 Create Room" first!`;
      } else if (err && err.message === 'FARM_FULL') {
        statusEl.textContent = `Farm "${codeVal}" already has 2 players online! Try another code.`;
      } else if (err && err.message === 'CONNECT_TIMEOUT') {
        statusEl.textContent = 'Connection timed out. Check your internet or tap 🧸 Demo Mode!';
      } else {
        console.warn('[lobby] Online connection failed:', err);
        const detail = err?.code || err?.message || 'network error';
        statusEl.textContent = `Could not connect online (${detail}). Try again or use 🧸 Demo Mode.`;
      }
    } finally {
      setLobbyBusy(false);
    }
  } else {
    setLobbyBusy(true);
    statusEl.className = 'text-center text-xs font-semibold text-emerald-800 mt-1 min-h-[16px]';
    statusEl.textContent = 'Starting Solo / Demo Mode...';
    try {
      await storage.connectFarm('offline', codeVal, AppState.playerId);
      spawnDemoBot();
      statusEl.textContent = '';
      enterWorld();
      emit('ui:toast', '🧸 Demo Mode active with Partner Bot!');
    } catch (err) {
      console.warn('[lobby] Demo mode failed:', err);
      statusEl.className = 'text-center text-xs font-semibold text-rose-700 mt-1 min-h-[16px]';
      statusEl.textContent = `Could not start Demo Mode (${err?.message || 'error'}).`;
    } finally {
      setLobbyBusy(false);
    }
  }
}

export function initLobbyUi() {
  renderColorPicker();
  renderHatPicker();

  const savedName = safeStorageGet(STORAGE_KEYS.name);
  if (savedName) document.getElementById('player-name-input').value = savedName;

  const urlParams = new URLSearchParams(window.location.search || '');
  const urlFarm = urlParams.get('farm');
  const savedCode = safeStorageGet(STORAGE_KEYS.code);
  if (urlFarm) {
    document.getElementById('farm-code-input').value = sanitizeFarmCode(urlFarm);
  } else if (savedCode) {
    document.getElementById('farm-code-input').value = savedCode;
  }

  document.getElementById('farm-code-input').addEventListener('input', updateCodeDetectHint);

  document.getElementById('random-code-btn').addEventListener('click', () => {
    const word = RANDOM_CODE_WORDS[Math.floor(Math.random() * RANDOM_CODE_WORDS.length)];
    const pick = word + Math.floor(10 + Math.random() * 89);
    document.getElementById('farm-code-input').value = pick;
    updateCodeDetectHint();
  });

  document.getElementById('create-room-btn').addEventListener('click', () => {
    enterFullscreen({ lockLandscape: true });
    startGame('online', 'create');
  });
  document.getElementById('join-room-btn').addEventListener('click', () => {
    enterFullscreen({ lockLandscape: true });
    startGame('online', 'join');
  });
  document.getElementById('play-offline-btn').addEventListener('click', () => {
    enterFullscreen({ lockLandscape: true });
    startGame('offline');
  });

  document.getElementById('open-lobby-btn').addEventListener('click', () => {
    document.getElementById('lobby-modal').classList.remove('hidden');
    startLobbyRoomSubscription();
    updateCodeDetectHint();
  });

  startLobbyRoomSubscription();
  updateCodeDetectHint();
}
