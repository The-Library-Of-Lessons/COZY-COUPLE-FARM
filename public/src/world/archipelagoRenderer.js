import * as THREE from 'three';
import { HOUSE_POS, POND_POS, SELL_BIN_POS } from '../config/constants.js';
import { getSeasonConfig } from '../config/seasons.js';
import { BRIDGE_ARCH_HEIGHT } from '../core/archipelago.js';
import { AppState } from '../core/store.js';
import { createTextSprite, getSharedGeometry, getSharedMaterial } from './assetCache.js';
import { disposeSceneChild, getScene } from './sceneManager.js';
import {
  getCobblePathTexture,
  getGrassTexture,
  getPlasterWallTexture,
  getRoofShinglesTexture,
  getTreeBarkTexture,
  getWaterCausticsTexture,
  getWoodPlanksTexture
} from './textureFactory.js';

let archipelagoRoot = null;
const seasonalFoamRings = [];
const seasonalTrees = [];
const bridgeLanterns = [];
const seasonalWinMats = [];
const seasonalPondTextures = [];

function buildSeasonalHouse(season) {
  const h = new THREE.Group();
  const plasterTex = getPlasterWallTexture();
  const shingleTex = getRoofShinglesTexture(season.roofColor);
  const woodTex = getWoodPlanksTexture(0x8c5224, 0x5c3210);

  const stoneMat = getSharedMaterial('arch_stone', () => new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92 }));
  const wallMat = getSharedMaterial('arch_plaster', () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: plasterTex, roughness: 0.88 }));
  const timberMat = getSharedMaterial('arch_timber', () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodTex, roughness: 0.82 }));
  const roofMat = getSharedMaterial(
    `arch_roof_${season.id}`,
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: shingleTex, roughness: 0.78 })
  );
  const trimMat = getSharedMaterial('arch_trim', () => new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));

  const foundation = new THREE.Mesh(
    getSharedGeometry('arch_house_found', () => new THREE.BoxGeometry(4.15, 0.36, 3.55)),
    stoneMat
  );
  foundation.position.y = 0.18;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  h.add(foundation);

  const walls = new THREE.Mesh(
    getSharedGeometry('arch_house_walls', () => new THREE.BoxGeometry(3.85, 2.35, 3.25)),
    wallMat
  );
  walls.position.y = 1.52;
  walls.castShadow = true;
  walls.receiveShadow = true;
  h.add(walls);

  const beamGeo = getSharedGeometry('arch_house_beam', () => new THREE.BoxGeometry(0.18, 2.42, 0.18));
  [
    [-1.92, -1.62],
    [1.92, -1.62],
    [-1.92, 1.62],
    [1.92, 1.62]
  ].forEach(([bx, bz]) => {
    const beam = new THREE.Mesh(beamGeo, timberMat);
    beam.position.set(bx, 1.52, bz);
    beam.castShadow = true;
    h.add(beam);
  });

  const roof = new THREE.Mesh(
    getSharedGeometry('arch_house_roof', () => new THREE.ConeGeometry(3.35, 1.95, 4)),
    roofMat
  );
  roof.position.y = 3.62;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  h.add(roof);

  if (season.snowCap) {
    const snowMat = getSharedMaterial('arch_snow_trim', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
    const snowRoof = new THREE.Mesh(
      getSharedGeometry('arch_house_snow', () => new THREE.ConeGeometry(3.1, 0.65, 4)),
      snowMat
    );
    snowRoof.position.y = 4.35;
    snowRoof.rotation.y = Math.PI / 4;
    h.add(snowRoof);
  }

  const eave = new THREE.Mesh(
    getSharedGeometry('arch_house_eave', () => new THREE.BoxGeometry(4.35, 0.14, 3.75)),
    trimMat
  );
  eave.position.y = 2.74;
  h.add(eave);

  const chimneyMat = getSharedMaterial('arch_chimney', () => new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 }));
  const chimney = new THREE.Mesh(
    getSharedGeometry('arch_house_chimney', () => new THREE.BoxGeometry(0.58, 1.45, 0.58)),
    chimneyMat
  );
  chimney.position.set(1.15, 3.72, -0.42);
  chimney.castShadow = true;
  h.add(chimney);

  const chimneyCap = new THREE.Mesh(
    getSharedGeometry('arch_house_ccap', () => new THREE.BoxGeometry(0.72, 0.14, 0.72)),
    stoneMat
  );
  chimneyCap.position.set(1.15, 4.46, -0.42);
  h.add(chimneyCap);

  const porchDeck = new THREE.Mesh(
    getSharedGeometry('arch_porch_deck', () => new THREE.BoxGeometry(2.1, 0.24, 1.05)),
    timberMat
  );
  porchDeck.position.set(0, 0.12, 2.08);
  porchDeck.receiveShadow = true;
  h.add(porchDeck);

  const porchRoof = new THREE.Mesh(
    getSharedGeometry('arch_porch_roof', () => new THREE.BoxGeometry(2.25, 0.16, 1.25)),
    roofMat
  );
  porchRoof.position.set(0, 2.28, 2.15);
  porchRoof.rotation.x = 0.22;
  porchRoof.castShadow = true;
  h.add(porchRoof);

  const postGeo = getSharedGeometry('arch_porch_post', () => new THREE.CylinderGeometry(0.08, 0.1, 2.0, 8));
  [-0.92, 0.92].forEach((px) => {
    const post = new THREE.Mesh(postGeo, trimMat);
    post.position.set(px, 1.2, 2.5);
    post.castShadow = true;
    h.add(post);
  });

  const door = new THREE.Mesh(
    getSharedGeometry('arch_house_door', () => new THREE.BoxGeometry(0.88, 1.48, 0.14)),
    timberMat
  );
  door.position.set(0, 0.98, 1.64);
  h.add(door);

  const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  seasonalWinMats.push(winMat);
  const frameGeo = getSharedGeometry('arch_win_frame', () => new THREE.BoxGeometry(0.82, 0.82, 0.12));
  const winGeo = getSharedGeometry('arch_win_pane', () => new THREE.BoxGeometry(0.66, 0.66, 0.14));
  const boxGeo = getSharedGeometry('arch_win_box', () => new THREE.BoxGeometry(0.88, 0.22, 0.26));

  [-1.22, 1.22].forEach((wx) => {
    const frame = new THREE.Mesh(frameGeo, timberMat);
    frame.position.set(wx, 1.56, 1.63);
    const win = new THREE.Mesh(winGeo, winMat);
    win.position.set(wx, 1.56, 1.64);
    const box = new THREE.Mesh(boxGeo, timberMat);
    box.position.set(wx, 1.06, 1.74);
    h.add(frame, win, box);
  });

  const badge = createTextSprite(`${season.icon} ${season.name}`, '#fffbeb', '#78350f');
  badge.position.set(0, 5.15, 0);
  h.add(badge);

  h.position.set(HOUSE_POS.x, 0, HOUSE_POS.z);
  return h;
}

