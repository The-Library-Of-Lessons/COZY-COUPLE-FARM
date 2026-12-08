import * as THREE from 'three';
import { HOUSE_POS, POND_POS, SELL_BIN_POS } from '../config/constants.js';
import { createTextSprite } from './assetCache.js';
import { getScene } from './sceneManager.js';
import {
  getPlasterWallTexture,
  getRoofShinglesTexture,
  getWaterCausticsTexture,
  getWoodPlanksTexture
} from './textureFactory.js';

const smokePuffs = [];
let fishingBobber = null;
let bobberBite = false;
let houseWinMat = null;
let porchLight = null;
let pondWaterTex = null;
const lampBulbs = [];
const lampLights = [];

export function buildStructures() {
  const scene = getScene();
  if (!scene) return;
  buildStarterHouse(scene);
  buildSellBin(scene);
  buildPond(scene);
  buildLampPosts(scene);
}

function buildStarterHouse(scene) {
  const h = new THREE.Group();
  const plasterTex = getPlasterWallTexture();
  const shingleTex = getRoofShinglesTexture(0xd9483b);
  const woodTex = getWoodPlanksTexture(0x8c5224, 0x5c3210);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: plasterTex, roughness: 0.88 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodTex, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: shingleTex, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });

  // Stone foundation
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.36, 3.55), stoneMat);
  foundation.position.y = 0.18;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  h.add(foundation);

  // Cream plaster cottage walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.35, 3.25), wallMat);
  walls.position.y = 1.52;
  walls.castShadow = true;
  walls.receiveShadow = true;
  h.add(walls);

  // Timber corner beams & horizontal cross-beams
  [
    [-1.92, -1.62],
    [1.92, -1.62],
    [-1.92, 1.62],
    [1.92, 1.62]
  ].forEach(([bx, bz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.42, 0.18), timberMat);
    beam.position.set(bx, 1.52, bz);
    beam.castShadow = true;
    h.add(beam);
  });

  const midBeam = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.14, 3.36), timberMat);
  midBeam.position.y = 2.66;
  h.add(midBeam);

  // Overhanging gabled scalloped-shingle roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.35, 1.95, 4), roofMat);
  roof.position.y = 3.62;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  h.add(roof);

  // Warm cream eave fascia border
  const eave = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.14, 3.75), trimMat);
  eave.position.y = 2.74;
  h.add(eave);

  // Brick chimney + stone cap
  const chimneyMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 });
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.45, 0.58), chimneyMat);
  chimney.position.set(1.15, 3.72, -0.42);
  chimney.castShadow = true;
  h.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), stoneMat);
  chimneyCap.position.set(1.15, 4.46, -0.42);
  h.add(chimneyCap);

  // Covered front porch + steps + posts
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 1.05), timberMat);
  porchDeck.position.set(0, 0.12, 2.08);
  porchDeck.receiveShadow = true;
  h.add(porchDeck);

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 1.25), roofMat);
  porchRoof.position.set(0, 2.28, 2.15);
  porchRoof.rotation.x = 0.22;
  porchRoof.castShadow = true;
  h.add(porchRoof);

  [-0.92, 0.92].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.0, 8), trimMat);
    post.position.set(px, 1.2, 2.5);
    post.castShadow = true;
    h.add(post);
  });

  // Arched planked front door + brass knob
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.48, 0.14), timberMat);
  door.position.set(0, 0.98, 1.64);
  h.add(door);

  const doorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 })
  );
  doorKnob.position.set(0.28, 0.96, 1.73);
  h.add(doorKnob);

  // Mullioned glowing windows + blooming flower boxes
  houseWinMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const flowerColors = [0xf43f5e, 0xfbbf24, 0xfb7185];
  [-1.22, 1.22].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.12), timberMat);
    frame.position.set(wx, 1.56, 1.63);
    h.add(frame);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.14), houseWinMat);
    win.position.set(wx, 1.56, 1.64);
    h.add(win);

    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.16), timberMat);
    mullionV.position.set(wx, 1.56, 1.64);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.16), timberMat);
    mullionH.position.set(wx, 1.56, 1.64);
    h.add(mullionV, mullionH);

    // Window flower box
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.26), timberMat);
    box.position.set(wx, 1.06, 1.74);
    h.add(box);

    const leaves = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.14, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 })
    );
    leaves.position.set(wx, 1.2, 1.74);
    h.add(leaves);

    flowerColors.forEach((fc, idx) => {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 6, 6),
        new THREE.MeshStandardMaterial({ color: fc, roughness: 0.6 })
      );
      fl.position.set(wx + (idx - 1) * 0.22, 1.28, 1.75);
      h.add(fl);
    });
  });

  porchLight = new THREE.PointLight(0xffd27d, 0, 8.5);
  porchLight.position.set(0, 2.0, 2.35);
  h.add(porchLight);

  // Cute sculpted heart wreath above porch
  const heartMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 });
  const heartGroup = new THREE.Group();
  [-0.1, 0.1].forEach((hx) => {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), heartMat);
    lobe.position.set(hx, 0.06, 0);
    heartGroup.add(lobe);
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 6), heartMat);
  tip.rotation.z = Math.PI;
  tip.position.set(0, -0.06, 0);
  heartGroup.add(tip);
  heartGroup.position.set(0, 2.52, 2.25);
  h.add(heartGroup);

  h.position.set(HOUSE_POS.x, 0, HOUSE_POS.z);
  scene.add(h);

  const smokeGeo = new THREE.SphereGeometry(0.24, 7, 7);
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      smokeGeo,
      new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
    );
    puff.position.set(HOUSE_POS.x + 1.15, 4.65 + i * 0.65, HOUSE_POS.z - 0.42);
    puff.userData.phase = i * 0.8;
    scene.add(puff);
    smokePuffs.push(puff);
  }
}

