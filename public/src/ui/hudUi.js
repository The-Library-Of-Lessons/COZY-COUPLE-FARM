import { ANIMALS, CROPS, EMOTE_WHEEL, FORAGE_ITEMS, PETS, TREES } from '../config/catalogs.js';
import {
  FISHING_UNLOCK_LEVEL,
  PET_COOLDOWN_MS,
  PET_DIG_COOLDOWN_MS,
  QUALITY_ORDER,
  QUALITY_PRESETS,
  STORAGE_KEYS
} from '../config/constants.js';
import { THEME_ORDER, getTheme } from '../config/themes.js';
import {
  canPetAnimal,
  canPetCompanion,
  getAnimalRemainingMs,
  getAnimalState,
  getPetDigRemainingMs,
  getPlotRemainingMs,
  getPlotStage,
  getTreeRemainingMs,
  isPetDigReady,
  isTreeReady,
  xpForLevel
} from '../core/rules.js';
import { AppState, on, safeStorageSet } from '../core/store.js';
import * as storage from '../net/storage.js';
import { SoundFX, isMuted, toggleMute } from '../systems/audioSystem.js';
import { getNearestHoldPartner, toggleHoldHands, triggerEmote } from '../systems/coupleSystem.js';
import { performMainAction } from '../systems/farmingSystem.js';
import { syncAllAnimals } from '../world/animalRenderer.js';
import {
  ensureRemoteAvatar,
  removeRemoteAvatar,
  showAvatarBubble
} from '../world/avatarRenderer.js';
import { syncPetMesh } from '../world/petRenderer.js';
import { syncAllPlotMeshes, syncExpansionPlots } from '../world/plotRenderer.js';
import { applyTheme, projectToScreen, setGraphicsQuality, spawnParticles } from '../world/sceneManager.js';
import { syncAllTrees } from '../world/treeRenderer.js';

export function showToast(msg) {
  const container = document.getElementById('toast-container');
  const div = document.createElement('div');
  div.className =
    'toast-anim glass-pill rounded-full px-3.5 py-1.5 text-xs font-bold text-amber-950 text-center';
  div.textContent = msg;
  container.appendChild(div);
  setTimeout(() => div.remove(), 2500);
}

