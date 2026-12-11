import { ANIMAL_DEFAULT_NAMES, ANIMALS, CROPS } from '../config/catalogs.js';
import { MAX_ANIMALS, MAX_ANIMALS_PER_TYPE } from '../config/constants.js';
import {
  canBuyAnimal,
  canPetAnimal,
  computeHarvestXp,
  getAnimalRemainingMs,
  getAnimalState,
  getAnimalYield
} from '../core/rules.js';
import { AppState, emit } from '../core/store.js';
import * as storage from '../net/storage.js';
import { getAnimalObjects, syncAllAnimals } from '../world/animalRenderer.js';
import { spawnParticles } from '../world/sceneManager.js';
import { SoundFX } from './audioSystem.js';
import { awardXp, isPartnerNearby } from './farmingSystem.js';

const FEED_CROPS = ['wheat', 'corn', 'carrot'];

export async function buyAnimal(animalType) {
  const cfg = ANIMALS[animalType];
  const animals = AppState.farm.animals || {};
  const check = canBuyAnimal(AppState.farm.meta, cfg, animals, MAX_ANIMALS, MAX_ANIMALS_PER_TYPE);

  if (!check.ok) {
    if (check.reason === 'full') {
      emit('ui:toast', `🐾 Barn capacity reached (${MAX_ANIMALS}/${MAX_ANIMALS} animals)!`);
    } else if (check.reason === 'type_full') {
      emit('ui:toast', `🐾 You already have ${MAX_ANIMALS_PER_TYPE} ${cfg.name}s!`);
    } else if (check.reason === 'locked') {
      emit('ui:toast', `🔒 ${cfg.name} unlocks at Level ${cfg.unlockLevel}!`);
    } else if (check.reason === 'insufficient_coins') {
      emit('ui:toast', 'Not enough coins! Harvest & sell produce in the Barn.');
    }
    return;
  }

  let slotIdx = -1;
  for (let i = 0; i < MAX_ANIMALS; i++) {
    if (!animals[`animal_${i}`]) {
      slotIdx = i;
      break;
    }
  }
  if (slotIdx === -1) return;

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

  const sameTypeCount = Object.values(animals).filter((a) => a && a.type === animalType).length;
  const names = ANIMAL_DEFAULT_NAMES[animalType] || ['Buddy'];
  const chosenName = names[sameTypeCount % names.length];

  const animalId = `animal_${slotIdx}`;
  const animalData = {
    type: animalType,
    name: chosenName,
    fedAt: 0,
    readyAt: 0,
    pettedAt: 0,
    hearts: 0
  };

  if (!AppState.farm.animals) AppState.farm.animals = {};
  AppState.farm.animals[animalId] = animalData;

  SoundFX.love();
  await storage.setAnimal(animalId, animalData);
  syncAllAnimals(storage.getServerNow());
  emit('farm:changed');
  emit('ui:toast', `${cfg.emoji} Welcomed ${chosenName} (${cfg.name}) to the farm!`);
}

export async function interactWithAnimal(animalId) {
  const animal = AppState.farm.animals && AppState.farm.animals[animalId];
  if (!animal) return;
  const cfg = ANIMALS[animal.type];
  if (!cfg) return;

  const now = storage.getServerNow();
  const state = getAnimalState(animal, now);
  const obj = getAnimalObjects()[animalId];
  const px = obj ? obj.x : AppState.localPlayer.x;
  const pz = obj ? obj.z : AppState.localPlayer.z;

  if (state === 'hungry') {
    const feedId = FEED_CROPS.find((cid) => (AppState.farm.barn?.[cid] || 0) > 0);
    let usedFeed = null;

    if (feedId) {
      await storage.transactBarn((barn) => {
        if ((Number(barn[feedId]) || 0) <= 0) return barn;
        usedFeed = feedId;
        const nextQty = barn[feedId] - 1;
        const next = { ...barn };
        if (nextQty <= 0) delete next[feedId];
        else next[feedId] = nextQty;
        return next;
      });
    }

    const duration = usedFeed ? Math.round(cfg.produceMs * 0.8) : cfg.produceMs;
    const nextAnimal = {
      ...animal,
      fedAt: now,
      readyAt: now + duration,
      hearts: (Number(animal.hearts) || 0) + (usedFeed ? 1 : 0)
    };
    AppState.farm.animals[animalId] = nextAnimal;

    SoundFX.plant();
    spawnParticles(px, pz, usedFeed ? 0xf43f5e : 0xfacc15, 8);
    await storage.setAnimal(animalId, nextAnimal);
    syncAllAnimals(now);

    if (usedFeed) {
      const cropName = CROPS[usedFeed]?.name || usedFeed;
      emit('ui:toast', `${cfg.emoji} Fed ${animal.name} ${cropName}! (-20% timer & +1 ❤️)`);
    } else {
      emit('ui:toast', `${cfg.emoji} Hand-fed ${animal.name} hay! Producing ${cfg.produceName}...`);
    }
    emit('farm:changed');
    return;
  }

  if (state === 'producing') {
    if (canPetAnimal(animal, now)) {
      const nextAnimal = {
        ...animal,
        pettedAt: now,
        readyAt: Math.max(now, animal.readyAt - 15000),
        hearts: (Number(animal.hearts) || 0) + 1
      };
      AppState.farm.animals[animalId] = nextAnimal;
      SoundFX.love();
      spawnParticles(px, pz, 0xf43f5e, 10);
      await storage.setAnimal(animalId, nextAnimal);
      syncAllAnimals(now);
      emit('ui:toast', `💖 Petted ${animal.name}! (+1 ❤️, -15s timer)`);
      emit('farm:changed');
    } else {
      const remSec = Math.max(1, Math.ceil(getAnimalRemainingMs(animal, now) / 1000));
      emit('ui:toast', `${cfg.produceEmoji} ${animal.name}'s ${cfg.produceName} ready in ${remSec}s!`);
    }
    return;
  }

  if (state === 'ready') {
    const qty = getAnimalYield(animal);
    const nearbyCouple = isPartnerNearby();
    const xpGain = computeHarvestXp(cfg, nearbyCouple);

    const nextAnimal = {
      ...animal,
      fedAt: 0,
      readyAt: 0
    };
    AppState.farm.animals[animalId] = nextAnimal;
    AppState.farm.barn[cfg.produceId] = (AppState.farm.barn[cfg.produceId] || 0) + qty;

    SoundFX.harvest();
    spawnParticles(px, pz, 0xfacc15, 10);
    if (nearbyCouple) spawnParticles(px, pz, 0xf43f5e, 6);
    emit('ui:popup', {
      x: px,
      y: 1.3,
      z: pz,
      text: `${cfg.produceEmoji}×${qty} +${xpGain} XP`,
      color: '#fef08a'
    });
    syncAllAnimals(now);

    emit(
      'ui:toast',
      nearbyCouple
        ? `${cfg.produceEmoji} Collected ${qty}× ${cfg.produceName} from ${animal.name}! ❤️ +${xpGain} XP`
        : `${cfg.produceEmoji} Collected ${qty}× ${cfg.produceName} from ${animal.name}! (+${xpGain} XP)`
    );

    await Promise.all([
      storage.setAnimal(animalId, nextAnimal),
      storage.transactBarn((barn) => ({
        ...barn,
        [cfg.produceId]: (Number(barn[cfg.produceId]) || 0) + qty
      })),
      awardXp(xpGain)
    ]);
    emit('farm:changed');
  }
}