function buildSellBin(scene) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getWoodPlanksTexture(0xb46d32, 0x6b3a14),
    roughness: 0.84
  });

  // Counter base + wooden legs
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 1.15), woodMat);
  counter.position.y = 0.46;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.14, 1.28),
    new THREE.MeshStandardMaterial({ color: 0xe7c697, roughness: 0.8 })
  );
  counterTop.position.y = 0.96;
  counterTop.castShadow = true;
  g.add(counterTop);

  // 4 Timber Stall Posts
  [
    [-0.82, -0.52],
    [0.82, -0.52],
    [-0.82, 0.52],
    [0.82, 0.52]
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.15, 7), woodMat);
    post.position.set(px, 1.1, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Striped red & cream market awning
  const redAwning = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.72 });
  const creamAwning = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.72 });
  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.41, 0.12, 1.48),
      i % 2 === 0 ? redAwning : creamAwning
    );
    stripe.position.set(-0.82 + i * 0.41, 2.18, 0.06);
    stripe.rotation.x = 0.22;
    stripe.castShadow = true;
    g.add(stripe);
  }

  // Overflowing colorful produce on counter
  const items = [
    [-0.48, 1.12, 0.15, 0xf97316],
    [-0.16, 1.12, -0.1, 0xef4444],
    [0.2, 1.12, 0.12, 0xfacc15],
    [0.52, 1.12, -0.05, 0xa855f7]
  ];
  items.forEach(([ix, iy, iz, col]) => {
    const item = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    item.position.set(ix, iy, iz);
    item.castShadow = true;
    g.add(item);
  });

  const badge = createTextSprite('🧺 MARKET STALL', '#fef3c7', '#78350f');
  badge.position.y = 2.85;
  g.add(badge);

  g.position.set(SELL_BIN_POS.x, 0, SELL_BIN_POS.z);
  scene.add(g);
}