function renderSeedBar() {
  const bar = document.getElementById('seed-bar');
  bar.innerHTML = '';
  Object.values(CROPS).forEach((crop) => {
    const unlocked = AppState.farm.meta.level >= crop.unlockLevel;
    const qty = AppState.farm.seeds[crop.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `seed-chip px-2 py-1 rounded-xl border-2 text-xs font-bold flex items-center gap-1 min-h-[38px] ${
      AppState.selectedSeed === crop.id ? 'active' : 'border-amber-200 bg-white/90'
    } ${unlocked ? '' : 'opacity-50'}`;
    btn.innerHTML = `<span>${crop.emoji}</span><span class="text-[11px]">${
      unlocked ? qty : `🔒${crop.unlockLevel}`
    }</span>`;
    btn.addEventListener('click', () => {
      if (!unlocked) {
        showToast(`🔒 ${crop.name} unlocks at Level ${crop.unlockLevel}!`);
        return;
      }
      AppState.selectedSeed = crop.id;
      renderSeedBar();
      updateActionButton();
    });
    bar.appendChild(btn);
  });
}

function refreshPartnerStatus() {
  const el = document.getElementById('hud-partner-status');
  const partners = Object.values(AppState.remotePlayers);
  if (partners.length > 0) {
    const names = partners.map((p) => p.name).join(', ');
    el.textContent = AppState.botEnabled ? `${names} (Demo Bot)` : `${names} Online`;
  } else if (AppState.mode === 'online') {
    el.textContent = `Waiting in ${AppState.farmCode} (1/2)`;
  } else {
    el.textContent = `Share code: ${AppState.farmCode}`;
  }
}

export function updateActionButton() {
  const btn = document.getElementById('main-action-btn');
  const icon = document.getElementById('action-icon');
  const label = document.getElementById('action-label');
  const pill = document.getElementById('context-pill');
  const t = AppState.currentTarget;

  btn.className =
    'action-btn w-20 h-20 rounded-full flex flex-col items-center justify-center text-white font-display';

  const holdBtn = document.getElementById('hold-hands-btn');
  if (holdBtn) {
    const isHolding = Boolean(AppState.localPlayer.holdingWith);
    const nearPartner = !isHolding ? getNearestHoldPartner() : null;
    if (isHolding || nearPartner) {
      holdBtn.classList.remove('hidden');
      holdBtn.textContent = isHolding ? '💔 Let Go' : '🤝 Hold Hands';
    } else {
      holdBtn.classList.add('hidden');
    }
  }

  if (!t) {
    icon.textContent = '🐾';
    label.textContent = 'Explore';
    pill.textContent = 'Walk near a plot';
    return;
  }

  if (t.type === 'partner') {
    btn.classList.add('mode-love');
    icon.textContent = '🤗';
    label.textContent = 'Hug';
    pill.textContent = `Hug ${t.name} ❤️`;
    return;
  }

  if (t.type === 'pet') {
    const now = storage.getServerNow();
    const pet = AppState.farm.pet;
    const cfg = pet ? PETS[pet.type] : null;
    if (!pet || !cfg) return;
    if (isPetDigReady(pet, now, PET_DIG_COOLDOWN_MS)) {
      btn.classList.add('mode-harvest');
      icon.textContent = '✨';
      label.textContent = 'Dig!';
      pill.textContent = `${pet.name} found treasure!`;
    } else if (canPetCompanion(pet, now, PET_COOLDOWN_MS)) {
      btn.classList.add('mode-love');
      icon.textContent = '💖';
      label.textContent = 'Pet';
      pill.textContent = `Pet ${pet.name} (+1 ❤️)`;
    } else {
      const remSec = Math.max(1, Math.ceil(getPetDigRemainingMs(pet, now, PET_DIG_COOLDOWN_MS) / 1000));
      icon.textContent = cfg.emoji;
      label.textContent = remSec >= 60 ? `${Math.ceil(remSec / 60)}m` : `${remSec}s`;
      pill.textContent = `${pet.name} (Dig soon)`;
    }
    return;
  }

  if (t.type === 'sell') {
    btn.classList.add('mode-harvest');
    icon.textContent = '🧺';
    label.textContent = 'Sell';
    pill.textContent = 'Open Sell Bin';
    return;
  }

  if (t.type === 'forage') {
    const item = FORAGE_ITEMS[t.itemId] || FORAGE_ITEMS.mushroom;
    btn.classList.add('mode-harvest');
    icon.textContent = item.emoji;
    label.textContent = 'Pick';
    pill.textContent = `Pick ${item.name}`;
    return;
  }

  if (t.type === 'dock') {
    const unlocked = (AppState.farm.meta?.level || 1) >= FISHING_UNLOCK_LEVEL;
    if (unlocked) {
      btn.classList.add('mode-water');
      icon.textContent = '🎣';
      label.textContent = 'Fish';
      pill.textContent = 'Cast rod at pond';
    } else {
      icon.textContent = '🔒';
      label.textContent = `Lv ${FISHING_UNLOCK_LEVEL}`;
      pill.textContent = `Fishing unlocks Lv ${FISHING_UNLOCK_LEVEL}`;
    }
    return;
  }

  if (t.type === 'animal') {
    const now = storage.getServerNow();
    const animal = AppState.farm.animals && AppState.farm.animals[t.id];
    const cfg = animal ? ANIMALS[animal.type] : null;
    if (!animal || !cfg) return;
    const state = getAnimalState(animal, now);
    if (state === 'hungry') {
      btn.classList.add('mode-till');
      icon.textContent = '🌾';
      label.textContent = 'Feed';
      pill.textContent = `Feed ${animal.name}`;
    } else if (state === 'ready') {
      btn.classList.add('mode-harvest');
      icon.textContent = cfg.produceEmoji;
      label.textContent = 'Collect';
      pill.textContent = `Collect ${cfg.produceName}!`;
    } else if (canPetAnimal(animal, now)) {
      btn.classList.add('mode-love');
      icon.textContent = '💖';
      label.textContent = 'Pet';
      pill.textContent = `Pet ${animal.name} (+1 ❤️)`;
    } else {
      const remSec = Math.max(1, Math.ceil(getAnimalRemainingMs(animal, now) / 1000));
      icon.textContent = '⏳';
      label.textContent = remSec >= 60 ? `${Math.ceil(remSec / 60)}m` : `${remSec}s`;
      pill.textContent = `${animal.name} (${cfg.produceName})`;
    }
    return;
  }

  if (t.type === 'tree') {
    const now = storage.getServerNow();
    const tree = AppState.farm.trees && AppState.farm.trees[t.id];
    const cfg = tree ? TREES[tree.type] : null;
    if (tree && cfg && isTreeReady(tree, now)) {
      btn.classList.add('mode-harvest');
      icon.textContent = cfg.fruitEmoji;
      label.textContent = 'Shake';
      pill.textContent = `Shake ${cfg.name}!`;
    } else if (tree && cfg) {
      const remSec = Math.max(1, Math.ceil(getTreeRemainingMs(tree, now) / 1000));
      icon.textContent = '⏳';
      label.textContent = remSec >= 60 ? `${Math.ceil(remSec / 60)}m` : `${remSec}s`;
      pill.textContent = `${cfg.name} regrowing...`;
    }
    return;
  }

  if (t.type === 'plot') {
    const now = storage.getServerNow();
    const plot = AppState.farm.plots[t.id];
    const stage = getPlotStage(plot, now);
    if (stage === 'grass') {
      btn.classList.add('mode-till');
      icon.textContent = '⛏️';
      label.textContent = 'Till';
      pill.textContent = 'Till fresh soil';
    } else if (stage === 'tilled') {
      const crop = CROPS[AppState.selectedSeed] || CROPS.radish;
      icon.textContent = crop.emoji;
      label.textContent = 'Plant';
      pill.textContent = `Plant ${crop.name} (${AppState.farm.seeds[crop.id] || 0})`;
    } else if (stage === 'planted_dry') {
      btn.classList.add('mode-water');
      icon.textContent = '💧';
      label.textContent = 'Water';
      pill.textContent = `Water ${CROPS[plot.cropId].name}`;
    } else if (stage === 'ready') {
      btn.classList.add('mode-harvest');
      icon.textContent = '✨';
      label.textContent = 'Harvest';
      pill.textContent = `${CROPS[plot.cropId].name} is Ready!`;
    } else {
      const crop = CROPS[plot.cropId];
      const rem = Math.max(1, Math.ceil(getPlotRemainingMs(plot, now) / 1000));
      icon.textContent = '⏳';
      label.textContent = `${rem}s`;
      pill.textContent = `${crop.name} growing...`;
    }
  }
}

export function refreshAllHud() {
  const m = AppState.farm.meta;
  document.getElementById('hud-farm-code').textContent = AppState.farmCode;
  document.getElementById('hud-net-dot').className =
    AppState.mode === 'online'
      ? 'w-2 h-2 rounded-full bg-emerald-500'
      : 'w-2 h-2 rounded-full bg-amber-400';
  document.getElementById('hud-coins').textContent = m.coins;
  document.getElementById('hud-hearts').textContent = m.hearts || 0;
  document.getElementById('hud-level-badge').textContent = `Lv ${m.level}`;

  const need = xpForLevel(m.level);
  const pct = Math.min(100, Math.round((m.xp / need) * 100));
  document.getElementById('hud-xp-bar').style.width = `${pct}%`;
  document.getElementById('hud-xp-text').textContent = `${m.xp}/${need}`;

  const barnCount = Object.values(AppState.farm.barn || {}).reduce((a, b) => a + b, 0);
  document.getElementById('hud-barn-count').textContent = barnCount;

  renderSeedBar();
  refreshPartnerStatus();
  updateActionButton();
}

function renderEmoteStrip() {
  const strip = document.getElementById('emote-strip');
  const wheel = document.getElementById('emote-wheel');
  const chatBtn = document.getElementById('quick-chat-btn');
  strip.innerHTML = '';

  const quickFavs = ['❤️', '👋', '🤗'];
  quickFavs.forEach((em) => {
    const entry = EMOTE_WHEEL.find((x) => x.emoji === em) || { emoji: em, anim: null, particleColor: 0xf43f5e };
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.emote = em;
    btn.className =
      'emote-btn glass-pill w-9 h-9 rounded-full text-base flex items-center justify-center active:scale-90';
    btn.textContent = em;
    btn.addEventListener('click', () => triggerEmote(entry));
    strip.appendChild(btn);
  });

  if (wheel) {
    wheel.innerHTML = '';
    EMOTE_WHEEL.forEach((entry) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = entry.label;
      btn.className =
        'w-10 h-10 rounded-xl bg-white/90 hover:bg-rose-50 border border-amber-200 flex flex-col items-center justify-center active:scale-90';
      btn.innerHTML = `<span class="text-base leading-none">${entry.emoji}</span><span class="text-[8px] font-bold text-amber-900 leading-tight mt-0.5">${entry.label}</span>`;
      btn.addEventListener('click', () => {
        triggerEmote(entry);
        wheel.classList.add('hidden');
      });
      wheel.appendChild(btn);
    });

    const wheelBtn = document.createElement('button');
    wheelBtn.id = 'toggle-emote-wheel-btn';
    wheelBtn.type = 'button';
    wheelBtn.title = 'Emote Wheel';
    wheelBtn.className =
      'glass-pill w-9 h-9 rounded-full text-sm flex items-center justify-center active:scale-90';
    wheelBtn.textContent = '😊';
    wheelBtn.addEventListener('click', () => {
      wheel.classList.toggle('hidden');
    });
    strip.appendChild(wheelBtn);
  }

  strip.appendChild(chatBtn);
}