function buildSeasonalSellBin(season) {
  const g = new THREE.Group();
  const woodMat = getSharedMaterial(
    'arch_stall_wood',
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: getWoodPlanksTexture(0xb46d32, 0x6b3a14), roughness: 0.84 })
  );
  const topMat = getSharedMaterial('arch_stall_top', () => new THREE.MeshStandardMaterial({ color: 0xe7c697, roughness: 0.8 }));

  const counter = new THREE.Mesh(
    getSharedGeometry('arch_stall_counter', () => new THREE.BoxGeometry(1.75, 0.92, 1.15)),
    woodMat
  );
  counter.position.y = 0.46;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const counterTop = new THREE.Mesh(
    getSharedGeometry('arch_stall_ctop', () => new THREE.BoxGeometry(1.9, 0.14, 1.28)),
    topMat
  );
  counterTop.position.y = 0.96;
  counterTop.castShadow = true;
  g.add(counterTop);

  const postGeo = getSharedGeometry('arch_stall_post', () => new THREE.CylinderGeometry(0.06, 0.07, 2.15, 7));
  [
    [-0.82, -0.52],
    [0.82, -0.52],
    [-0.82, 0.52],
    [0.82, 0.52]
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 1.1, pz);
    post.castShadow = true;
    g.add(post);
  });

  const matA = getSharedMaterial(`arch_awnA_${season.id}`, () => new THREE.MeshStandardMaterial({ color: season.awningA, roughness: 0.72 }));
  const matB = getSharedMaterial(`arch_awnB_${season.id}`, () => new THREE.MeshStandardMaterial({ color: season.awningB, roughness: 0.72 }));
  const stripeGeo = getSharedGeometry('arch_stall_stripe', () => new THREE.BoxGeometry(0.41, 0.12, 1.48));
  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(stripeGeo, i % 2 === 0 ? matA : matB);
    stripe.position.set(-0.82 + i * 0.41, 2.18, 0.06);
    stripe.rotation.x = 0.22;
    stripe.castShadow = true;
    g.add(stripe);
  }

  g.position.set(SELL_BIN_POS.x, 0, SELL_BIN_POS.z);
  return g;
}

