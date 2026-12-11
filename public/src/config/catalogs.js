export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Radish',
    emoji: '🫜',
    unlockLevel: 1,
    growMs: 30000,
    seedCost: 10,
    sellValue: 22,
    xp: 18,
    color: 0xe11d48,
    leafColor: 0x22c55e,
    style: 'classic'
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    emoji: '🥕',
    unlockLevel: 1,
    growMs: 60000,
    seedCost: 15,
    sellValue: 34,
    xp: 28,
    color: 0xf97316,
    leafColor: 0x16a34a,
    style: 'classic'
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    emoji: '🍓',
    unlockLevel: 2,
    growMs: 90000,
    seedCost: 25,
    sellValue: 58,
    xp: 45,
    color: 0xf43f5e,
    leafColor: 0x15803d,
    style: 'classic'
  },
  lettuce: {
    id: 'lettuce',
    name: 'Lettuce',
    emoji: '🥬',
    unlockLevel: 3,
    growMs: 120000,
    seedCost: 30,
    sellValue: 72,
    xp: 60,
    color: 0x84cc16,
    leafColor: 0x4ade80,
    style: 'classic'
  },
  wheat: {
    id: 'wheat',
    name: 'Wheat',
    emoji: '🌾',
    unlockLevel: 4,
    growMs: 150000,
    seedCost: 35,
    sellValue: 80,
    xp: 70,
    color: 0xeab308,
    leafColor: 0xca8a04,
    style: 'stalk'
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    unlockLevel: 5,
    growMs: 180000,
    seedCost: 45,
    sellValue: 105,
    xp: 85,
    color: 0xef4444,
    leafColor: 0x15803d,
    style: 'bush'
  },
  corn: {
    id: 'corn',
    name: 'Corn',
    emoji: '🌽',
    unlockLevel: 6,
    growMs: 240000,
    seedCost: 60,
    sellValue: 140,
    xp: 105,
    color: 0xfacc15,
    leafColor: 0x22c55e,
    style: 'tall'
  },
  potato: {
    id: 'potato',
    name: 'Potato',
    emoji: '🥔',
    unlockLevel: 7,
    growMs: 300000,
    seedCost: 70,
    sellValue: 165,
    xp: 125,
    color: 0xb45309,
    leafColor: 0x16a34a,
    style: 'mound'
  }
};

export const TREES = {
  apple: {
    id: 'apple',
    name: 'Apple Tree',
    emoji: '🍎',
    unlockLevel: 3,
    regrowMs: 180000,
    drops: 3,
    treeCost: 180,
    fruitId: 'apple',
    fruitName: 'Apple',
    fruitEmoji: '🍎',
    sellValue: 26,
    xp: 45,
    fruitColor: 0xef4444,
    canopyColor: 0x22c55e
  },
  orange: {
    id: 'orange',
    name: 'Orange Tree',
    emoji: '🍊',
    unlockLevel: 5,
    regrowMs: 240000,
    drops: 3,
    treeCost: 280,
    fruitId: 'orange',
    fruitName: 'Orange',
    fruitEmoji: '🍊',
    sellValue: 38,
    xp: 65,
    fruitColor: 0xf97316,
    canopyColor: 0x16a34a
  },
  peach: {
    id: 'peach',
    name: 'Peach Tree',
    emoji: '🍑',
    unlockLevel: 8,
    regrowMs: 300000,
    drops: 3,
    treeCost: 420,
    fruitId: 'peach',
    fruitName: 'Peach',
    fruitEmoji: '🍑',
    sellValue: 55,
    xp: 95,
    fruitColor: 0xfda4af,
    canopyColor: 0x4ade80
  }
};

export const ANIMALS = {
  chicken: {
    id: 'chicken',
    name: 'Chicken',
    emoji: '🐔',
    unlockLevel: 4,
    cost: 220,
    produceMs: 120000,
    produceId: 'egg',
    produceName: 'Egg',
    produceEmoji: '🥚',
    sellValue: 42,
    xp: 50
  },
  duck: {
    id: 'duck',
    name: 'Pond Duck',
    emoji: '🦆',
    unlockLevel: 6,
    cost: 320,
    produceMs: 180000,
    produceId: 'duck_egg',
    produceName: 'Duck Egg',
    produceEmoji: '🥚',
    sellValue: 68,
    xp: 75
  },
  cow: {
    id: 'cow',
    name: 'Dairy Cow',
    emoji: '🐄',
    unlockLevel: 7,
    cost: 450,
    produceMs: 240000,
    produceId: 'milk',
    produceName: 'Fresh Milk',
    produceEmoji: '🥛',
    sellValue: 105,
    xp: 105
  },
  sheep: {
    id: 'sheep',
    name: 'Fluffy Sheep',
    emoji: '🐑',
    unlockLevel: 10,
    cost: 600,
    produceMs: 300000,
    produceId: 'wool',
    produceName: 'Cozy Wool',
    produceEmoji: '🧶',
    sellValue: 145,
    xp: 140
  }
};

export const ANIMAL_DEFAULT_NAMES = {
  chicken: ['Clucky', 'Pip'],
  duck: ['Puddles', 'Quackers'],
  cow: ['Mochi', 'Daisy'],
  sheep: ['Cotton', 'Cloud']
};

