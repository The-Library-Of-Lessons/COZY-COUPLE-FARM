import { TREES } from '../config/catalogs.js';
import { ORCHARD_SLOTS } from '../config/constants.js';
import { canBuyTree, computeHarvestXp, getTreeRemainingMs, isTreeReady } from '../core/rules.js';
import { AppState, emit } from '../core/store.js';
import * as storage from '../net/storage.js';
import { spawnParticles } from '../world/sceneManager.js';
import { syncAllTrees, triggerTreeShake } from '../world/treeRenderer.js';
import { SoundFX } from './audioSystem.js';
import { awardXp, isPartnerNearby } from './farmingSystem.js';

export async function buyTree(treeType) {
  const cfg = TREES[treeType];
  const trees = AppState.farm.trees || {};
  const existingCount = Object.keys(trees).length;
  const check = canBuyTree(AppState.farm.meta, cfg, existingCount, ORCHARD_SLOTS.length);

  if (!check.ok) {
    if (check.reason === 'full') {
      emit('ui:toast', `🌳 Orchard is full (${ORCHARD_SLOTS.length}/${ORCHARD_SLOTS.length} trees)!`);
    } else if (check.reason === 'locked') {
      emit('ui:toast', `🔒 ${cfg.name} unlocks at Level ${cfg.unlockLevel}!`);
    } else if (check.reason === 'insufficient_coins') {
      emit('ui:toast', 'Not enough coins! Harvest & sell crops in the Barn.');
    }
    return;
  }

  const usedSlots = new Set(
    Object.entries(trees).map(([id, t]) => {
      if (t && t.slotIndex !== undefined) return Number(t.slotIndex);
      const m = /^tree_([0-9]+)$/.exec(id);
      return m ? Number(m[1]) : -1;
    })
  );

  let slotIndex = -1;
  for (let i = 0; i < ORCHARD_SLOTS.length; i++) {
    if (!usedSlots.has(i)) {
      slotIndex = i;
      break;
    }
  }
  if (slotIndex === -1) {
    emit('ui:toast', '🌳 Orchard is full!');
    return;
  }

  let purchased = false;
  await storage.transactMeta((meta) => {
    if ((Number(meta.coins) || 0) < cfg.treeCost) return meta;
    purchased = true;
    return { ...meta, coins: meta.coins - cfg.treeCost };
  });

  if (!purchased) {
    emit('ui:toast', 'Not enough coins!');
    return;
  }

  const slot = ORCHARD_SLOTS[slotIndex];
  const treeId = `tree_${slotIndex}`;
  const treeData = {
    type: treeType,
    x: slot.x,
    z: slot.z,
    slotIndex,
    lastHarvestedAt: 0 // Fruit is ripe immediately on first purchase!
  };

  if (!AppState.farm.trees) AppState.farm.trees = {};
  AppState.farm.trees[treeId] = treeData;

  SoundFX.coin();
  spawnParticles(slot.x, slot.z, cfg.fruitColor, 12);
  await storage.setTree(treeId, treeData);
  syncAllTrees(storage.getServerNow());
  emit('farm:changed');
  emit('ui:toast', `${cfg.emoji} Planted ${cfg.name} in the orchard! Walk over to shake it.`);
}

export async function shakeTree(treeId) {
  const tree = AppState.farm.trees && AppState.farm.trees[treeId];
  if (!tree) return;
  const cfg = TREES[tree.type];
  if (!cfg) return;

  const now = storage.getServerNow();
  if (!isTreeReady(tree, now)) {
    const remSec = Math.max(1, Math.ceil(getTreeRemainingMs(tree, now) / 1000));
    emit('ui:toast', `${cfg.fruitEmoji} ${cfg.name} regrowing (${remSec}s left)...`);
    return;
  }

  const nearbyCouple = isPartnerNearby();
  const xpGain = computeHarvestXp(cfg, nearbyCouple);
  const updatedTree = { ...tree, lastHarvestedAt: now };
  AppState.farm.trees[treeId] = updatedTree;
  AppState.farm.barn[cfg.fruitId] = (AppState.farm.barn[cfg.fruitId] || 0) + cfg.drops;

  triggerTreeShake(treeId);
  SoundFX.harvest();
  spawnParticles(tree.x, tree.z, cfg.fruitColor, 12);
  spawnParticles(tree.x, tree.z, cfg.canopyColor, 6);
  if (nearbyCouple) spawnParticles(tree.x, tree.z, 0xf43f5e, 6);
  emit('ui:popup', {
    x: tree.x,
    y: 2.0,
    z: tree.z,
    text: `${cfg.fruitEmoji}×${cfg.drops} +${xpGain} XP`,
    color: '#fef08a'
  });
  syncAllTrees(now);

  emit(
    'ui:toast',
    nearbyCouple
      ? `${cfg.fruitEmoji} Collected ${cfg.drops}× ${cfg.fruitName}! ❤️ Couple Boost +${xpGain} XP`
      : `${cfg.fruitEmoji} Collected ${cfg.drops}× ${cfg.fruitName}! (+${xpGain} XP)`
  );

  await Promise.all([
    storage.setTree(treeId, updatedTree),
    storage.transactBarn((barn) => ({
      ...barn,
      [cfg.fruitId]: (Number(barn[cfg.fruitId]) || 0) + cfg.drops
    })),
    awardXp(xpGain)
  ]);
  emit('farm:changed');
}