function updateAtmospherePill(atm = AppState.atmosphere) {
  if (!atm) return;
  const ti = document.getElementById('hud-time-icon');
  const tl = document.getElementById('hud-time-label');
  const wi = document.getElementById('hud-weather-icon');
  const wl = document.getElementById('hud-weather-label');
  if (ti) ti.textContent = atm.icon || '☀️';
  if (tl) tl.textContent = atm.label || 'Day';
  if (wi) wi.textContent = atm.weatherIcon || '☀️';
  if (wl) wl.textContent = atm.weatherLabel || 'Clear';
}

function spawnFloatingPopup(x, y, z, text, color = '#fef08a') {
  const container = document.getElementById('floating-popups');
  if (!container) return;
  const proj = projectToScreen(x, y, z);
  if (!proj.inFront) return;

  const el = document.createElement('div');
  el.className = 'floating-popup';
  el.style.left = `${Math.round(proj.x)}px`;
  el.style.top = `${Math.round(proj.y)}px`;
  el.style.color = color;
  el.textContent = text;
  container.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function updateQualityButton() {
  const q = QUALITY_PRESETS[AppState.qualityId] || QUALITY_PRESETS.cozy;
  const iconEl = document.getElementById('quality-icon');
  const nameEl = document.getElementById('quality-name');
  const btnEl = document.getElementById('cycle-quality-btn');
  if (iconEl) iconEl.textContent = q.icon;
  if (nameEl) nameEl.textContent = q.label;
  if (btnEl) btnEl.title = `Graphics Quality: ${q.label}`;
}

function updateThemeButton() {
  const theme = getTheme(AppState.themeId);
  document.getElementById('theme-icon').textContent = theme.icon;
  document.getElementById('theme-name').textContent = theme.name;
}

export function updatePartnerPointer() {
  const ptr = document.getElementById('partner-pointer');
  const partners = Object.values(AppState.remotePlayers);
  if (!partners.length || !document.getElementById('lobby-modal').classList.contains('hidden')) {
    ptr.classList.add('hidden');
    return;
  }

  const partner = partners[0];
  const proj = projectToScreen(partner.x || 0, 1.4, partner.z || 0);
  if (proj.onScreen) {
    ptr.classList.add('hidden');
    return;
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  const cx = w / 2;
  const cy = h / 2;
  let dx = proj.x - cx;
  let dy = proj.y - cy;
  if (!proj.inFront) {
    dx = -dx;
    dy = -dy;
  }

  const padX = 68;
  const padY = 58;
  const halfW = Math.max(40, cx - padX);
  const halfH = Math.max(40, cy - padY);
  const scale = Math.min(
    halfW / Math.max(1, Math.abs(dx)),
    halfH / Math.max(1, Math.abs(dy))
  );

  const clampedX = cx + dx * scale;
  const clampedY = cy + dy * scale;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  ptr.style.left = `${Math.round(clampedX)}px`;
  ptr.style.top = `${Math.round(clampedY)}px`;
  document.getElementById('partner-pointer-arrow').style.transform = `rotate(${Math.round(angleDeg)}deg)`;
  document.getElementById('partner-pointer-name').textContent = partner.name || 'Partner';
  ptr.classList.remove('hidden');
}

export function initHudUi() {
  renderEmoteStrip();
  updateThemeButton();
  updateQualityButton();
  updateAtmospherePill();
  document.getElementById('toggle-audio-btn').textContent = isMuted() ? '🔇' : '🔊';

  document.getElementById('main-action-btn').addEventListener('click', () => performMainAction());
  const holdBtn = document.getElementById('hold-hands-btn');
  if (holdBtn) holdBtn.addEventListener('click', () => toggleHoldHands());

  document.getElementById('toggle-audio-btn').addEventListener('click', (e) => {
    const nowMuted = toggleMute();
    e.currentTarget.textContent = nowMuted ? '🔇' : '🔊';
  });

  document.getElementById('cycle-theme-btn').addEventListener('click', () => {
    const idx = THEME_ORDER.indexOf(AppState.themeId);
    const nextId = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    AppState.themeId = nextId;
    safeStorageSet(STORAGE_KEYS.theme, nextId);
    applyTheme(nextId);
    updateThemeButton();
    const t = getTheme(nextId);
    showToast(`${t.icon} Theme switched to ${t.name}`);
  });

  document.getElementById('copy-code-btn').addEventListener('click', () => {
    const code = AppState.farmCode;
    const hasHttpOrigin =
      window.location &&
      window.location.origin &&
      window.location.origin !== 'null' &&
      window.location.protocol.startsWith('http');
    const inviteText = hasHttpOrigin
      ? `${window.location.origin}${window.location.pathname}?farm=${code}`
      : code;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(inviteText).catch(() => {});
    }
    showToast(
      hasHttpOrigin
        ? `📋 Invite link & code "${code}" copied! Send to your partner.`
        : `📋 Farm Code "${code}" copied! Share with your partner.`
    );
  });

  const qBtn = document.getElementById('cycle-quality-btn');
  if (qBtn) {
    qBtn.addEventListener('click', () => {
      const idx = QUALITY_ORDER.indexOf(AppState.qualityId);
      const nextId = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
      safeStorageSet(STORAGE_KEYS.quality, nextId);
      setGraphicsQuality(nextId);
      updateQualityButton();
      const q = QUALITY_PRESETS[nextId];
      showToast(`${q.icon} Graphics Quality: ${q.label}`);
    });
  }

  on('ui:toast', showToast);
  on('ui:popup', (payload) => {
    if (payload) spawnFloatingPopup(payload.x || 0, payload.y || 1.2, payload.z || 0, payload.text, payload.color);
  });
  on('target:changed', updateActionButton);
  on('farm:changed', () => {
    syncExpansionPlots();
    syncAllPlotMeshes(storage.getServerNow());
    syncAllTrees(storage.getServerNow());
    syncAllAnimals(storage.getServerNow());
    refreshAllHud();
  });
  on('farm:meta', () => {
    syncExpansionPlots();
    syncAllPlotMeshes(storage.getServerNow());
    refreshAllHud();
  });
  on('farm:seeds', refreshAllHud);
  on('farm:barn', refreshAllHud);
  on('farm:trees', () => {
    syncAllTrees(storage.getServerNow());
    refreshAllHud();
  });
  on('farm:animals', () => {
    syncAllAnimals(storage.getServerNow());
    refreshAllHud();
  });
  on('farm:pet', () => {
    syncPetMesh(storage.getServerNow());
    refreshAllHud();
  });
  on('farm:milestones', refreshAllHud);
  on('couple:changed', updateActionButton);
  on('atmosphere:changed', updateAtmospherePill);
  on('farm:plots', () => {
    syncExpansionPlots();
    syncAllPlotMeshes(storage.getServerNow());
    refreshAllHud();
  });
  on('players:changed', refreshPartnerStatus);

  on('remote:joined', ({ id, player }) => {
    ensureRemoteAvatar(id, player);
    showToast(`❤️ ${player.name || 'Partner'} joined the farm!`);
    SoundFX.love();
  });
  on('remote:updated', ({ id, player }) => {
    ensureRemoteAvatar(id, player);
  });
  on('remote:left', ({ id }) => {
    removeRemoteAvatar(id);
  });
  on('remote:bubble', ({ id, text }) => {
    showAvatarBubble(id, text);
  });
}