export const FISH = {
  carp: {
    id: 'carp',
    name: 'Pond Carp',
    emoji: '🐟',
    rarity: 'Common',
    sellValue: 35,
    xp: 30,
    weight: 36,
    speed: 0.85
  },
  tilapia: {
    id: 'tilapia',
    name: 'Tilapia',
    emoji: '🐟',
    rarity: 'Common',
    sellValue: 45,
    xp: 38,
    weight: 30,
    speed: 0.95
  },
  trout: {
    id: 'trout',
    name: 'Rainbow Trout',
    emoji: '🐠',
    rarity: 'Uncommon',
    sellValue: 85,
    xp: 65,
    weight: 18,
    speed: 1.15
  },
  koi: {
    id: 'koi',
    name: 'Ribbon Koi',
    emoji: '🎏',
    rarity: 'Rare',
    sellValue: 180,
    xp: 115,
    weight: 9,
    speed: 1.35
  },
  catfish: {
    id: 'catfish',
    name: 'Golden Catfish',
    emoji: '🐡',
    rarity: 'Rare',
    sellValue: 260,
    xp: 155,
    weight: 5,
    speed: 1.5
  },
  heartfish: {
    id: 'heartfish',
    name: 'Sunset Heartfish',
    emoji: '💖',
    rarity: 'Ultra Rare',
    sellValue: 420,
    xp: 220,
    bonusHearts: 2,
    weight: 2,
    sunsetWeightBonus: 8,
    speed: 1.6
  }
};

export const FORAGE_ITEMS = {
  mushroom: {
    id: 'mushroom',
    name: 'Forest Mushroom',
    emoji: '🍄',
    sellValue: 24,
    xp: 20,
    color: 0xef4444
  },
  clover: {
    id: 'clover',
    name: 'Four-Leaf Clover',
    emoji: '🍀',
    sellValue: 36,
    xp: 28,
    color: 0x22c55e
  },
  wild_berry: {
    id: 'wild_berry',
    name: 'Wild Berries',
    emoji: '🫐',
    sellValue: 28,
    xp: 22,
    color: 0x6366f1
  },
  shell: {
    id: 'shell',
    name: 'Riverside Shell',
    emoji: '🐚',
    sellValue: 32,
    xp: 25,
    color: 0xfde68a
  }
};

export const UPGRADES = {
  hoe_2: {
    id: 'hoe_2',
    name: 'Copper Hoe (2×2)',
    emoji: '⛏️',
    desc: 'Tills up to a 2×2 grass patch in one tap.',
    unlockLevel: 3,
    cost: 180,
    metaKey: 'hoeLevel',
    targetLevel: 2
  },
  water_2: {
    id: 'water_2',
    name: 'Splash Watering Can (2×2)',
    emoji: '💧',
    desc: 'Waters up to 4 dry crops at once.',
    unlockLevel: 4,
    cost: 240,
    metaKey: 'waterLevel',
    targetLevel: 2
  },
  land_1: {
    id: 'land_1',
    name: 'South Meadow Expansion',
    emoji: '🌱',
    desc: 'Unlocks 8 new farm plots (20 plots total!).',
    unlockLevel: 6,
    cost: 350,
    metaKey: 'landTier',
    targetLevel: 1
  },
  rod_2: {
    id: 'rod_2',
    name: 'Fiberglass Fishing Rod',
    emoji: '🎣',
    desc: 'Wider reel zone & higher chance for rare fish.',
    unlockLevel: 10,
    cost: 450,
    metaKey: 'rodLevel',
    targetLevel: 2
  }
};

export const OUTFIT_COLORS = [
  { hex: '#3b82f6', label: 'Sky Blue', bgClass: 'bg-blue-500' },
  { hex: '#f43f5e', label: 'Rose Pink', bgClass: 'bg-rose-500' },
  { hex: '#10b981', label: 'Meadow Mint', bgClass: 'bg-emerald-500' },
  { hex: '#a855f7', label: 'Lavender', bgClass: 'bg-purple-500' },
  { hex: '#f59e0b', label: 'Honey Gold', bgClass: 'bg-amber-500' },
  { hex: '#fb923c', label: 'Coral Peach', bgClass: 'bg-orange-400' },
  { hex: '#14b8a6', label: 'Sky Teal', bgClass: 'bg-teal-500' }
];

export const PETS = {
  puppy: {
    id: 'puppy',
    name: 'Cozy Puppy',
    emoji: '🐶',
    defaultName: 'Biscuit',
    unlockLevel: 8,
    cost: 400,
    bubble: 'Woof! ❤️'
  },
  kitten: {
    id: 'kitten',
    name: 'Cozy Kitten',
    emoji: '🐱',
    defaultName: 'Mochi',
    unlockLevel: 8,
    cost: 400,
    bubble: 'Meow! ❤️'
  }
};

