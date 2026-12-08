import { FISHING_UNLOCK_LEVEL, POND_POS } from '../config/constants.js';
import { computeHarvestXp, getFishingZoneWidth, pickRandomFish } from '../core/rules.js';
import { AppState, emit } from '../core/store.js';
import * as storage from '../net/storage.js';
import { spawnParticles } from '../world/sceneManager.js';
import { setFishingBobber } from '../world/structures.js';
import { SoundFX } from './audioSystem.js';
import { checkAndUnlockMilestones } from './coupleSystem.js';
import { awardXp, isPartnerNearby } from './farmingSystem.js';

let phase = 'idle'; // 'idle' | 'waiting' | 'reeling'
let biteAt = 0;
let holdingReel = false;
let zoneCenter = 0.25;
let fishPos = 0.5;
let fishDir = 1;
let progress = 0.28;
let targetFish = null;

export function isFishingActive() {
  return phase !== 'idle';
}

function updateDom() {
  const overlay = document.getElementById('fishing-overlay');
  if (!overlay) return;

  if (phase === 'idle') {
    overlay.classList.add('hidden');
    return;
  }

  overlay.classList.remove('hidden');
  const statusEl = document.getElementById('fishing-status');
  const trackEl = document.getElementById('fishing-track');
  const zoneEl = document.getElementById('fishing-zone');
  const fishEl = document.getElementById('fishing-fish');
  const progEl = document.getElementById('fishing-progress');
  const reelBtn = document.getElementById('reel-btn');

  if (phase === 'waiting') {
    statusEl.textContent = '🌊 Casting line... wait for a splash!';
    trackEl.classList.add('opacity-40');
    reelBtn.disabled = true;
    reelBtn.classList.add('opacity-50');
    progEl.style.width = '0%';
  } else {
    statusEl.textContent = '🐟 Bite! Hold REEL to keep the fish inside the green bar!';
    trackEl.classList.remove('opacity-40');
    reelBtn.disabled = false;
    reelBtn.classList.remove('opacity-50');

    const zoneWidth = getFishingZoneWidth(AppState.farm.meta?.rodLevel || 1);
    const leftPct = Math.max(0, Math.min(100 - zoneWidth * 100, (zoneCenter - zoneWidth / 2) * 100));
    zoneEl.style.left = `${leftPct.toFixed(1)}%`;
    zoneEl.style.width = `${(zoneWidth * 100).toFixed(1)}%`;
    fishEl.style.left = `${(fishPos * 100).toFixed(1)}%`;
    progEl.style.width = `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%`;
  }
}

export function initFishingUi() {
  const reelBtn = document.getElementById('reel-btn');
  const cancelBtn = document.getElementById('cancel-fishing-btn');
  if (!reelBtn || !cancelBtn) return;

  const startHold = (e) => {
    if (e && e.cancelable) e.preventDefault();
    holdingReel = true;
  };
  const endHold = () => {
    holdingReel = false;
  };

  reelBtn.addEventListener('pointerdown', startHold);
  reelBtn.addEventListener('pointerup', endHold);
  reelBtn.addEventListener('pointerleave', endHold);
  reelBtn.addEventListener('pointercancel', endHold);
  cancelBtn.addEventListener('click', () => cancelFishing());

  window.addEventListener('keydown', (e) => {
    if (phase === 'reeling' && e.code === 'Space') {
      e.preventDefault();
      holdingReel = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      holdingReel = false;
    }
  });
}

export function startFishing() {
  const level = Number(AppState.farm.meta?.level) || 1;
  if (level < FISHING_UNLOCK_LEVEL) {
    emit('ui:toast', `🎣 Pond Fishing unlocks at Level ${FISHING_UNLOCK_LEVEL}!`);
    return;
  }
  if (phase !== 'idle') return;

  phase = 'waiting';
  holdingReel = false;
  biteAt = Date.now() + 1200 + Math.random() * 1100;
  setFishingBobber(true, false);
  SoundFX.splash();
  spawnParticles(POND_POS.x - 0.6, POND_POS.z, 0x38bdf8, 8);
  updateDom();
}