function buildPond(scene) {
  const g = new THREE.Group();

  // Ring of mossy border stones
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 });
  const mossStoneMat = new THREE.MeshStandardMaterial({ color: 0x6b8e6b, roughness: 0.9 });
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    // Leave gap on west side for wooden dock
    if (Math.cos(ang) < -0.78) continue;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28 + (i % 3) * 0.08, 0),
      i % 3 === 0 ? mossStoneMat : stoneMat
    );
    stone.scale.set(1.2, 0.65, 1.0);
    stone.position.set(Math.cos(ang) * 2.65, 0.1, Math.sin(ang) * 2.65);
    stone.rotation.y = ang;
    stone.castShadow = true;
    stone.receiveShadow = true;
    g.add(stone);
  }

  // Shimmering animated water surface
  pondWaterTex = getWaterCausticsTexture().clone();
  pondWaterTex.wrapS = THREE.RepeatWrapping;
  pondWaterTex.wrapT = THREE.RepeatWrapping;
  pondWaterTex.repeat.set(2.2, 2.2);
  pondWaterTex.needsUpdate = true;

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 0.14, 32),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      map: pondWaterTex,
      roughness: 0.22,
      metalness: 0.08
    })
  );
  water.position.y = 0.04;
  water.receiveShadow = true;
  g.add(water);

  // Planked wooden pier + bollards + dock lantern
  const dockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getWoodPlanksTexture(0xa16207, 0x6b3a14),
    roughness: 0.85
  });
  const dock = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 1.65), dockMat);
  dock.position.set(-2.35, 0.18, 0);
  dock.castShadow = true;
  dock.receiveShadow = true;
  g.add(dock);

  [
    [-1.7, -0.72],
    [-1.7, 0.72],
    [-2.95, -0.72],
    [-2.95, 0.72]
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.6, 8), dockMat);
    post.position.set(px, 0.32, pz);
    post.castShadow = true;
    g.add(post);
  });

  const dockBadge = createTextSprite('🎣 DOCK', '#e0f2fe', '#0369a1');
  dockBadge.scale.set(1.65, 0.42, 1);
  dockBadge.position.set(-2.3, 1.22, 0);
  g.add(dockBadge);

  const bobberGroup = new THREE.Group();
  const bobTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  const bobBottom = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
  );
  bobberGroup.add(bobTop, bobBottom);
  bobberGroup.position.set(-0.6, 0.18, 0);
  bobberGroup.visible = false;
  g.add(bobberGroup);
  fishingBobber = bobberGroup;

  // Lily pads + pink lotus blossoms
  const padMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
  const padGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.04, 14);
  [
    [0.7, 0.65, true],
    [-0.45, -1.05, false],
    [1.15, -0.55, true]
  ].forEach(([lx, lz, hasLotus]) => {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(lx, 0.13, lz);
    g.add(pad);
    if (hasLotus) {
      const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.18, 6), lotusMat);
      lotus.rotation.x = Math.PI;
      lotus.position.set(lx, 0.22, lz);
      g.add(lotus);
    }
  });

  // Cattail reeds on east bank
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  [
    [2.1, -1.2],
    [2.25, -0.95],
    [1.95, 1.4]
  ].forEach(([rx, rz]) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.85, 6), reedMat);
    stalk.position.set(rx, 0.42, rz);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6), cattailMat);
    head.position.set(rx, 0.76, rz);
    g.add(stalk, head);
  });

  g.position.set(POND_POS.x, 0, POND_POS.z);
  scene.add(g);
}

function buildLampPosts(scene) {
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6b3a14, roughness: 0.82 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 });
  const spots = [
    [1.8, -4.4],
    [4.1, 1.4]
  ];
  spots.forEach(([lx, lz]) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.25, 8), capMat);
    base.position.y = 0.12;
    g.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.15, 8), postMat);
    post.position.y = 1.1;
    post.castShadow = true;
    g.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.09), postMat);
    arm.position.set(0.2, 2.15, 0);
    g.add(arm);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), bulbMat);
    bulb.position.set(0.36, 1.96, 0);
    g.add(bulb);
    lampBulbs.push(bulbMat);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 6), capMat);
    cap.position.set(0.36, 2.14, 0);
    g.add(cap);

    const light = new THREE.PointLight(0xffcb6b, 0, 7.5);
    light.position.set(0.36, 1.88, 0);
    g.add(light);
    lampLights.push(light);

    g.position.set(lx, 0, lz);
    scene.add(g);
  });
}

export function setNightGlow(nightFactor = 0) {
  const glow = Math.max(0, Math.min(1, (nightFactor - 0.25) / 0.75));
  if (houseWinMat) {
    houseWinMat.color.setHex(glow > 0.2 ? 0xffe566 : 0xfef08a);
  }
  if (porchLight) {
    porchLight.intensity = glow * 1.45;
  }
  lampBulbs.forEach((mat) => {
    mat.color.setHex(glow > 0.2 ? 0xffd166 : 0xfef3c7);
  });
  lampLights.forEach((light) => {
    light.intensity = glow * 1.35;
  });
}

export function setFishingBobber(visible, biteActive = false) {
  if (!fishingBobber) return;
  fishingBobber.visible = Boolean(visible);
  bobberBite = Boolean(biteActive);
}

export function updateStructures(t) {
  smokePuffs.forEach((p) => {
    const cycle = (t * 0.7 + p.userData.phase) % 2.4;
    p.position.y = 4.65 + cycle * 1.15;
    p.position.x = HOUSE_POS.x + 1.15 + Math.sin(t * 1.6 + p.userData.phase) * 0.14;
    p.scale.setScalar(0.6 + cycle * 0.48);
    p.material.opacity = Math.max(0, 0.65 - cycle * 0.27);
  });

  if (pondWaterTex) {
    pondWaterTex.offset.x = (t * 0.03) % 1;
    pondWaterTex.offset.y = (t * 0.02) % 1;
  }

  if (fishingBobber && fishingBobber.visible) {
    fishingBobber.position.y = bobberBite
      ? 0.14 + Math.sin(t * 22) * 0.11
      : 0.18 + Math.sin(t * 3.5) * 0.04;
  }
}
