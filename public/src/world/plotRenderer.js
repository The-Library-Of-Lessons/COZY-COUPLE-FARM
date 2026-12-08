import * as THREE from 'three';
import { CROPS } from '../config/catalogs.js';
import {
  EXPANSION_1_GAP,
  EXPANSION_1_ROWS,
  GRID_COLS,
  GRID_ROWS,
  PLOT_ORIGIN,
  PLOT_SPACING
} from '../config/constants.js';
import { getPlotStage } from '../core/rules.js';
import { AppState } from '../core/store.js';
import { createTextSprite, getSharedGeometry, getSharedMaterial } from './assetCache.js';
import { disposeSceneChild, getScene } from './sceneManager.js';
import { getGrassTexture, getSoilTexture, getWoodPlanksTexture } from './textureFactory.js';

const plotObjects = {};
const targetRings = [];
let lockedMeadowGroup = null;

export function getPlotWorldPos(r, c) {
  const x = PLOT_ORIGIN.x + c * PLOT_SPACING;
  const extraGap = r >= GRID_ROWS ? EXPANSION_1_GAP : 0;
  const z = PLOT_ORIGIN.z + r * PLOT_SPACING + extraGap;
  return { x, z };
}

function createPlotMesh(id, r, c) {
  const scene = getScene();
  if (!scene || plotObjects[id]) return;

  const rimGeo = getSharedGeometry('plot_rim_box', () => new THREE.BoxGeometry(2.04, 0.12, 2.04));
  const tileGeo = getSharedGeometry('plot_tile_bed', () => new THREE.BoxGeometry(1.86, 0.14, 1.86));
  const readyGeo = getSharedGeometry('plot_ready_ring', () => new THREE.RingGeometry(0.88, 1.06, 28));
  const rimMat = getSharedMaterial(
    'plot_rim_wood',
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xb4743b,
        map: getWoodPlanksTexture(0x9a5b28, 0x5c3210),
        roughness: 0.85
      })
  );
  const readyMat = getSharedMaterial(
    'plot_ready_mat',
    () => new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );

  const grassMat = getSharedMaterial(
    'plot_mat_grass',
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: getGrassTexture(0x7ad05a),
        roughness: 0.92
      })
  );

  const { x, z } = getPlotWorldPos(r, c);
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = 0.05;
  rimMesh.receiveShadow = true;
  rimMesh.castShadow = true;
  rimMesh.visible = false;
  group.add(rimMesh);

  const baseTile = new THREE.Mesh(tileGeo, grassMat);
  baseTile.position.y = 0.06;
  baseTile.receiveShadow = true;
  group.add(baseTile);

  const cropHolder = new THREE.Group();
  cropHolder.position.y = 0.14;
  group.add(cropHolder);

  const readyRing = new THREE.Mesh(readyGeo, readyMat);
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.position.y = 0.16;
  readyRing.visible = false;
  group.add(readyRing);

  scene.add(group);
  plotObjects[id] = {
    id,
    r,
    c,
    x,
    z,
    group,
    rimMesh,
    baseTile,
    cropHolder,
    readyRing,
    lastVisualKey: ''
  };
}

function ensureLockedMeadowSign() {
  const scene = getScene();
  if (!scene || lockedMeadowGroup) return;

  const g = new THREE.Group();
  const centerZ = PLOT_ORIGIN.z + (GRID_ROWS + 0.5) * PLOT_SPACING + EXPANSION_1_GAP;
  const centerX = PLOT_ORIGIN.x + ((GRID_COLS - 1) * PLOT_SPACING) / 2;
  g.position.set(centerX, 0, centerZ);

  const postMat = getSharedMaterial(
    'sign_wood_mat',
    () => new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })
  );
  const post = new THREE.Mesh(
    getSharedGeometry('sign_post', () => new THREE.BoxGeometry(0.18, 1.1, 0.18)),
    postMat
  );
  post.position.y = 0.55;
  post.castShadow = true;
  g.add(post);

  const board = new THREE.Mesh(
    getSharedGeometry('sign_board', () => new THREE.BoxGeometry(1.75, 0.74, 0.14)),
    getSharedMaterial(
      'sign_board_mat',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: getWoodPlanksTexture(0xd97706, 0x92400e),
          roughness: 0.8
        })
    )
  );
  board.position.y = 1.15;
  board.castShadow = true;
  g.add(board);

  const label = createTextSprite('🔒 South Meadow Lv6', '#fef3c7', '#78350f');
  label.position.y = 1.92;
  label.scale.set(2.8, 0.65, 1);
  g.add(label);

  const cornerMat = getSharedMaterial(
    'meadow_corner_mat',
    () => new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
  );
  const cornerGeo = getSharedGeometry('meadow_corner', () => new THREE.BoxGeometry(0.14, 0.55, 0.14));
  [
    [-4.1, -1.5],
    [4.1, -1.5],
    [-4.1, 1.6],
    [4.1, 1.6]
  ].forEach(([cx, cz]) => {
    const stake = new THREE.Mesh(cornerGeo, cornerMat);
    stake.position.set(cx, 0.27, cz);
    stake.castShadow = true;
    g.add(stake);
  });

  scene.add(g);
  lockedMeadowGroup = g;
}

