import * as THREE from 'three';
import { TREES } from '../config/catalogs.js';
import { ORCHARD_SLOTS } from '../config/constants.js';
import { isTreeReady } from '../core/rules.js';
import { AppState } from '../core/store.js';
import { getSharedGeometry, getSharedMaterial } from './assetCache.js';
import { disposeSceneChild, getScene } from './sceneManager.js';
import { getTreeBarkTexture } from './textureFactory.js';

const treeObjects = {};

export function initTrees() {
  const scene = getScene();
  if (!scene) return;

  const markerGeo = getSharedGeometry('orchard_slot_ring', () => new THREE.RingGeometry(0.62, 0.8, 22));
  const markerMat = getSharedMaterial(
    'orchard_slot_mat',
    () =>
      new THREE.MeshBasicMaterial({
        color: 0xa16207,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.4
      })
  );

  ORCHARD_SLOTS.forEach((slot) => {
    const ring = new THREE.Mesh(markerGeo, markerMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(slot.x, 0.03, slot.z);
    scene.add(ring);
  });
}

function createTreeGroup(treeId, data) {
  const cfg = TREES[data.type] || TREES.apple;
  const root = new THREE.Group();
  root.position.set(data.x || 0, 0, data.z || 0);

  const swayGroup = new THREE.Group();
  root.add(swayGroup);

  const trunkMat = getSharedMaterial(
    'orchard_trunk_std_mat',
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: getTreeBarkTexture(),
        roughness: 0.9
      })
  );
  const trunk = new THREE.Mesh(
    getSharedGeometry('orchard_trunk_taper', () => new THREE.CylinderGeometry(0.18, 0.36, 1.58, 9)),
    trunkMat
  );
  trunk.position.y = 0.79;
  trunk.castShadow = true;
  swayGroup.add(trunk);

  const canopyMat = getSharedMaterial(
    `tree_canopy_std_${cfg.canopyColor}`,
    () => new THREE.MeshStandardMaterial({ color: cfg.canopyColor, roughness: 0.8 })
  );
  const puffOffsets = [
    [0, 2.15, 0, 1.05],
    [-0.5, 1.88, 0.28, 0.78],
    [0.5, 1.92, -0.25, 0.8],
    [0.18, 2.58, 0.16, 0.68],
    [-0.22, 1.85, -0.45, 0.7]
  ];
  puffOffsets.forEach(([px, py, pz, r], idx) => {
    const puff = new THREE.Mesh(
      getSharedGeometry(`tree_puff_ico_${idx}`, () => new THREE.IcosahedronGeometry(r, 1)),
      canopyMat
    );
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    swayGroup.add(puff);
  });

  const fruitGroup = new THREE.Group();
  swayGroup.add(fruitGroup);

  const fruitGeo = getSharedGeometry('tree_fruit_sphere', () => new THREE.SphereGeometry(0.18, 10, 10));
  const fruitMat = getSharedMaterial(
    `tree_fruit_std_${cfg.fruitColor}`,
    () => new THREE.MeshStandardMaterial({ color: cfg.fruitColor, roughness: 0.38 })
  );
  const fruitSpots = [
    [-0.6, 1.78, 0.64],
    [0.58, 1.84, 0.6],
    [0.08, 2.34, 0.78],
    [-0.4, 1.94, -0.66]
  ];
  fruitSpots.forEach(([fx, fy, fz]) => {
    const fruit = new THREE.Mesh(fruitGeo, fruitMat);
    fruit.position.set(fx, fy, fz);
    fruit.castShadow = true;
    fruitGroup.add(fruit);
  });

  const readyRing = new THREE.Mesh(
    getSharedGeometry('tree_ready_ring', () => new THREE.RingGeometry(0.95, 1.15, 24)),
    getSharedMaterial(
      'plot_ready_mat',
      () => new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    )
  );
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.position.y = 0.06;
  root.add(readyRing);

  return {
    id: treeId,
    type: data.type,
    x: data.x || 0,
    z: data.z || 0,
    root,
    swayGroup,
    fruitGroup,
    readyRing,
    shakeUntil: 0,
    phase: Number(data.slotIndex || 0) * 1.1
  };
}

export function syncAllTrees(now = Date.now()) {
  const scene = getScene();
  if (!scene) return;
  const trees = AppState.farm.trees || {};

  Object.keys(treeObjects).forEach((id) => {
    if (!trees[id] || treeObjects[id].type !== trees[id].type) {
      disposeSceneChild(treeObjects[id].root);
      delete treeObjects[id];
    }
  });

  Object.entries(trees).forEach(([id, data]) => {
    if (!data || !TREES[data.type]) return;
    if (!treeObjects[id]) {
      const obj = createTreeGroup(id, data);
      scene.add(obj.root);
      treeObjects[id] = obj;
    }
    const obj = treeObjects[id];
    const ready = isTreeReady(data, now);
    obj.fruitGroup.visible = ready;
    obj.readyRing.visible = ready;
  });
}

export function triggerTreeShake(treeId) {
  const obj = treeObjects[treeId];
  if (!obj) return;
  obj.shakeUntil = performance.now() + 550;
}

export function updateTreesAnimation(dt, t) {
  const nowPerf = performance.now();
  Object.values(treeObjects).forEach((obj) => {
    if (nowPerf < obj.shakeUntil) {
      const rem = (obj.shakeUntil - nowPerf) / 550;
      obj.swayGroup.rotation.z = Math.sin(t * 36) * 0.16 * rem;
      obj.swayGroup.rotation.x = Math.cos(t * 30) * 0.08 * rem;
    } else {
      const targetSway = Math.sin(t * 1.5 + obj.phase) * 0.025;
      obj.swayGroup.rotation.z += (targetSway - obj.swayGroup.rotation.z) * Math.min(1, dt * 6);
      obj.swayGroup.rotation.x *= Math.max(0, 1 - dt * 10);
    }

    if (obj.fruitGroup.visible) {
      const pulse = 1 + Math.sin(t * 3.5) * 0.06;
      obj.fruitGroup.scale.setScalar(pulse);
    }
  });
}

export function getTreeObjects() {
  return treeObjects;
}
