import {
  HOLD_HANDS_BREAK_RADIUS,
  HOLD_HANDS_HEART_COOLDOWN_MS,
  HOLD_HANDS_RADIUS,
  WORLD_BOUNDS
} from '../config/constants.js';
import { findNewlyUnlockedMilestones } from '../core/rules.js';
import { AppState, emit } from '../core/store.js';
import * as storage from '../net/storage.js';
import { showAvatarBubble } from '../world/avatarRenderer.js';
import { spawnParticles } from '../world/sceneManager.js';
import { SoundFX } from './audioSystem.js';

let lastHoldHeartAt = 0;
let lastHoldParticleAt = 0;

export async function checkAndUnlockMilestones(context = {}) {
  const newlyUnlocked = findNewlyUnlockedMilestones(AppState.farm, context);
  if (!newlyUnlocked.length) return;

  const now = storage.getServerNow();
  if (!AppState.farm.milestones) AppState.farm.milestones = {};

  let bonusCoins = 0;
  let bonusHearts = 0;

  for (const m of newlyUnlocked) {
    AppState.farm.milestones[m.id] = now;
    bonusCoins += Number(m.rewardCoins) || 0;
    bonusHearts += Number(m.rewardHearts) || 0;
    await storage.unlockMilestone(m.id, now);

    const rewards = [];
    if (m.rewardCoins > 0) rewards.push(`+${m.rewardCoins} 🪙`);
    if (m.rewardHearts > 0) rewards.push(`+${m.rewardHearts} 💖`);
    if (m.unlockHat) rewards.push('New Wardrobe Hat!');
    const rewardText = rewards.length ? ` (${rewards.join(', ')})` : '';
    emit('ui:toast', `🏆 Milestone: ${m.emoji} ${m.title}${rewardText}`);
  }

  SoundFX.levelUp();

  if (bonusCoins > 0 || bonusHearts > 0) {
    await storage.transactMeta((meta) => ({
      ...meta,
      coins: (Number(meta.coins) || 0) + bonusCoins,
      hearts: (Number(meta.hearts) || 0) + bonusHearts
    }));
  }

  emit('farm:milestones', AppState.farm.milestones);
  emit('farm:changed');
}

export async function hugPartner(partner) {
  const now = storage.getServerNow();
  const lp = AppState.localPlayer;
  SoundFX.love();
  lp.emote = '🤗❤️';
  lp.emoteAt = now;
  lp.anim = 'hug';
  lp.animUntil = Date.now() + 1400;
  showAvatarBubble('local', '🤗❤️');
  spawnParticles(lp.x, lp.z, 0xf43f5e, 12);
  emit('ui:popup', {
    x: lp.x,
    y: 2.1,
    z: lp.z,
    text: '+1 💖',
    color: '#fda4af'
  });
  storage.updatePresence(true);

  await storage.transactMeta((meta) => ({
    ...meta,
    hearts: (Number(meta.hearts) || 0) + 1,
    totalHugs: (Number(meta.totalHugs) || 0) + 1
  }));

  emit('ui:toast', `❤️ Sweet hug with ${partner?.name || 'Partner'}! (+1 Love Heart)`);
  await checkAndUnlockMilestones();
}

export function getNearestHoldPartner() {
  const lp = AppState.localPlayer;
  let nearest = null;
  let bestDist = HOLD_HANDS_RADIUS;

  Object.entries(AppState.remotePlayers).forEach(([id, rp]) => {
    const d = Math.hypot((rp.x || 0) - lp.x, (rp.z || 0) - lp.z);
    if (d <= bestDist) {
      bestDist = d;
      nearest = { id, player: rp, dist: d };
    }
  });
  return nearest;
}

