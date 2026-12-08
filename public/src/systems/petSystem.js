import { CROPS, PETS } from '../config/catalogs.js';
import { PET_COOLDOWN_MS, PET_DIG_COOLDOWN_MS, PET_HOME_POS } from '../config/constants.js';
import {
  canAdoptPet,
  canPetCompanion,
  computeHarvestXp,
  getPetDigRemainingMs,
  isPetDigReady,
  pickPetDigReward
} from '../core/rules.js';
import { sanitizePlayerName } from '../core/schema.js';
import { AppState, emit } from '../core/store.js';
import * as storage from '../net/storage.js';
import {
  getPetObject,
  setPetFollowTarget,
  syncPetMesh,
  triggerPetExcited
} from '../world/petRenderer.js';
import { spawnParticles } from '../world/sceneManager.js';
import { SoundFX } from './audioSystem.js';
import { checkAndUnlockMilestones } from './coupleSystem.js';
import { awardXp, isPartnerNearby } from './farmingSystem.js';

export async function adoptPet(petType, customName = '') {
  const cfg = PETS[petType];
  const check = canAdoptPet(AppState.farm.meta, cfg, AppState.farm.pet);

  if (!check.ok) {
    if (check.reason === 'already_owned') {
      emit('ui:toast', '🐾 You already adopted a cozy farm pet!');
    } else if (check.reason === 'locked') {
      emit('ui:toast', `🔒 Pets unlock at Level ${cfg.unlockLevel}!`);
    } else if (check.reason === 'insufficient_coins') {
      emit('ui:toast', `Need ${cfg.cost} 🪙 to adopt ${cfg.name}!`);
    }
    return;
  }

  let purchased = false;
  await storage.transactMeta((meta) => {
    if ((Number(meta.coins) || 0) < cfg.cost) return meta;
    purchased = true;
    return { ...meta, coins: meta.coins - cfg.cost };
  });

  if (!purchased) {
    emit('ui:toast', 'Not enough coins!');
    return;
  }

  const now = storage.getServerNow();
  const petData = {
    type: petType,
    name: sanitizePlayerName(customName || cfg.defaultName),
    adoptedAt: now,
    pettedAt: 0,
    lastDigAt: 0,
    hearts: 0
  };

  AppState.farm.pet = petData;
  await storage.setPet(petData);
  syncPetMesh(now);
  setPetFollowTarget('local');
  triggerPetExcited(cfg.bubble);
  SoundFX.levelUp();
  spawnParticles(PET_HOME_POS.x, PET_HOME_POS.z, 0xf43f5e, 14);

  emit('ui:toast', `${cfg.emoji} Adopted ${petData.name} the ${cfg.name}!`);
  await checkAndUnlockMilestones();
  emit('farm:changed');
}

export async function renamePet(customName) {
  const pet = AppState.farm.pet;
  if (!pet) return;
  const nextName = sanitizePlayerName(customName);
  const nextPet = { ...pet, name: nextName };
  AppState.farm.pet = nextPet;
  await storage.setPet(nextPet);
  syncPetMesh(storage.getServerNow());
  SoundFX.love();
  emit('ui:toast', `🐾 Renamed your companion to ${nextName}!`);
  emit('farm:changed');
}

export async function interactWithPet() {
  const pet = AppState.farm.pet;
  if (!pet) return;
  const cfg = PETS[pet.type] || PETS.puppy;
  const now = storage.getServerNow();
  const obj = getPetObject();
  const px = obj ? obj.x : AppState.localPlayer.x;
  const pz = obj ? obj.z : AppState.localPlayer.z;

  setPetFollowTarget('local');

  if (isPetDigReady(pet, now, PET_DIG_COOLDOWN_MS)) {
    const reward = pickPetDigReward(AppState.farm.meta?.level || 1);
    const nextPet = { ...pet, lastDigAt: now };
    AppState.farm.pet = nextPet;

    const xpGain = computeHarvestXp({ xp: 35 }, isPartnerNearby());
    SoundFX.harvest();
    spawnParticles(px, pz, 0xfacc15, 12);
    spawnParticles(px, pz, 0x92400e, 6);
    triggerPetExcited('✨ Treasure!');

    const ops = [storage.setPet(nextPet)];
    if (reward.kind === 'coins') {
      ops.push(
        storage.transactMeta((meta) => ({
          ...meta,
          coins: (Number(meta.coins) || 0) + reward.amount
        }))
      );
      emit(
        'ui:toast',
        `${cfg.emoji} ${pet.name} dug up +${reward.amount} 🪙! (+${xpGain} XP)`
      );
    } else {
      const crop = CROPS[reward.cropId] || CROPS.radish;
      AppState.farm.seeds[crop.id] = (AppState.farm.seeds[crop.id] || 0) + reward.qty;
      ops.push(storage.transactSeeds(crop.id, reward.qty));
      emit(
        'ui:toast',
        `${cfg.emoji} ${pet.name} dug up ${reward.qty}× ${crop.emoji} ${crop.name} Seed! (+${xpGain} XP)`
      );
    }
    ops.push(awardXp(xpGain));
    await Promise.all(ops);
    syncPetMesh(now);
    emit('farm:changed');
    return;
  }

  if (canPetCompanion(pet, now, PET_COOLDOWN_MS)) {
    const nextPet = {
      ...pet,
      pettedAt: now,
      lastDigAt: Math.max(0, (pet.lastDigAt || now) - 20000),
      hearts: (Number(pet.hearts) || 0) + 1
    };
    AppState.farm.pet = nextPet;
    SoundFX.love();
    spawnParticles(px, pz, 0xf43f5e, 10);
    triggerPetExcited(cfg.bubble);
    emit('ui:toast', `💖 Petted ${pet.name}! (+1 Pet ❤️, -20s treasure dig)`);

    await Promise.all([storage.setPet(nextPet), awardXp(15)]);
    syncPetMesh(now);
    emit('farm:changed');
    return;
  }

  const remSec = Math.max(1, Math.ceil(getPetDigRemainingMs(pet, now, PET_DIG_COOLDOWN_MS) / 1000));
  emit('ui:toast', `${cfg.emoji} ${pet.name} is sniffing around! Next treasure in ${remSec}s.`);
}
