import {
  ANIMALS,
  CROPS,
  HATS,
  MILESTONES,
  OUTFIT_COLORS,
  PETS,
  PRESET_CHATS,
  TREES,
  UPGRADES
} from '../config/catalogs.js';
import {
  MAX_ANIMALS,
  MAX_ANIMALS_PER_TYPE,
  ORCHARD_SLOTS,
  STORAGE_KEYS
} from '../config/constants.js';
import {
  calculateBarnTotal,
  getBarnItemInfo,
  getCoupleLoveTier,
  getMilestoneProgress
} from '../core/rules.js';
import { sanitizePlayerName } from '../core/schema.js';
import { AppState, emit, on, safeStorageSet } from '../core/store.js';
import * as storage from '../net/storage.js';
import { buyAnimal } from '../systems/animalSystem.js';
import { SoundFX } from '../systems/audioSystem.js';
import { buySeed, buyUpgrade, sellAllBarn } from '../systems/farmingSystem.js';
import { adoptPet, renamePet } from '../systems/petSystem.js';
import { buyTree } from '../systems/treeSystem.js';
import { rebuildLocalAvatar, showAvatarBubble } from '../world/avatarRenderer.js';
import { spawnParticles } from '../world/sceneManager.js';

let activeShopTab = 'seeds';
let draftWardrobe = { name: 'Adrian', color: '#3b82f6', hat: 'straw' };
let draftPetName = '';

export function renderBarn() {
  const list = document.getElementById('barn-list');
  list.innerHTML = '';
  const entries = Object.entries(AppState.farm.barn || {}).filter(([, qty]) => qty > 0);
  if (entries.length === 0) {
    list.innerHTML =
      '<div class="text-center py-6 text-xs font-semibold text-amber-700">No harvested produce yet. Grow crops or shake fruit trees together!</div>';
  } else {
    entries.forEach(([id, qty]) => {
      const info = getBarnItemInfo(id);
      if (!info) return;
      const val = qty * info.sellValue;
      const row = document.createElement('div');
      row.className =
        'flex items-center justify-between px-3 py-2 rounded-xl bg-amber-100/70 border border-amber-200 text-xs font-bold';
      row.innerHTML = `<span>${info.emoji} ${info.name} × ${qty}</span><span class="text-emerald-700">+${val} 🪙</span>`;
      list.appendChild(row);
    });
  }
  document.getElementById('barn-total-val').textContent = calculateBarnTotal(AppState.farm.barn);
}

export function openBarn() {
  renderBarn();
  document.getElementById('barn-modal').classList.remove('hidden');
}

function updateShopTabButtons() {
  document.querySelectorAll('.shop-tab-btn').forEach((btn) => {
    const isActive = btn.dataset.tab === activeShopTab;
    btn.className = isActive
      ? 'shop-tab-btn px-2 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-bold min-h-[38px]'
      : 'shop-tab-btn px-2 py-1.5 rounded-xl bg-amber-100 text-amber-900 text-[11px] font-bold min-h-[38px]';
  });
}