export const HATS = [
  { id: 'straw', label: '👒 Straw Hat', unlockLevel: 1 },
  { id: 'bow', label: '🎀 Ribbon', unlockLevel: 1 },
  { id: 'cap', label: '🧢 Cap', unlockLevel: 1 },
  { id: 'flower_crown', label: '🌸 Flower Crown', unlockLevel: 3 },
  { id: 'chef', label: '👨‍🍳 Chef Hat', unlockLevel: 6 },
  { id: 'heart_crown', label: '👑 Heart Crown', unlockLevel: 1, unlockMilestone: 'sweethearts_10' },
  { id: 'pet_ears', label: '🐾 Cozy Ears', unlockLevel: 1, unlockMilestone: 'pet_parents' }
];

export const EMOTES = ['❤️', '👋', '✨', '😂', '😍', '🥳', '😘', '🤗'];

export const EMOTE_WHEEL = [
  { emoji: '❤️', label: 'Love', anim: null, particleColor: 0xf43f5e },
  { emoji: '👋', label: 'Wave', anim: 'wave', particleColor: 0xfbbf24 },
  { emoji: '😊', label: 'Blush', anim: null, particleColor: 0xfb7185 },
  { emoji: '✨', label: 'Sparkle', anim: null, particleColor: 0xfde047 },
  { emoji: '💃', label: 'Dance', anim: 'dance', particleColor: 0xc084fc },
  { emoji: '😂', label: 'Laugh', anim: null, particleColor: 0x38bdf8 },
  { emoji: '😴', label: 'Sleepy', anim: 'sleepy', particleColor: 0x93c5fd },
  { emoji: '😘', label: 'Kiss', anim: null, particleColor: 0xf43f5e },
  { emoji: '🥳', label: 'Party', anim: 'dance', particleColor: 0xf59e0b },
  { emoji: '🤗', label: 'Hug', anim: 'hug', particleColor: 0xf43f5e }
];

export const COUPLE_TIERS = [
  { minHearts: 0, title: 'Budding Sprouts', emoji: '🌱' },
  { minHearts: 10, title: 'Sweetheart Farmers', emoji: '💕' },
  { minHearts: 25, title: 'Cozy Soulmates', emoji: '💞' },
  { minHearts: 50, title: 'Forever Homestead', emoji: '🏡' },
  { minHearts: 100, title: 'Eternal Meadow', emoji: '👑' }
];

export const MILESTONES = {
  first_harvest: {
    id: 'first_harvest',
    title: 'First Harvest',
    emoji: '🌱',
    desc: 'Harvest your very first crop on the farm.',
    target: 1,
    rewardCoins: 25,
    rewardHearts: 2
  },
  cozy_hug: {
    id: 'cozy_hug',
    title: 'First Embrace',
    emoji: '🤗',
    desc: 'Share your first Hug or Hold Hands together.',
    target: 1,
    rewardCoins: 0,
    rewardHearts: 2
  },
  sweethearts_10: {
    id: 'sweethearts_10',
    title: 'Sweethearts',
    emoji: '💕',
    desc: 'Reach 10 Love Hearts together. Unlocks Heart Crown!',
    target: 10,
    rewardCoins: 50,
    rewardHearts: 0,
    unlockHat: 'heart_crown'
  },
  master_planters: {
    id: 'master_planters',
    title: 'Green Thumbs',
    emoji: '🌾',
    desc: 'Harvest 25 crops together.',
    target: 25,
    rewardCoins: 100,
    rewardHearts: 3
  },
  first_catch: {
    id: 'first_catch',
    title: 'Gone Fishing',
    emoji: '🎣',
    desc: 'Reel in your first fish from the pond dock.',
    target: 1,
    rewardCoins: 40,
    rewardHearts: 2
  },
  heartfish_catch: {
    id: 'heartfish_catch',
    title: 'Sunset Catch',
    emoji: '💖',
    desc: 'Catch a rare Sunset Heartfish together.',
    target: 1,
    rewardCoins: 150,
    rewardHearts: 5
  },
  pet_parents: {
    id: 'pet_parents',
    title: 'Pet Parents',
    emoji: '🐾',
    desc: 'Adopt a Puppy or Kitten (Lv 8). Unlocks Cozy Ears!',
    target: 1,
    rewardCoins: 0,
    rewardHearts: 5,
    unlockHat: 'pet_ears'
  },
  love_devotion: {
    id: 'love_devotion',
    title: 'Devoted Couple',
    emoji: '💞',
    desc: 'Reach 50 Love Hearts or share 25 Hugs.',
    target: 50,
    rewardCoins: 250,
    rewardHearts: 10
  }
};

export const PRESET_CHATS = [
  { text: 'I love you ❤️', classes: 'bg-rose-100 text-rose-800' },
  { text: 'Water this! 💧', classes: 'bg-sky-100 text-sky-800' },
  { text: 'Harvest time! 🌾', classes: 'bg-emerald-100 text-emerald-800' },
  { text: 'Come here! 👋', classes: 'bg-amber-100 text-amber-800' }
];

export const RANDOM_CODE_WORDS = ['LOVE', 'COZY', 'ROSE', 'STAR', 'HOME', 'MOON'];

// Reserved registries for Phases 4–6 (see docs/ROADMAP.md)
export const RECIPES = {};
export const DECOR = {};