export async function toggleHoldHands() {
  SoundFX.unlock();
  const lp = AppState.localPlayer;

  if (lp.holdingWith) {
    lp.holdingWith = null;
    storage.updatePresence(true);
    emit('ui:toast', '💛 Let go of hands.');
    emit('couple:changed');
    return;
  }

  const target = getNearestHoldPartner();
  if (!target) {
    emit('ui:toast', 'Walk next to your partner to hold hands!');
    return;
  }

  const now = storage.getServerNow();
  lp.holdingWith = target.id;
  lp.emote = '🤝❤️';
  lp.emoteAt = now;
  showAvatarBubble('local', '🤝❤️');
  SoundFX.love();
  spawnParticles(
    (lp.x + (target.player.x || lp.x)) / 2,
    (lp.z + (target.player.z || lp.z)) / 2,
    0xf43f5e,
    12
  );
  storage.updatePresence(true);

  if (Date.now() - lastHoldHeartAt > HOLD_HANDS_HEART_COOLDOWN_MS) {
    lastHoldHeartAt = Date.now();
    await storage.transactMeta((meta) => ({
      ...meta,
      hearts: (Number(meta.hearts) || 0) + 1,
      totalHugs: (Number(meta.totalHugs) || 0) + 1
    }));
    await checkAndUnlockMilestones();
    emit('ui:toast', `🤝 Holding hands with ${target.player.name || 'Partner'}! (+1 💖)`);
  } else {
    emit('ui:toast', `🤝 Holding hands with ${target.player.name || 'Partner'}!`);
  }
  emit('couple:changed');
}

export function triggerEmote(emoteEntry) {
  if (!emoteEntry) return;
  SoundFX.unlock();
  const lp = AppState.localPlayer;
  lp.emote = emoteEntry.emoji;
  lp.emoteAt = storage.getServerNow();

  if (emoteEntry.anim) {
    lp.anim = emoteEntry.anim;
    lp.animUntil = Date.now() + 2600;
  }

  showAvatarBubble('local', emoteEntry.emoji);
  SoundFX.love();
  if (emoteEntry.particleColor) {
    spawnParticles(lp.x, lp.z, emoteEntry.particleColor, 10);
  }
  storage.updatePresence(true);
}

export function updateCoupleInteraction(dt, now, isLocalMoving) {
  const lp = AppState.localPlayer;
  const partnerId = lp.holdingWith;
  if (!partnerId) return;

  const rp = AppState.remotePlayers[partnerId];
  if (!rp) {
    lp.holdingWith = null;
    storage.updatePresence(true);
    emit('couple:changed');
    return;
  }

  const dist = Math.hypot((rp.x || 0) - lp.x, (rp.z || 0) - lp.z);
  if (dist > HOLD_HANDS_BREAK_RADIUS) {
    lp.holdingWith = null;
    storage.updatePresence(true);
    emit('ui:toast', '🤝 Hands parted!');
    emit('couple:changed');
    return;
  }

  if (AppState.botEnabled && partnerId === 'bot_partner') {
    const goalX = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, lp.x - 0.95));
    const goalZ = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, lp.z + 0.1));
    const dx = goalX - rp.x;
    const dz = goalZ - rp.z;
    const botDist = Math.hypot(dx, dz);
    if (botDist > 0.12) {
      rp.targetX = goalX;
      rp.targetZ = goalZ;
      rp.targetRotY = isLocalMoving ? lp.rotY : Math.atan2(dx, dz);
      rp.anim = 'walk';
    } else {
      rp.targetRotY = lp.rotY;
      rp.anim = isLocalMoving ? 'walk' : 'idle';
    }
  } else if (!isLocalMoving && dist > 1.25) {
    const goalX = Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, (rp.x || 0) + 0.9));
    const goalZ = Math.max(WORLD_BOUNDS.minZ, Math.min(WORLD_BOUNDS.maxZ, rp.z || 0));
    const dx = goalX - lp.x;
    const dz = goalZ - lp.z;
    const gDist = Math.hypot(dx, dz);
    if (gDist > 0.08) {
      const spd = Math.min(4.6 * dt, gDist);
      lp.x += (dx / gDist) * spd;
      lp.z += (dz / gDist) * spd;
      lp.rotY = Math.atan2(dx, dz);
      lp.anim = 'walk';
      storage.updatePresence(false);
    }
  }

  if (now - lastHoldParticleAt > 900) {
    lastHoldParticleAt = now;
    spawnParticles((lp.x + (rp.x || lp.x)) / 2, (lp.z + (rp.z || lp.z)) / 2, 0xf43f5e, 2);
  }
}