function buildSeasonalPond(season) {
  const g = new THREE.Group();
  const stoneMat = getSharedMaterial('arch_pond_stone', () => new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 }));
  const mossMat = getSharedMaterial('arch_pond_moss', () => new THREE.MeshStandardMaterial({ color: 0x6b8e6b, roughness: 0.9 }));

  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    if (Math.cos(ang) < -0.78) continue;
    const stone = new THREE.Mesh(
      getSharedGeometry('arch_pond_rock', () => new THREE.DodecahedronGeometry(0.3, 0)),
      i % 3 === 0 ? mossMat : stoneMat
    );
    stone.scale.set(1.2, 0.65, 1.0);
    stone.position.set(Math.cos(ang) * 2.65, 0.1, Math.sin(ang) * 2.65);
    stone.rotation.y = ang;
    stone.castShadow = true;
    g.add(stone);
  }

  const pondTex = getWaterCausticsTexture().clone();
  pondTex.wrapS = THREE.RepeatWrapping;
  pondTex.wrapT = THREE.RepeatWrapping;
  pondTex.repeat.set(2.2, 2.2);
  pondTex.needsUpdate = true;
  seasonalPondTextures.push(pondTex);

  const water = new THREE.Mesh(
    getSharedGeometry('arch_pond_water', () => new THREE.CylinderGeometry(2.6, 2.6, 0.14, 28)),
    new THREE.MeshStandardMaterial({
      color: season.pondColor,
      map: pondTex,
      roughness: season.snowCap ? 0.12 : 0.24,
      metalness: season.snowCap ? 0.2 : 0.08
    })
  );
  water.position.y = 0.04;
  water.receiveShadow = true;
  g.add(water);

  const dockMat = getSharedMaterial(
    'arch_dock_wood',
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: getWoodPlanksTexture(0xa16207, 0x6b3a14), roughness: 0.85 })
  );
  const dock = new THREE.Mesh(
    getSharedGeometry('arch_pond_dock', () => new THREE.BoxGeometry(1.55, 0.18, 1.65)),
    dockMat
  );
  dock.position.set(-2.35, 0.18, 0);
  dock.castShadow = true;
  g.add(dock);

  const padMat = getSharedMaterial(
    `arch_pad_${season.id}`,
    () => new THREE.MeshStandardMaterial({ color: season.id === 'fall' ? 0xd97706 : season.snowCap ? 0xe0f2fe : 0x22c55e, roughness: 0.75 })
  );
  const padGeo = getSharedGeometry('arch_pond_pad', () => new THREE.CylinderGeometry(0.38, 0.38, 0.04, 12));
  [
    [0.7, 0.65],
    [-0.45, -1.05],
    [1.15, -0.55]
  ].forEach(([lx, lz]) => {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(lx, 0.13, lz);
    g.add(pad);
  });

  g.position.set(POND_POS.x, 0, POND_POS.z);
  return g;
}