export function cancelFishing(silent = false) {
  if (phase === 'idle') return;
  phase = 'idle';
  holdingReel = false;
  targetFish = null;
  setFishingBobber(false, false);
  updateDom();
  if (!silent) emit('ui:toast', '🎣 Reeled in your fishing line.');
}

async function completeCatch(caught) {
  phase = 'idle';
  holdingReel = false;
  targetFish = null;
  setFishingBobber(false, false);
  updateDom();

  const nearbyCouple = isPartnerNearby();
  const xpGain = computeHarvestXp(caught, nearbyCouple);
  const bonusHearts = Number(caught.bonusHearts) || 0;

  AppState.farm.barn[caught.id] = (AppState.farm.barn[caught.id] || 0) + 1;
  SoundFX.harvest();
  spawnParticles(POND_POS.x - 0.6, POND_POS.z, 0xfacc15, 14);
  if (bonusHearts > 0) spawnParticles(POND_POS.x - 0.6, POND_POS.z, 0xf43f5e, 12);

  const heartMsg = bonusHearts > 0 ? ` +${bonusHearts} 💖` : '';
  emit(
    'ui:toast',
    `${caught.emoji} Caught ${caught.name} (${caught.rarity})! +${xpGain} XP${heartMsg}`
  );

  const ops = [
    storage.transactBarn((barn) => ({
      ...barn,
      [caught.id]: (Number(barn[caught.id]) || 0) + 1
    })),
    awardXp(xpGain, { totalFish: 1 })
  ];
  if (bonusHearts > 0) {
    ops.push(
      storage.transactMeta((meta) => ({
        ...meta,
        hearts: (Number(meta.hearts) || 0) + bonusHearts
      }))
    );
  }
  await Promise.all(ops);
  await checkAndUnlockMilestones({ caughtFishId: caught.id });
  emit('farm:changed');
}

export function updateFishing(dt, nowMs) {
  if (phase === 'idle') return;

  if (phase === 'waiting') {
    if (Date.now() >= biteAt) {
      const rodLevel = Number(AppState.farm.meta?.rodLevel) || 1;
      targetFish = pickRandomFish(
        rodLevel,
        AppState.themeId,
        Math.random,
        AppState.atmosphere?.phase || 'day'
      );
      phase = 'reeling';
      zoneCenter = 0.25;
      fishPos = 0.5;
      fishDir = Math.random() > 0.5 ? 1 : -1;
      progress = 0.28;
      setFishingBobber(true, true);
      SoundFX.bite();
      spawnParticles(POND_POS.x - 0.6, POND_POS.z, 0xbae6fd, 8);
      updateDom();
    }
    return;
  }

  if (phase === 'reeling' && targetFish) {
    const rodLevel = Number(AppState.farm.meta?.rodLevel) || 1;
    const halfZone = getFishingZoneWidth(rodLevel) / 2;

    if (holdingReel) {
      zoneCenter += 0.88 * dt;
    } else {
      zoneCenter -= 0.62 * dt;
    }
    zoneCenter = Math.max(halfZone, Math.min(1 - halfZone, zoneCenter));

    const jitter = Math.sin(nowMs * 0.006) * 0.22;
    fishPos += (fishDir * 0.44 * targetFish.speed + jitter) * dt;
    if (fishPos <= 0.07) {
      fishPos = 0.07;
      fishDir = 1;
    } else if (fishPos >= 0.93) {
      fishPos = 0.93;
      fishDir = -1;
    }

    const inside = Math.abs(fishPos - zoneCenter) <= halfZone;
    progress += (inside ? 0.34 : -0.14) * dt;

    if (progress <= 0) {
      cancelFishing(true);
      emit('ui:toast', '🌊 The fish slipped away! Cast again.');
      return;
    }

    if (progress >= 1) {
      const caught = targetFish;
      completeCatch(caught);
      return;
    }

    updateDom();
  }
}