export function buildPlots() {
  const scene = getScene();
  if (!scene) return;

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      createPlotMesh(`plot_${r}_${c}`, r, c);
    }
  }

  const ringGeo = getSharedGeometry('target_ring_geo', () => new THREE.RingGeometry(0.98, 1.18, 28));
  const ringMat = getSharedMaterial(
    'target_ring_mat',
    () =>
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
  );

  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    ring.visible = false;
    scene.add(ring);
    targetRings.push(ring);
  }

  syncExpansionPlots();
}

export function syncExpansionPlots() {
  const landTier = Number(AppState.farm.meta?.landTier) || 0;
  if (landTier >= 1) {
    if (lockedMeadowGroup) {
      disposeSceneChild(lockedMeadowGroup);
      lockedMeadowGroup = null;
    }
    for (let r = GRID_ROWS; r < GRID_ROWS + EXPANSION_1_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        createPlotMesh(`plot_${r}_${c}`, r, c);
      }
    }
  } else {
    for (let r = GRID_ROWS; r < GRID_ROWS + EXPANSION_1_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const id = `plot_${r}_${c}`;
        if (plotObjects[id]) {
          disposeSceneChild(plotObjects[id].group);
          delete plotObjects[id];
        }
      }
    }
    ensureLockedMeadowSign();
  }
}

export function getPlotObjects() {
  return plotObjects;
}

export function setTargetRings(positions = []) {
  targetRings.forEach((ring, i) => {
    const pos = positions[i];
    if (pos) {
      ring.position.set(pos.x, 0.18, pos.z);
      ring.visible = true;
    } else {
      ring.visible = false;
    }
  });
}

export function setTargetRing(x, z, visible) {
  setTargetRings(visible ? [{ x, z }] : []);
}

