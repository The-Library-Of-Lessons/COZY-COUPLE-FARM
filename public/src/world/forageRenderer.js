import * as THREE from 'three';
import { FORAGE_ITEMS } from '../config/catalogs.js';
import { FORAGE_SPOTS } from '../config/constants.js';
import { getSharedGeometry, getSharedMaterial } from './assetCache.js';
import { disposeSceneChild, getScene } from './sceneManager.js';

const forageObjects = {};

function createForageMesh(itemId, x, z) {
  const item = FORAGE_ITEMS[itemId] || FORAGE_ITEMS.mushroom;
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const spinGroup = new THREE.Group();
  root.add(spinGroup);

  if (itemId === 'mushroom') {
    const stem = new THREE.Mesh(
      getSharedGeometry('forage_mush_stem', () => new THREE.CylinderGeometry(0.08, 0.11, 0.24, 8)),
      getSharedMaterial('forage_cream', () => new THREE.MeshLambertMaterial({ color: 0xfef3c7 }))
    );
    stem.position.y = 0.14;
    spinGroup.add(stem);

    const cap = new THREE.Mesh(
      getSharedGeometry('forage_mush_cap', () => new THREE.ConeGeometry(0.24, 0.22, 10)),
      getSharedMaterial('forage_mush_red', () => new THREE.MeshLambertMaterial({ color: item.color }))
    );
    cap.position.y = 0.32;
    cap.castShadow = true;
    spinGroup.add(cap);
  } else if (itemId === 'clover') {
    const leafMat = getSharedMaterial(
      'forage_clover_mat',
      () => new THREE.MeshLambertMaterial({ color: item.color })
    );
    const leafGeo = getSharedGeometry('forage_clover_leaf', () => new THREE.SphereGeometry(0.11, 6, 6));
    [
      [-0.1, 0],
      [0.1, 0],
      [0, -0.1],
      [0, 0.1]
    ].forEach(([lx, lz]) => {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(1, 0.45, 1);
      leaf.position.set(lx, 0.16, lz);
      spinGroup.add(leaf);
    });
  } else if (itemId === 'wild_berry') {
    const bush = new THREE.Mesh(
      getSharedGeometry('forage_berry_bush', () => new THREE.DodecahedronGeometry(0.24, 0)),
      getSharedMaterial('forage_bush_green', () => new THREE.MeshLambertMaterial({ color: 0x15803d }))
    );
    bush.position.y = 0.2;
    spinGroup.add(bush);

    const berryGeo = getSharedGeometry('forage_berry_dot', () => new THREE.SphereGeometry(0.07, 6, 6));
    const berryMat = getSharedMaterial(
      'forage_berry_mat',
      () => new THREE.MeshLambertMaterial({ color: item.color })
    );
    [
      [-0.12, 0.28, 0.16],
      [0.12, 0.24, 0.14],
      [0, 0.34, -0.12]
    ].forEach(([bx, by, bz]) => {
      const b = new THREE.Mesh(berryGeo, berryMat);
      b.position.set(bx, by, bz);
      spinGroup.add(b);
    });
  } else {
    // Shell
    const shell = new THREE.Mesh(
      getSharedGeometry('forage_shell', () => new THREE.ConeGeometry(0.2, 0.32, 8)),
      getSharedMaterial('forage_shell_mat', () => new THREE.MeshLambertMaterial({ color: item.color }))
    );
    shell.rotation.z = Math.PI / 3;
    shell.position.y = 0.2;
    shell.castShadow = true;
    spinGroup.add(shell);
  }

  const ring = new THREE.Mesh(
    getSharedGeometry('forage_ring', () => new THREE.RingGeometry(0.32, 0.42, 16)),
    getSharedMaterial(
      'forage_ring_mat',
      () => new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    )
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  return { root, spinGroup };
}

export function syncForageMeshes(activeSpawns) {
  const scene = getScene();
  if (!scene) return;

  const activeKeys = new Set(activeSpawns.map((s) => s.spotKey));
  Object.keys(forageObjects).forEach((key) => {
    if (!activeKeys.has(key)) {
      disposeSceneChild(forageObjects[key].root);
      delete forageObjects[key];
    }
  });

  activeSpawns.forEach((sp) => {
    if (forageObjects[sp.spotKey]) return;
    const coords =
      typeof sp.x === 'number' && typeof sp.z === 'number'
        ? { x: sp.x, z: sp.z }
        : FORAGE_SPOTS[sp.spotIndex];
    if (!coords) return;
    const built = createForageMesh(sp.itemId, coords.x, coords.z);
    scene.add(built.root);
    forageObjects[sp.spotKey] = {
      spotKey: sp.spotKey,
      spotIndex: sp.spotIndex,
      itemId: sp.itemId,
      x: coords.x,
      z: coords.z,
      ...built
    };
  });
}

export function updateForageAnimation(t) {
  Object.values(forageObjects).forEach((obj) => {
    obj.spinGroup.rotation.y = t * 1.4;
    obj.spinGroup.position.y = Math.sin(t * 3 + obj.spotIndex) * 0.06;
  });
}

export function getForageObjects() {
  return forageObjects;
}
