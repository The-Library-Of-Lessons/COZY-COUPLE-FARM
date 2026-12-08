export const DEFAULT_THEME_ID = 'meadow';

export const THEME_ORDER = ['meadow', 'sakura', 'sunset'];

export const THEMES = {
  meadow: {
    id: 'meadow',
    name: 'Meadow',
    icon: '☀️',
    sky: 0x9be2ff,
    skyZenith: 0x4fb8f5,
    skyHorizon: 0xc6f0ff,
    fog: 0xaee6ff,
    hemiSky: 0xfffbeb,
    hemiGround: 0x5c9b22,
    hemiIntensity: 0.85,
    sunColor: 0xfff5d6,
    sunIntensity: 1.15,
    grass: 0x6ec953,
    beach: 0xf3d79e,
    cliff: 0xb88b58,
    ocean: 0x1d9bf0,
    waterDeep: 0x0e74bc,
    waterShallow: 0x38bdf8,
    foliage: [0x22c55e, 0x16a34a, 0x4ade80],
    foliageHighlight: 0x86efac
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    icon: '🌸',
    sky: 0xffd6e7,
    skyZenith: 0xf48fb1,
    skyHorizon: 0xffe4ef,
    fog: 0xffdceb,
    hemiSky: 0xfff1f2,
    hemiGround: 0x67b86e,
    hemiIntensity: 0.9,
    sunColor: 0xffe4e6,
    sunIntensity: 1.05,
    grass: 0x7bd36f,
    beach: 0xf6dfc2,
    cliff: 0xc2937b,
    ocean: 0x3b82f6,
    waterDeep: 0x1d4ed8,
    waterShallow: 0x60a5fa,
    foliage: [0xf9a8d4, 0xf472b6, 0xfbcfe8],
    foliageHighlight: 0xfdf2f8
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset',
    icon: '🌅',
    sky: 0xffb07c,
    skyZenith: 0xeb6a38,
    skyHorizon: 0xfde68a,
    fog: 0xffbe88,
    hemiSky: 0xfde68a,
    hemiGround: 0x4d7c0f,
    hemiIntensity: 0.8,
    sunColor: 0xffcf96,
    sunIntensity: 1.25,
    grass: 0x6eb34f,
    beach: 0xf0c987,
    cliff: 0x9c6c46,
    ocean: 0x2563eb,
    waterDeep: 0x1e3a8a,
    waterShallow: 0xf59e0b,
    foliage: [0x4ade80, 0x65a30d, 0xf59e0b],
    foliageHighlight: 0xfde047
  }
};

export function getTheme(themeId) {
  return THEMES[themeId] || THEMES[DEFAULT_THEME_ID];
}
