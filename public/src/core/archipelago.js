import { getSeasonConfig, SEASON_ORDER } from '../config/seasons.js';

export const ISLAND_VISUAL_RADIUS = 18.0;
export const ISLAND_WALK_RADIUS = 16.0;
export const BRIDGE_HALF_WIDTH = 1.75;
export const BRIDGE_ARCH_HEIGHT = 0.55;

function hashSeed(input) {
  const str = String(input || 'LOVE').trim().toUpperCase() || 'LOVE';
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates a deterministic 5-island archipelago (Home + 4 random seasonal islands)
 * and 4 hub-and-spoke bridges radiating from Home Island.
 * Both co-op partners get identical coordinates for the same farmCode.
 */
export function generateArchipelago(farmCode = 'LOVE') {
  const seed = hashSeed(farmCode);
  const rng = createRng(seed);

  const homeCfg = getSeasonConfig('home');
  const islands = [
    {
      id: 'home',
      seasonId: 'home',
      name: homeCfg.name,
      icon: homeCfg.icon,
      cx: 0,
      cz: 0,
      radius: ISLAND_VISUAL_RADIUS,
      walkRadius: ISLAND_WALK_RADIUS
    }
  ];

  const seasons = [...SEASON_ORDER];
  for (let i = seasons.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [seasons[i], seasons[j]] = [seasons[j], seasons[i]];
  }

  const baseOffset = rng() * Math.PI * 0.5;
  const bridges = [];

  for (let i = 0; i < seasons.length; i++) {
    const seasonId = seasons[i];
    const cfg = getSeasonConfig(seasonId);
    const angle = baseOffset + i * (Math.PI / 2) + (rng() - 0.5) * 0.42;
    const distance = 47 + rng() * 9;
    const cx = Math.round(Math.cos(angle) * distance * 10) / 10;
    const cz = Math.round(Math.sin(angle) * distance * 10) / 10;

    const isl = {
      id: seasonId,
      seasonId,
      name: cfg.name,
      icon: cfg.icon,
      cx,
      cz,
      radius: ISLAND_VISUAL_RADIUS,
      walkRadius: ISLAND_WALK_RADIUS
    };
    islands.push(isl);

    const dist = Math.hypot(cx, cz) || 1;
    const ux = cx / dist;
    const uz = cz / dist;
    const overlap = ISLAND_WALK_RADIUS - 0.6;
    const sx = ux * overlap;
    const sz = uz * overlap;
    const ex = cx - ux * overlap;
    const ez = cz - uz * overlap;

    bridges.push({
      id: `bridge_${seasonId}`,
      fromId: 'home',
      toId: seasonId,
      toName: cfg.name,
      toIcon: cfg.icon,
      seasonId,
      sx,
      sz,
      ex,
      ez,
      ux,
      uz,
      length: Math.hypot(ex - sx, ez - sz),
      angle: Math.atan2(ex - sx, ez - sz),
      halfWidth: BRIDGE_HALF_WIDTH
    });
  }

  return {
    farmCode: String(farmCode || 'LOVE').trim().toUpperCase() || 'LOVE',
    seed,
    islands,
    bridges
  };
}

function projectOntoBridge(x, z, bridge) {
  const dx = bridge.ex - bridge.sx;
  const dz = bridge.ez - bridge.sz;
  const lenSq = dx * dx + dz * dz || 1;
  const t = ((x - bridge.sx) * dx + (z - bridge.sz) * dz) / lenSq;
  const px = bridge.sx + t * dx;
  const pz = bridge.sz + t * dz;
  // Perpendicular vector (-uz, ux)
  const perp = (x - bridge.sx) * -bridge.uz + (z - bridge.sz) * bridge.ux;
  return { t, px, pz, perp, dist: Math.hypot(x - px, z - pz) };
}

export function isPointWalkable(x, z, archipelago) {
  if (!archipelago || !Array.isArray(archipelago.islands)) return true;

  for (const isl of archipelago.islands) {
    if (Math.hypot(x - isl.cx, z - isl.cz) <= isl.walkRadius) {
      return true;
    }
  }

  for (const bridge of archipelago.bridges || []) {
    const p = projectOntoBridge(x, z, bridge);
    if (p.t >= 0 && p.t <= 1 && Math.abs(p.perp) <= bridge.halfWidth) {
      return true;
    }
  }

  return false;
}

/**
 * Smoothly clamps (x, z) onto the nearest walkable island disc or bridge deck
 * so players slide cleanly along shorelines and bridge railings.
 */
export function clampToArchipelago(x, z, archipelago) {
  if (!archipelago || isPointWalkable(x, z, archipelago)) {
    return { x, z };
  }

  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;

  for (const isl of archipelago.islands) {
    const dx = x - isl.cx;
    const dz = z - isl.cz;
    const d = Math.hypot(dx, dz);
    const scale = d > 1e-6 ? isl.walkRadius / d : 0;
    const cx = d > 1e-6 ? isl.cx + dx * scale : isl.cx + isl.walkRadius;
    const cz = d > 1e-6 ? isl.cz + dz * scale : isl.cz;
    const dSq = (x - cx) * (x - cx) + (z - cz) * (z - cz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }

  for (const bridge of archipelago.bridges || []) {
    const p = projectOntoBridge(x, z, bridge);
    const tc = Math.max(0, Math.min(1, p.t));
    const clampedPerp = Math.max(-bridge.halfWidth, Math.min(bridge.halfWidth, p.perp));
    const bx = bridge.sx + (bridge.ex - bridge.sx) * tc + -bridge.uz * clampedPerp;
    const bz = bridge.sz + (bridge.ez - bridge.sz) * tc + bridge.ux * clampedPerp;
    const dSq = (x - bx) * (x - bx) + (z - bz) * (z - bz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = bx;
      bestZ = bz;
    }
  }

  return { x: bestX, z: bestZ };
}

export function getBridgeElevation(x, z, archipelago) {
  if (!archipelago || !Array.isArray(archipelago.bridges)) return 0;

  let maxElev = 0;
  for (const bridge of archipelago.bridges) {
    const p = projectOntoBridge(x, z, bridge);
    if (p.t >= 0 && p.t <= 1 && Math.abs(p.perp) <= bridge.halfWidth + 0.35) {
      const elev = Math.sin(p.t * Math.PI) * BRIDGE_ARCH_HEIGHT;
      if (elev > maxElev) maxElev = elev;
    }
  }
  return maxElev;
}

export function getIslandAtPosition(x, z, archipelago) {
  if (!archipelago || !Array.isArray(archipelago.islands)) {
    return { id: 'home', name: 'Home Island', icon: '🏡' };
  }

  for (const isl of archipelago.islands) {
    if (Math.hypot(x - isl.cx, z - isl.cz) <= isl.radius + 0.8) {
      return isl;
    }
  }

  for (const bridge of archipelago.bridges || []) {
    const p = projectOntoBridge(x, z, bridge);
    if (p.t >= -0.05 && p.t <= 1.05 && Math.abs(p.perp) <= bridge.halfWidth + 0.8) {
      return {
        id: 'bridge',
        name: `${bridge.toName} Bridge`,
        icon: '🌉'
      };
    }
  }

  return archipelago.islands[0];
}