export function renderShop() {
  document.getElementById('shop-coins').textContent = AppState.farm.meta.coins;
  document.getElementById('shop-level').textContent = AppState.farm.meta.level;
  updateShopTabButtons();

  const list = document.getElementById('shop-list');
  list.innerHTML = '';

  if (activeShopTab === 'seeds') {
    Object.values(CROPS).forEach((crop) => {
      const unlocked = AppState.farm.meta.level >= crop.unlockLevel;
      const owned = AppState.farm.seeds[crop.id] || 0;
      const row = document.createElement('div');
      row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border-2 ${
        unlocked ? 'bg-white border-amber-200' : 'bg-amber-100/50 border-amber-200/60 opacity-75'
      }`;
      row.innerHTML = `
        <div>
          <div class="text-sm font-bold">${crop.emoji} ${crop.name} <span class="text-[11px] font-semibold text-amber-700">(Owned: ${owned})</span></div>
          <div class="text-[11px] text-amber-800">Grows in ${Math.round(crop.growMs / 1000)}s • Sells for ${crop.sellValue} 🪙 • +${crop.xp} XP</div>
        </div>
        <button type="button" class="buy-btn px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] ${
          unlocked ? 'bg-emerald-600 text-white active:scale-95' : 'bg-amber-200 text-amber-800'
        }">
          ${unlocked ? `Buy (${crop.seedCost} 🪙)` : `🔒 Lv ${crop.unlockLevel}`}
        </button>
      `;
      row.querySelector('.buy-btn').addEventListener('click', () => buySeed(crop.id));
      list.appendChild(row);
    });
    return;
  }

  if (activeShopTab === 'trees') {
    const plantedCount = Object.keys(AppState.farm.trees || {}).length;
    const header = document.createElement('div');
    header.className =
      'text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5';
    header.textContent = `Orchard Capacity: ${plantedCount}/${ORCHARD_SLOTS.length} trees planted (auto-regrows fruit!)`;
    list.appendChild(header);

    Object.values(TREES).forEach((tree) => {
      const unlocked = AppState.farm.meta.level >= tree.unlockLevel;
      const isFull = plantedCount >= ORCHARD_SLOTS.length;
      const row = document.createElement('div');
      row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border-2 ${
        unlocked ? 'bg-white border-amber-200' : 'bg-amber-100/50 border-amber-200/60 opacity-75'
      }`;
      row.innerHTML = `
        <div>
          <div class="text-sm font-bold">${tree.emoji} ${tree.name}</div>
          <div class="text-[11px] text-amber-800">Drops ${tree.drops}× ${tree.fruitName} (${tree.sellValue} 🪙 ea) every ${Math.round(tree.regrowMs / 60000)}m • +${tree.xp} XP</div>
        </div>
        <button type="button" class="buy-btn px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] ${
          unlocked && !isFull ? 'bg-emerald-600 text-white active:scale-95' : 'bg-amber-200 text-amber-800'
        }">
          ${!unlocked ? `🔒 Lv ${tree.unlockLevel}` : isFull ? 'Full' : `Plant (${tree.treeCost} 🪙)`}
        </button>
      `;
      row.querySelector('.buy-btn').addEventListener('click', () => buyTree(tree.id));
      list.appendChild(row);
    });
    return;
  }

  if (activeShopTab === 'animals') {
    // Featured Couple Pet Companion card (Lv 8)
    const pet = AppState.farm.pet;
    const level = AppState.farm.meta?.level || 1;
    const petCard = document.createElement('div');
    petCard.className = 'rounded-2xl border-2 border-rose-200 bg-rose-50/90 p-2.5 space-y-2';

    if (pet && PETS[pet.type]) {
      const cfg = PETS[pet.type];
      if (!draftPetName) draftPetName = pet.name;
      petCard.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-sm font-bold text-rose-800">${cfg.emoji} ${pet.name} <span class="text-[11px] text-rose-600">(💖 ${pet.hearts || 0})</span></div>
            <div class="text-[11px] text-amber-800">Follows you around &amp; digs up treasure coins/seeds!</div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Adopted</span>
        </div>
        <div class="flex gap-1.5">
          <input id="pet-rename-input" type="text" maxlength="18" class="flex-1 px-2.5 py-1 rounded-xl border border-rose-300 bg-white text-xs font-semibold min-h-[36px]" placeholder="Pet name..." />
          <button id="pet-rename-btn" type="button" class="px-3 py-1 rounded-xl bg-rose-500 text-white text-xs font-bold min-h-[36px] active:scale-95">Rename</button>
        </div>
      `;
      const renameInput = petCard.querySelector('#pet-rename-input');
      renameInput.value = draftPetName;
      renameInput.addEventListener('input', (e) => {
        draftPetName = e.target.value;
      });
      petCard.querySelector('#pet-rename-btn').addEventListener('click', () => {
        renamePet(renameInput.value);
      });
    } else {
      const petUnlocked = level >= PETS.puppy.unlockLevel;
      petCard.innerHTML = `
        <div class="flex items-center justify-between">
          <div class="text-sm font-bold text-rose-800">🐾 Couple Pet Companion</div>
          <span class="text-[11px] font-bold text-amber-800">${petUnlocked ? `${PETS.puppy.cost} 🪙` : `🔒 Lv ${PETS.puppy.unlockLevel}`}</span>
        </div>
        <div class="text-[11px] text-amber-800">Adopt a Puppy or Kitten together! Follows you &amp; digs up bonus Coins/Seeds.</div>
        <input id="pet-adopt-name-input" type="text" maxlength="18" class="w-full px-2.5 py-1 rounded-xl border border-rose-300 bg-white text-xs font-semibold min-h-[36px]" placeholder="Name your pet (optional)..." />
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-pet="puppy" class="adopt-pet-btn py-1.5 px-2 rounded-xl text-xs font-bold min-h-[38px] ${
            petUnlocked ? 'bg-rose-500 text-white active:scale-95' : 'bg-amber-200 text-amber-800'
          }">${petUnlocked ? `🐶 Adopt Puppy (${PETS.puppy.cost} 🪙)` : `🐶 🔒 Lv ${PETS.puppy.unlockLevel}`}</button>
          <button type="button" data-pet="kitten" class="adopt-pet-btn py-1.5 px-2 rounded-xl text-xs font-bold min-h-[38px] ${
            petUnlocked ? 'bg-rose-500 text-white active:scale-95' : 'bg-amber-200 text-amber-800'
          }">${petUnlocked ? `🐱 Adopt Kitten (${PETS.kitten.cost} 🪙)` : `🐱 🔒 Lv ${PETS.kitten.unlockLevel}`}</button>
        </div>
      `;
      const nameInput = petCard.querySelector('#pet-adopt-name-input');
      nameInput.value = draftPetName;
      nameInput.addEventListener('input', (e) => {
        draftPetName = e.target.value;
      });
      petCard.querySelectorAll('.adopt-pet-btn').forEach((btn) => {
        btn.addEventListener('click', () => adoptPet(btn.dataset.pet, nameInput.value));
      });
    }
    list.appendChild(petCard);

    const animalsList = Object.values(AppState.farm.animals || {});
    const header = document.createElement('div');
    header.className =
      'text-[11px] font-bold text-amber-900 bg-amber-100/80 border border-amber-300 rounded-xl px-3 py-1.5';
    header.textContent = `Livestock: ${animalsList.length}/${MAX_ANIMALS} animals (max ${MAX_ANIMALS_PER_TYPE} per species)`;
    list.appendChild(header);

    Object.values(ANIMALS).forEach((an) => {
      const unlocked = AppState.farm.meta.level >= an.unlockLevel;
      const countOfType = animalsList.filter((x) => x && x.type === an.id).length;
      const isFull = animalsList.length >= MAX_ANIMALS || countOfType >= MAX_ANIMALS_PER_TYPE;
      const row = document.createElement('div');
      row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border-2 ${
        unlocked ? 'bg-white border-amber-200' : 'bg-amber-100/50 border-amber-200/60 opacity-75'
      }`;
      row.innerHTML = `
        <div>
          <div class="text-sm font-bold">${an.emoji} ${an.name} <span class="text-[11px] font-semibold text-amber-700">(${countOfType}/${MAX_ANIMALS_PER_TYPE})</span></div>
          <div class="text-[11px] text-amber-800">Produces ${an.produceEmoji} ${an.produceName} (${an.sellValue} 🪙) every ${Math.round(an.produceMs / 60000)}m • +${an.xp} XP</div>
        </div>
        <button type="button" class="buy-btn px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] whitespace-nowrap ${
          unlocked && !isFull ? 'bg-emerald-600 text-white active:scale-95' : 'bg-amber-200 text-amber-800'
        }">
          ${!unlocked ? `🔒 Lv ${an.unlockLevel}` : isFull ? 'Maxed' : `Adopt (${an.cost} 🪙)`}
        </button>
      `;
      row.querySelector('.buy-btn').addEventListener('click', () => buyAnimal(an.id));
      list.appendChild(row);
    });
    return;
  }

  if (activeShopTab === 'upgrades') {
    Object.values(UPGRADES).forEach((upg) => {
      const curVal =
        Number(AppState.farm.meta?.[upg.metaKey]) || (upg.metaKey === 'landTier' ? 0 : 1);
      const owned = curVal >= upg.targetLevel;
      const unlocked = AppState.farm.meta.level >= upg.unlockLevel;
      const row = document.createElement('div');
      row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border-2 ${
        owned
          ? 'bg-emerald-50 border-emerald-300'
          : unlocked
            ? 'bg-white border-amber-200'
            : 'bg-amber-100/50 border-amber-200/60 opacity-75'
      }`;
      row.innerHTML = `
        <div>
          <div class="text-sm font-bold">${upg.emoji} ${upg.name}</div>
          <div class="text-[11px] text-amber-800">${upg.desc}</div>
        </div>
        <button type="button" class="buy-btn px-3 py-1.5 rounded-xl text-xs font-bold min-h-[38px] whitespace-nowrap ${
          owned
            ? 'bg-emerald-100 text-emerald-800'
            : unlocked
              ? 'bg-emerald-600 text-white active:scale-95'
              : 'bg-amber-200 text-amber-800'
        }">
          ${owned ? '✅ Owned' : unlocked ? `Buy (${upg.cost} 🪙)` : `🔒 Lv ${upg.unlockLevel}`}
        </button>
      `;
      row.querySelector('.buy-btn').addEventListener('click', () => buyUpgrade(upg.id));
      list.appendChild(row);
    });
  }
}

export function openShop(tab = activeShopTab) {
  activeShopTab = tab;
  renderShop();
  document.getElementById('shop-modal').classList.remove('hidden');
}

function renderWardrobeOptions() {
  const colorBox = document.getElementById('wardrobe-color-picker');
  colorBox.innerHTML = '';
  OUTFIT_COLORS.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = c.label;
    const selected = draftWardrobe.color === c.hex;
    btn.className = `w-8 h-8 rounded-full ${c.bgClass} border-2 transition ${
      selected ? 'border-amber-950 scale-110' : 'border-white'
    }`;
    btn.addEventListener('click', () => {
      draftWardrobe.color = c.hex;
      renderWardrobeOptions();
    });
    colorBox.appendChild(btn);
  });

  const hatBox = document.getElementById('wardrobe-hat-picker');
  hatBox.innerHTML = '';
  const level = AppState.farm.meta?.level || 1;
  const milestones = AppState.farm.milestones || {};
  HATS.forEach((hat) => {
    const hasLevel = level >= (hat.unlockLevel || 1);
    const hasMilestone = !hat.unlockMilestone || Boolean(milestones[hat.unlockMilestone]);
    const unlocked = hasLevel && hasMilestone;
    const selected = draftWardrobe.hat === hat.id;
    const lockLabel = !hasMilestone
      ? `🔒 ${MILESTONES[hat.unlockMilestone]?.title || 'Milestone'}`
      : `🔒 Lv ${hat.unlockLevel}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = !unlocked
      ? 'px-2.5 py-1.5 rounded-lg bg-amber-100/70 border-2 border-amber-200 text-xs font-bold text-amber-700 opacity-75 min-h-[38px]'
      : selected
        ? 'px-2.5 py-1.5 rounded-lg bg-emerald-100 border-2 border-emerald-600 text-xs font-bold min-h-[38px]'
        : 'px-2.5 py-1.5 rounded-lg bg-white border-2 border-amber-200 text-xs font-bold min-h-[38px]';
    btn.textContent = unlocked ? hat.label : `${hat.label} (${lockLabel})`;
    btn.addEventListener('click', () => {
      if (!unlocked) {
        emit('ui:toast', !hasMilestone
          ? `🔒 Unlock "${MILESTONES[hat.unlockMilestone]?.title || 'Milestone'}" in 💖 Milestones!`
          : `🔒 ${hat.label} unlocks at Level ${hat.unlockLevel}!`);
        return;
      }
      draftWardrobe.hat = hat.id;
      renderWardrobeOptions();
    });
    hatBox.appendChild(btn);
  });
}