function buildSeasonalIsland(isl) {
  const season = getSeasonConfig(isl.seasonId);
  const group = new THREE.Group();
  group.position.set(isl.cx, 0, isl.cz);

  // 1. Meadow / seasonal ground top
  const ground = new THREE.Mesh(
    getSharedGeometry('arch_isl_ground', () => new THREE.CylinderGeometry(17.9, 18.2, 0.5, 40)),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getGrassTexture(season.grass),
      roughness: season.snowCap ? 0.86 : 0.92,
      metalness: 0.0
    })
  );
  ground.position.y = -0.25;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Beach / frost rim & cliff strata
  const beach = new THREE.Mesh(
    getSharedGeometry('arch_isl_beach', () => new THREE.CylinderGeometry(18.6, 19.6, 0.55, 40)),
    getSharedMaterial(`arch_beach_${season.id}`, () => new THREE.MeshStandardMaterial({ color: season.beach, roughness: 0.95 }))
  );
  beach.position.y = -0.6;
  beach.receiveShadow = true;
  group.add(beach);

  const cliff = new THREE.Mesh(
    getSharedGeometry('arch_isl_cliff', () => new THREE.CylinderGeometry(19.5, 21.0, 1.0, 32)),
    getSharedMaterial(`arch_cliff_${season.id}`, () => new THREE.MeshStandardMaterial({ color: season.cliff, roughness: 0.96 }))
  );
  cliff.position.y = -1.2;
  group.add(cliff);

  // Shoreline foam ring
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.52
  });
  const foam = new THREE.Mesh(
    getSharedGeometry('arch_isl_foam', () => new THREE.RingGeometry(19.2, 20.4, 40)),
    foamMat
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = -1.14;
  group.add(foam);
  seasonalFoamRings.push(foam);

  // 3. Cobblestone garden paths with timber trim
  const pathMat = getSharedMaterial(
    'arch_cobble_path',
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: getCobblePathTexture(), roughness: 0.88 })
  );
  const borderMat = getSharedMaterial(
    'arch_path_border',
    () => new THREE.MeshStandardMaterial({ color: 0xb4743b, map: getWoodPlanksTexture(0xa86934, 0x6b3d16), roughness: 0.85 })
  );

  const path1 = new THREE.Mesh(
    getSharedGeometry('arch_path1', () => new THREE.BoxGeometry(2.1, 0.07, 9.6)),
    pathMat
  );
  path1.position.set(4.1, 0.02, -0.5);
  path1.receiveShadow = true;
  group.add(path1);

  const curbGeo = getSharedGeometry('arch_path_curb', () => new THREE.BoxGeometry(0.14, 0.1, 9.6));
  [-1.08, 1.08].forEach((ox) => {
    const curb = new THREE.Mesh(curbGeo, borderMat);
    curb.position.set(4.1 + ox, 0.04, -0.5);
    curb.receiveShadow = true;
    group.add(curb);
  });

  const path2 = new THREE.Mesh(
    getSharedGeometry('arch_path2', () => new THREE.BoxGeometry(10.6, 0.07, 1.9)),
    pathMat
  );
  path2.position.set(-0.2, 0.02, -4.4);
  path2.receiveShadow = true;
  group.add(path2);

  // 4. Perimeter seasonal trees
  const trunkGeo = getSharedGeometry('arch_tree_trunk', () => new THREE.CylinderGeometry(0.2, 0.38, 1.6, 8));
  const trunkMat = getSharedMaterial(
    'arch_tree_bark',
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: getTreeBarkTexture(), roughness: 0.9 })
  );
  const leafMats = season.foliage.map((col, idx) =>
    getSharedMaterial(`arch_leaf_${season.id}_${idx}`, () => new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 }))
  );

  const treeSpots = [
    [-10.5, -6.2, 1.15],
    [-11.4, 1.2, 1.0],
    [-9.2, 7.6, 1.2],
    [2.2, -9.8, 1.1],
    [9.5, -7.2, 1.25],
    [11.2, -0.8, 1.0],
    [9.2, 8.2, 1.1]
  ];
  const puffs = [
    [0, 2.25, 0, 1.12],
    [-0.55, 1.95, 0.32, 0.82],
    [0.55, 2.02, -0.28, 0.85],
    [0.18, 2.68, 0.2, 0.72]
  ];
  treeSpots.forEach(([tx, tz, s], tIdx) => {
    const tg = new THREE.Group();
    const swayGroup = new THREE.Group();
    tg.add(swayGroup);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.8;
    trunk.castShadow = true;
    swayGroup.add(trunk);

    puffs.forEach(([px, py, pz, rad], i) => {
      const leaf = new THREE.Mesh(
        getSharedGeometry(`arch_leaf_ico_${rad}`, () => new THREE.IcosahedronGeometry(rad, 1)),
        leafMats[i % leafMats.length]
      );
      leaf.position.set(px, py, pz);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      swayGroup.add(leaf);
    });
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(s);
    group.add(tg);
    seasonalTrees.push({ swayGroup, phase: tIdx * 0.9 + isl.cx * 0.1 });
  });

  // 5. Storybook picket fence along north border
  const fenceMat = getSharedMaterial(
    `arch_fence_${season.id}`,
    () => new THREE.MeshStandardMaterial({ color: season.fenceColor, roughness: 0.8 })
  );
  const postCapMat = getSharedMaterial('arch_fence_cap', () => new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 }));
  const postGeo = getSharedGeometry('arch_fence_post', () => new THREE.BoxGeometry(0.18, 0.95, 0.18));
  const capGeo = getSharedGeometry('arch_fence_cap_geo', () => new THREE.ConeGeometry(0.15, 0.16, 4));
  for (let x = -9; x <= 8; x += 1.4) {
    if (x > -7.2 && x < -3.2) continue;
    const post = new THREE.Mesh(postGeo, fenceMat);
    post.position.set(x, 0.47, -9.2);
    post.castShadow = true;
    const cap = new THREE.Mesh(capGeo, postCapMat);
    cap.position.set(x, 1.0, -9.2);
    cap.rotation.y = Math.PI / 4;
    group.add(post, cap);
  }
  const railTop = new THREE.Mesh(
    getSharedGeometry('arch_fence_rail', () => new THREE.BoxGeometry(17.5, 0.12, 0.08)),
    fenceMat
  );
  railTop.position.set(-0.5, 0.66, -9.2);
  group.add(railTop);

  // 6. Seasonal wildflower clusters
  const stemGeo = getSharedGeometry('arch_flower_stem', () => new THREE.CylinderGeometry(0.025, 0.03, 0.22, 5));
  const flowerGeo = getSharedGeometry('arch_flower_head', () => new THREE.SphereGeometry(0.15, 7, 7));
  const stemMat = getSharedMaterial('arch_flower_stem_mat', () => new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
  const flowerMats = season.flowers.map((c, idx) =>
    getSharedMaterial(`arch_flower_${season.id}_${idx}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }))
  );
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const rad = 10.2 + (i % 4) * 1.45;
    const fg = new THREE.Group();
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.11;
    const f = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
    f.scale.set(1.1, 0.65, 1.1);
    f.position.y = 0.22;
    fg.add(stem, f);
    fg.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    group.add(fg);
  }

  // 7. Seasonal landmarks (Cottage, Market Stall, Pond)
  group.add(buildSeasonalHouse(season));
  group.add(buildSeasonalSellBin(season));
  group.add(buildSeasonalPond(season));

  return group;
}

function buildBridge(bridge) {
  const season = getSeasonConfig(bridge.seasonId);
  const group = new THREE.Group();
  const midX = (bridge.sx + bridge.ex) * 0.5;
  const midZ = (bridge.sz + bridge.ez) * 0.5;
  group.position.set(midX, 0, midZ);
  group.rotation.y = bridge.angle;

  const plankMat = getSharedMaterial(
    'arch_bridge_plank',
    () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: getWoodPlanksTexture(0xa8642d, 0x5c3210), roughness: 0.84 })
  );
  const railMat = getSharedMaterial(
    'arch_bridge_rail',
    () => new THREE.MeshStandardMaterial({ color: 0x7c3f14, roughness: 0.86 })
  );
  const postMat = getSharedMaterial(
    'arch_bridge_post',
    () => new THREE.MeshStandardMaterial({ color: 0x5c2e0e, roughness: 0.88 })
  );
  const capMat = getSharedMaterial(
    'arch_bridge_cap',
    () => new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.3 })
  );

  const length = bridge.length;
  const width = bridge.halfWidth * 2;
  const segments = 16;
  const segLen = length / segments;
  const plankGeo = new THREE.BoxGeometry(width, 0.16, segLen * 0.94);

  for (let i = 0; i < segments; i++) {
    const t = (i + 0.5) / segments;
    const zLocal = (t - 0.5) * length;
    const yLocal = Math.sin(t * Math.PI) * BRIDGE_ARCH_HEIGHT - 0.04;
    const slope = Math.cos(t * Math.PI) * (BRIDGE_ARCH_HEIGHT * Math.PI / length);
    const plank = new THREE.Mesh(plankGeo, plankMat);
    plank.position.set(0, yLocal, zLocal);
    plank.rotation.x = -Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Side timber handrails & vertical posts
  const postCount = 6;
  const railGeo = new THREE.BoxGeometry(0.14, 0.12, segLen * (segments / (postCount - 1)) * 1.03);
  const postGeo = getSharedGeometry('arch_bridge_post_geo', () => new THREE.BoxGeometry(0.18, 0.95, 0.18));

  [-bridge.halfWidth, bridge.halfWidth].forEach((sideX) => {
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const zLocal = (t - 0.5) * length;
      const yLocal = Math.sin(t * Math.PI) * BRIDGE_ARCH_HEIGHT;
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(sideX, yLocal + 0.42, zLocal);
      post.castShadow = true;
      group.add(post);

      if (i < postCount - 1) {
        const tNext = (i + 1) / (postCount - 1);
        const zNext = (tNext - 0.5) * length;
        const yNext = Math.sin(tNext * Math.PI) * BRIDGE_ARCH_HEIGHT;
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(sideX, (yLocal + yNext) * 0.5 + 0.78, (zLocal + zNext) * 0.5);
        rail.rotation.x = -Math.atan2(yNext - yLocal, zNext - zLocal);
        rail.castShadow = true;
        group.add(rail);
      }
    }
  });

  // Entrance lantern posts at Home & Island ends
  const bulbGeo = getSharedGeometry('arch_bridge_bulb', () => new THREE.SphereGeometry(0.16, 8, 8));
  const lanternCapGeo = getSharedGeometry('arch_bridge_lcap', () => new THREE.ConeGeometry(0.24, 0.18, 6));
  const endOffsets = [
    [-bridge.halfWidth, -length * 0.5],
    [bridge.halfWidth, -length * 0.5],
    [-bridge.halfWidth, length * 0.5],
    [bridge.halfWidth, length * 0.5]
  ];
  endOffsets.forEach(([lx, lz]) => {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(lx, 1.05, lz);
    const cap = new THREE.Mesh(lanternCapGeo, capMat);
    cap.position.set(lx, 1.22, lz);
    group.add(bulb, cap);
    bridgeLanterns.push(bulbMat);
  });

  // Home-side signpost sprite pointing toward the seasonal island
  const sign = createTextSprite(`${season.icon} ${season.name}`, '#fffbeb', '#78350f');
  sign.position.set(0, 1.85, -length * 0.5 + 0.5);
  group.add(sign);

  return group;
}

export function buildArchipelago(archipelago) {
  const scene = getScene();
  if (!scene || !archipelago) return;

  if (archipelagoRoot) {
    disposeSceneChild(archipelagoRoot);
    archipelagoRoot = null;
  }
  seasonalFoamRings.length = 0;
  seasonalTrees.length = 0;
  bridgeLanterns.length = 0;
  seasonalWinMats.length = 0;
  seasonalPondTextures.forEach((tex) => tex.dispose());
  seasonalPondTextures.length = 0;

  archipelagoRoot = new THREE.Group();

  (archipelago.islands || []).forEach((isl) => {
    if (isl.id === 'home') return;
    archipelagoRoot.add(buildSeasonalIsland(isl));
  });

  (archipelago.bridges || []).forEach((bridge) => {
    archipelagoRoot.add(buildBridge(bridge));
  });

  scene.add(archipelagoRoot);
}

export function updateArchipelagoAnimation(t) {
  if (!archipelagoRoot) return;

  const showWaves = AppState.qualityId !== 'lite';
  seasonalFoamRings.forEach((foam, idx) => {
    foam.visible = showWaves;
    if (showWaves) {
      const pulse = 1 + Math.sin(t * 2.1 + idx) * 0.012;
      foam.scale.set(pulse, pulse, 1);
      foam.material.opacity = 0.4 + Math.sin(t * 2.1 + idx) * 0.15;
    }
  });

  seasonalTrees.forEach((tr) => {
    tr.swayGroup.rotation.z = Math.sin(t * 1.4 + tr.phase) * 0.028;
  });

  seasonalPondTextures.forEach((tex) => {
    if (showWaves) {
      tex.offset.x = (t * 0.025) % 1;
      tex.offset.y = (t * 0.016) % 1;
    }
  });

  const nightFactor = AppState.atmosphere?.nightFactor || 0;
  const glow = Math.max(0, Math.min(1, (nightFactor - 0.25) / 0.75));
  const lanternHex = glow > 0.2 ? 0xffd166 : 0xfef3c7;
  bridgeLanterns.forEach((mat) => mat.color.setHex(lanternHex));
  const winHex = glow > 0.2 ? 0xffe566 : 0xfef08a;
  seasonalWinMats.forEach((mat) => mat.color.setHex(winHex));
}