export function syncPlotMesh(id, now = Date.now()) {
  const obj = plotObjects[id];
  const data = AppState.farm.plots[id];
  if (!obj || !data) return;

  const stage = getPlotStage(data, now);
  const visualKey = `${stage}_${data.cropId || 'none'}_${data.watered ? 1 : 0}`;
  if (obj.lastVisualKey === visualKey) return;
  obj.lastVisualKey = visualKey;

  if (stage === 'grass') {
    obj.rimMesh.visible = false;
    obj.baseTile.material = getSharedMaterial(
      'plot_mat_grass',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: getGrassTexture(0x7ad05a),
          roughness: 0.92
        })
    );
  } else if (data.watered) {
    obj.rimMesh.visible = true;
    obj.baseTile.material = getSharedMaterial(
      'plot_mat_soil_wet',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: getSoilTexture(true),
          roughness: 0.42,
          metalness: 0.04
        })
    );
  } else {
    obj.rimMesh.visible = true;
    obj.baseTile.material = getSharedMaterial(
      'plot_mat_soil_dry',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: getSoilTexture(false),
          roughness: 0.92,
          metalness: 0.0
        })
    );
  }

  while (obj.cropHolder.children.length > 0) {
    obj.cropHolder.remove(obj.cropHolder.children[0]);
  }
  obj.readyRing.visible = stage === 'ready';

  if (stage === 'grass' || stage === 'tilled') return;

  const crop = CROPS[data.cropId] || CROPS.radish;
  const leafMat = getSharedMaterial(
    `leaf_std_${crop.leafColor}`,
    () => new THREE.MeshStandardMaterial({ color: crop.leafColor, roughness: 0.78 })
  );
  const fruitMat = getSharedMaterial(
    `fruit_std_${crop.color}`,
    () => new THREE.MeshStandardMaterial({ color: crop.color, roughness: 0.42 })
  );

  const sproutGeo = getSharedGeometry('crop_sprout', () => new THREE.ConeGeometry(0.11, 0.28, 6));
  const bushGeo = getSharedGeometry('crop_bush', () => new THREE.IcosahedronGeometry(0.24, 1));
  const fruitGeo = getSharedGeometry('crop_fruit', () => new THREE.SphereGeometry(0.24, 10, 10));
  const crownGeo = getSharedGeometry('crop_crown', () => new THREE.ConeGeometry(0.18, 0.32, 6));
  const stalkGeo = getSharedGeometry('crop_stalk', () => new THREE.CylinderGeometry(0.05, 0.085, 0.56, 7));
  const cornGeo = getSharedGeometry('crop_corn_cob', () => new THREE.CylinderGeometry(0.09, 0.11, 0.34, 8));
  const moundGeo = getSharedGeometry(
    'crop_mound',
    () => new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)
  );
  const miniFruitGeo = getSharedGeometry('crop_mini_fruit', () => new THREE.SphereGeometry(0.1, 8, 8));

  const positions = [
    [-0.42, -0.42],
    [0.42, -0.42],
    [-0.42, 0.42],
    [0.42, 0.42]
  ];
  positions.forEach(([ox, oz]) => {
    const plant = new THREE.Group();
    plant.position.set(ox, 0, oz);
    if (stage === 'planted_dry' || stage === 'sprout') {
      [-0.05, 0.05].forEach((sx, idx) => {
        const sprout = new THREE.Mesh(sproutGeo, leafMat);
        sprout.position.set(sx, 0.14, 0);
        sprout.rotation.z = idx === 0 ? 0.24 : -0.24;
        plant.add(sprout);
      });
    } else if (stage === 'growing') {
      const bush = new THREE.Mesh(bushGeo, leafMat);
      bush.position.y = 0.24;
      bush.castShadow = true;
      plant.add(bush);
    } else if (stage === 'ready') {
      if (crop.style === 'stalk') {
        [-0.08, 0, 0.08].forEach((sx, i) => {
          const stalk = new THREE.Mesh(stalkGeo, fruitMat);
          stalk.position.set(sx, 0.28, (i - 1) * 0.04);
          stalk.rotation.z = (i - 1) * 0.12;
          stalk.castShadow = true;
          plant.add(stalk);
        });
      } else if (crop.style === 'tall') {
        const stem = new THREE.Mesh(stalkGeo, leafMat);
        stem.position.y = 0.28;
        plant.add(stem);
        const cob = new THREE.Mesh(cornGeo, fruitMat);
        cob.position.y = 0.5;
        cob.castShadow = true;
        plant.add(cob);
        const leafL = new THREE.Mesh(sproutGeo, leafMat);
        leafL.position.set(-0.12, 0.34, 0);
        leafL.rotation.z = 0.65;
        plant.add(leafL);
      } else if (crop.style === 'bush') {
        const bush = new THREE.Mesh(bushGeo, leafMat);
        bush.position.y = 0.24;
        bush.castShadow = true;
        plant.add(bush);
        [
          [-0.14, 0.28, 0.14],
          [0.14, 0.26, 0.14],
          [0, 0.38, -0.1]
        ].forEach(([fx, fy, fz]) => {
          const tomato = new THREE.Mesh(miniFruitGeo, fruitMat);
          tomato.position.set(fx, fy, fz);
          plant.add(tomato);
        });
      } else if (crop.style === 'mound') {
        const mound = new THREE.Mesh(moundGeo, fruitMat);
        mound.position.y = 0.04;
        mound.castShadow = true;
        plant.add(mound);
        const leaf = new THREE.Mesh(sproutGeo, leafMat);
        leaf.position.y = 0.32;
        plant.add(leaf);
      } else {
        const fruit = new THREE.Mesh(fruitGeo, fruitMat);
        fruit.position.y = 0.24;
        fruit.castShadow = true;
        plant.add(fruit);
        [-0.08, 0.08].forEach((cx, i) => {
          const crown = new THREE.Mesh(crownGeo, leafMat);
          crown.position.set(cx, 0.48, 0);
          crown.rotation.z = i === 0 ? 0.22 : -0.22;
          plant.add(crown);
        });
      }
    }
    obj.cropHolder.add(plant);
  });
}

export function syncAllPlotMeshes(now = Date.now()) {
  Object.keys(plotObjects).forEach((id) => syncPlotMesh(id, now));
}

export function updatePlotsAnimation(t) {
  Object.values(plotObjects).forEach((p) => {
    if (p.readyRing.visible) {
      p.cropHolder.position.y = 0.16 + Math.abs(Math.sin(t * 4.5 + p.c)) * 0.11;
      p.cropHolder.rotation.z = Math.sin(t * 2.5 + p.r) * 0.04;
    } else {
      p.cropHolder.position.y = 0.14;
      p.cropHolder.rotation.z = Math.sin(t * 1.8 + p.c + p.r) * 0.025;
    }
  });
}