export function renderMilestones() {
  const tierCard = document.getElementById('couple-tier-card');
  const statsRow = document.getElementById('couple-stats-row');
  const list = document.getElementById('milestones-list');
  if (!tierCard || !statsRow || !list) return;

  const meta = AppState.farm.meta || {};
  const hearts = Number(meta.hearts) || 0;
  const tier = getCoupleLoveTier(hearts);

  tierCard.innerHTML = `
    <div class="flex items-center justify-between text-sm font-bold text-rose-800 mb-1">
      <span>${tier.current.emoji} ${tier.current.title}</span>
      <span>💖 ${hearts}${tier.next ? ` / ${tier.next.minHearts}` : ''}</span>
    </div>
    <div class="w-full h-2.5 rounded-full bg-rose-200 overflow-hidden mb-1">
      <div class="h-full bg-rose-500 transition-all duration-300" style="width: ${tier.progressPct}%"></div>
    </div>
    <div class="text-[11px] font-semibold text-rose-700">
      ${tier.next ? `Next Rank: ${tier.next.emoji} ${tier.next.title} at ${tier.next.minHearts} Hearts` : '👑 Maximum Couple Rank Achieved!'}
    </div>
  `;

  const petCfg = AppState.farm.pet ? PETS[AppState.farm.pet.type] : null;
  statsRow.innerHTML = `
    <div class="rounded-xl bg-amber-100/80 border border-amber-200 px-1.5 py-1.5">
      <div class="text-xs font-bold">🌾 ${meta.totalHarvests || 0}</div>
      <div class="text-[10px] text-amber-800">Harvests</div>
    </div>
    <div class="rounded-xl bg-rose-100/80 border border-rose-200 px-1.5 py-1.5">
      <div class="text-xs font-bold">🤗 ${meta.totalHugs || 0}</div>
      <div class="text-[10px] text-rose-800">Hugs</div>
    </div>
    <div class="rounded-xl bg-sky-100/80 border border-sky-200 px-1.5 py-1.5">
      <div class="text-xs font-bold">🎣 ${meta.totalFish || 0}</div>
      <div class="text-[10px] text-sky-800">Fish</div>
    </div>
    <div class="rounded-xl bg-emerald-100/80 border border-emerald-200 px-1.5 py-1.5">
      <div class="text-xs font-bold">${petCfg ? petCfg.emoji : '🐾'} ${AppState.farm.pet ? AppState.farm.pet.name : 'None'}</div>
      <div class="text-[10px] text-emerald-800">Pet</div>
    </div>
  `;

  list.innerHTML = '';
  Object.values(MILESTONES).forEach((m) => {
    const prog = getMilestoneProgress(m.id, AppState.farm);
    const rewards = [];
    if (m.rewardCoins > 0) rewards.push(`+${m.rewardCoins} 🪙`);
    if (m.rewardHearts > 0) rewards.push(`+${m.rewardHearts} 💖`);
    if (m.unlockHat) rewards.push('👑 Hat');

    const row = document.createElement('div');
    row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border-2 ${
      prog.unlocked ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-amber-200'
    }`;
    row.innerHTML = `
      <div>
        <div class="text-sm font-bold">${m.emoji} ${m.title}</div>
        <div class="text-[11px] text-amber-800">${m.desc}</div>
        <div class="text-[10px] font-bold text-rose-700 mt-0.5">Reward: ${rewards.join(' • ')}</div>
      </div>
      <div class="text-right whitespace-nowrap">
        <span class="px-2.5 py-1 rounded-xl text-xs font-bold ${
          prog.unlocked ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-100 text-amber-900'
        }">
          ${prog.unlocked ? '✅ Done' : `${prog.current}/${prog.target}`}
        </span>
      </div>
    `;
    list.appendChild(row);
  });
}

export function openMilestones() {
  renderMilestones();
  document.getElementById('milestones-modal').classList.remove('hidden');
}

export function openWardrobe() {
  draftWardrobe = { ...AppState.profile };
  document.getElementById('wardrobe-name-input').value = draftWardrobe.name;
  renderWardrobeOptions();
  document.getElementById('wardrobe-modal').classList.remove('hidden');
}

function saveWardrobe() {
  const newName = sanitizePlayerName(document.getElementById('wardrobe-name-input').value);
  AppState.profile.name = newName;
  AppState.profile.color = draftWardrobe.color;
  AppState.profile.hat = draftWardrobe.hat;

  safeStorageSet(STORAGE_KEYS.name, AppState.profile.name);
  safeStorageSet(STORAGE_KEYS.color, AppState.profile.color);
  safeStorageSet(STORAGE_KEYS.hat, AppState.profile.hat);

  rebuildLocalAvatar();
  spawnParticles(AppState.localPlayer.x, AppState.localPlayer.z, 0xfbbf24, 10);
  SoundFX.love();
  storage.updatePresence(true);
  document.getElementById('wardrobe-modal').classList.add('hidden');
  emit('ui:toast', '✨ Updated your cozy farm look!');
}

function sendChatBubble(text) {
  AppState.localPlayer.chat = text;
  AppState.localPlayer.chatAt = storage.getServerNow();
  showAvatarBubble('local', text);
  SoundFX.plant();
  storage.updatePresence(true);
}

function renderPresetChats() {
  const container = document.getElementById('preset-chat-list');
  container.innerHTML = '';
  PRESET_CHATS.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `preset-chat px-2.5 py-2 rounded-xl text-xs font-bold min-h-[40px] ${item.classes}`;
    btn.textContent = item.text;
    btn.addEventListener('click', () => {
      sendChatBubble(item.text);
      document.getElementById('chat-modal').classList.add('hidden');
    });
    container.appendChild(btn);
  });
}

export function initModalsUi() {
  renderPresetChats();

  document.getElementById('dismiss-rotate-btn').addEventListener('click', () => {
    document.getElementById('rotate-overlay').classList.remove('enforce-landscape');
  });

  document.getElementById('open-barn-btn').addEventListener('click', openBarn);
  document.getElementById('close-barn-btn').addEventListener('click', () => {
    document.getElementById('barn-modal').classList.add('hidden');
  });
  document.getElementById('sell-all-btn').addEventListener('click', () => sellAllBarn());

  document.getElementById('open-shop-btn').addEventListener('click', () => openShop());
  document.getElementById('close-shop-btn').addEventListener('click', () => {
    document.getElementById('shop-modal').classList.add('hidden');
  });
  document.querySelectorAll('.shop-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeShopTab = btn.dataset.tab || 'seeds';
      renderShop();
    });
  });

  document.getElementById('open-wardrobe-btn').addEventListener('click', openWardrobe);
  document.getElementById('close-wardrobe-btn').addEventListener('click', () => {
    document.getElementById('wardrobe-modal').classList.add('hidden');
  });
  document.getElementById('save-wardrobe-btn').addEventListener('click', saveWardrobe);

  const openMilestonesBtn = document.getElementById('open-milestones-btn');
  if (openMilestonesBtn) openMilestonesBtn.addEventListener('click', openMilestones);
  const closeMilestonesBtn = document.getElementById('close-milestones-btn');
  if (closeMilestonesBtn) {
    closeMilestonesBtn.addEventListener('click', () => {
      document.getElementById('milestones-modal').classList.add('hidden');
    });
  }

  document.getElementById('quick-chat-btn').addEventListener('click', () => {
    document.getElementById('chat-modal').classList.remove('hidden');
  });
  document.getElementById('close-chat-btn').addEventListener('click', () => {
    document.getElementById('chat-modal').classList.add('hidden');
  });
  document.getElementById('custom-chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('custom-chat-input');
    const txt = inp.value.trim();
    if (txt) {
      sendChatBubble(txt);
      inp.value = '';
      document.getElementById('chat-modal').classList.add('hidden');
    }
  });

  on('ui:openBarn', openBarn);
  on('ui:openShop', () => openShop('seeds'));

  const refreshOpenModals = () => {
    if (!document.getElementById('barn-modal').classList.contains('hidden')) renderBarn();
    if (!document.getElementById('shop-modal').classList.contains('hidden')) renderShop();
    if (!document.getElementById('milestones-modal').classList.contains('hidden')) renderMilestones();
  };
  on('farm:changed', refreshOpenModals);
  on('farm:meta', refreshOpenModals);
  on('farm:seeds', refreshOpenModals);
  on('farm:barn', refreshOpenModals);
  on('farm:trees', refreshOpenModals);
  on('farm:animals', refreshOpenModals);
  on('farm:pet', refreshOpenModals);
  on('farm:milestones', refreshOpenModals);
}
