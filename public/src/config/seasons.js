export const SEASON_ORDER = ['spring', 'summer', 'fall', 'winter'];

export const ISLAND_SEASONS = {
  home: {
    id: 'home',
    name: 'Home Island',
    icon: '🏡',
    minimapColor: '#4ca638',
    minimapBorder: '#2f6f23'
  },
  spring: {
    id: 'spring',
    name: 'Spring Island',
    icon: '🌸',
    grass: 0x62be5b,
    beach: 0xf6dfad,
    cliff: 0xb68a5c,
    foliage: [0xf9a8d4, 0xf472b6, 0x4ade80],
    roofColor: 0xe87996,
    awningA: 0xf472b6,
    awningB: 0xfff7ed,
    pondColor: 0x38bdf8,
    flowers: [0xf472b6, 0xfde047, 0xffffff, 0xc084fc],
    fenceColor: 0xfff8f0,
    minimapColor: '#f472b6',
    minimapBorder: '#be185d'
  },
  summer: {
    id: 'summer',
    name: 'Summer Island',
    icon: '☀️',
    grass: 0x45ad32,
    beach: 0xfde08d,
    cliff: 0xc28a4b,
    foliage: [0x22c55e, 0x16a34a, 0x84cc16],
    roofColor: 0xea580c,
    awningA: 0x0ea5e9,
    awningB: 0xfef3c7,
    pondColor: 0x06b6d4,
    flowers: [0xfacc15, 0xf97316, 0xf43f5e, 0x38bdf8],
    fenceColor: 0xfffbeb,
    minimapColor: '#eab308',
    minimapBorder: '#a16207'
  },
  fall: {
    id: 'fall',
    name: 'Fall Island',
    icon: '🍁',
    grass: 0xb5953c,
    beach: 0xe8c488,
    cliff: 0x9a6338,
    foliage: [0xea580c, 0xd97706, 0xdc2626],
    roofColor: 0x9a3412,
    awningA: 0xd97706,
    awningB: 0xfef3c7,
    pondColor: 0x2563eb,
    flowers: [0xf97316, 0xfacc15, 0xdc2626, 0xfde68a],
    fenceColor: 0xfef3c7,
    minimapColor: '#ea580c',
    minimapBorder: '#9a3412'
  },
  winter: {
    id: 'winter',
    name: 'Winter Island',
    icon: '❄️',
    grass: 0xe8f4fb,
    beach: 0xcbe5f5,
    cliff: 0x7a90a6,
    foliage: [0x93c5fd, 0xdbeafe, 0x475569],
    roofColor: 0x3b82f6,
    awningA: 0x38bdf8,
    awningB: 0xf8fafc,
    pondColor: 0xbae6fd,
    flowers: [0x93c5fd, 0xffffff, 0x67e8f9, 0xc4b5fd],
    fenceColor: 0xe2e8f0,
    snowCap: true,
    minimapColor: '#60a5fa',
    minimapBorder: '#1d4ed8'
  }
};

export function getSeasonConfig(seasonId) {
  return ISLAND_SEASONS[seasonId] || ISLAND_SEASONS.home;
}
