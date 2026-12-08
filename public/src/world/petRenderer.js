import * as THREE from 'three';
import { PETS } from '../config/catalogs.js';
import { PET_DIG_COOLDOWN_MS, PET_HOME_POS } from '../config/constants.js';
import { isPetDigReady } from '../core/rules.js';
import { AppState } from '../core/store.js';
import { createTextSprite, disposeObject3D, getSharedGeometry, getSharedMaterial } from './assetCache.js';
import { disposeSceneChild, getScene } from './sceneManager.js';

let petObject = null;
let followTargetId = 'local';

function addPetEye(parent, x, y, z) {
  const eyeMat = getSharedMaterial('avatar_eye', () => new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  const shineMat = getSharedMaterial('eye_catchlight', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const eye = new THREE.Mesh(getSharedGeometry('animal_eye', () => new THREE.SphereGeometry(0.042, 8, 8)), eyeMat);
  eye.position.set(x, y, z);
  const shine = new THREE.Mesh(getSharedGeometry('pet_eye_shine', () => new THREE.SphereGeometry(0.016, 6, 6)), shineMat);
  shine.position.set(x - 0.012, y + 0.014, z + 0.032);
  parent.add(eye, shine);
}

function buildPetMesh(type, name) {
  const cfg = PETS[type] || PETS.puppy;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const eyeMat = getSharedMaterial('avatar_eye', () => new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  const pinkMat = getSharedMaterial('animal_std_pink', () => new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.65 }));

  if (type === 'kitten') {
    const furMat = getSharedMaterial('pet_std_kitten_fur', () => new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }));
    const collarMat = getSharedMaterial('pet_std_kitten_collar', () => new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 }));

    const body = new THREE.Mesh(
      getSharedGeometry('pet_body_capsule', () => new THREE.CapsuleGeometry(0.17, 0.24, 6, 10)),
      furMat
    );
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.28;
    body.castShadow = true;
    bodyGroup.add(body);

    const head = new THREE.Mesh(
      getSharedGeometry('pet_head', () => new THREE.SphereGeometry(0.24, 14, 12)),
      furMat
    );
    head.position.set(0, 0.5, 0.24);
    head.castShadow = true;
    bodyGroup.add(head);

    const earGeo = getSharedGeometry('pet_cat_ear', () => new THREE.ConeGeometry(0.08, 0.16, 4));
    [-0.13, 0.13].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, furMat);
      ear.position.set(ex, 0.72, 0.22);
      bodyGroup.add(ear);
    });

    const collar = new THREE.Mesh(
      getSharedGeometry('pet_collar', () => new THREE.TorusGeometry(0.17, 0.03, 6, 14)),
      collarMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.39, 0.19);
    bodyGroup.add(collar);

    const nose = new THREE.Mesh(
      getSharedGeometry('pet_nose', () => new THREE.SphereGeometry(0.035, 6, 6)),
      pinkMat
    );
    nose.position.set(0, 0.48, 0.47);
    bodyGroup.add(nose);

    addPetEye(bodyGroup, -0.085, 0.54, 0.44);
    addPetEye(bodyGroup, 0.085, 0.54, 0.44);

    const tail = new THREE.Mesh(
      getSharedGeometry('pet_tail', () => new THREE.CylinderGeometry(0.04, 0.05, 0.34, 8)),
      furMat
    );
    tail.position.set(0, 0.42, -0.34);
    tail.rotation.x = -0.65;
    bodyGroup.add(tail);

    const pawGeo = getSharedGeometry('pet_paw', () => new THREE.CylinderGeometry(0.055, 0.055, 0.16, 6));
    [
      [-0.11, 0.08, 0.16],
      [0.11, 0.08, 0.16],
      [-0.11, 0.08, -0.16],
      [0.11, 0.08, -0.16]
    ].forEach(([px, py, pz]) => {
      const paw = new THREE.Mesh(pawGeo, furMat);
      paw.position.set(px, py, pz);
      bodyGroup.add(paw);
    });

    const readyRing = new THREE.Mesh(
      getSharedGeometry('pet_ready_ring', () => new THREE.RingGeometry(0.45, 0.6, 18)),
      getSharedMaterial('plot_ready_mat', () => new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }))
    );
    readyRing.rotation.x = -Math.PI / 2;
    readyRing.position.y = 0.05;
    readyRing.visible = false;
    root.add(readyRing);

    const nameTag = createTextSprite(`${cfg.emoji} ${name || cfg.defaultName}`, 'rgba(255,255,255,0.92)', '#0f172a');
    nameTag.scale.set(1.65, 0.42, 1);
    nameTag.position.y = 1.1;
    root.add(nameTag);

    return { root, bodyGroup, tail, readyRing, nameTag };
  }

  // Puppy
  const furMat = getSharedMaterial('pet_std_puppy_fur', () => new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }));
  const earMat = getSharedMaterial('pet_std_puppy_ear', () => new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
  const collarMat = getSharedMaterial('pet_std_puppy_collar', () => new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 }));

  const body = new THREE.Mesh(
    getSharedGeometry('pet_body_capsule', () => new THREE.CapsuleGeometry(0.17, 0.24, 6, 10)),
    furMat
  );
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.28;
  body.castShadow = true;
  bodyGroup.add(body);

  const head = new THREE.Mesh(
    getSharedGeometry('pet_head', () => new THREE.SphereGeometry(0.24, 14, 12)),
    furMat
  );
  head.position.set(0, 0.52, 0.24);
  head.castShadow = true;
  bodyGroup.add(head);

  const earGeo = getSharedGeometry('pet_dog_ear', () => new THREE.BoxGeometry(0.08, 0.2, 0.14));
  [-0.21, 0.21].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, earMat);
    ear.position.set(ex, 0.5, 0.2);
    ear.rotation.z = ex < 0 ? 0.22 : -0.22;
    bodyGroup.add(ear);
  });

  const collar = new THREE.Mesh(
    getSharedGeometry('pet_collar', () => new THREE.TorusGeometry(0.17, 0.03, 6, 14)),
    collarMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.39, 0.19);
  bodyGroup.add(collar);

  const nose = new THREE.Mesh(
    getSharedGeometry('pet_nose', () => new THREE.SphereGeometry(0.035, 6, 6)),
    eyeMat
  );
  nose.position.set(0, 0.5, 0.47);
  bodyGroup.add(nose);

  addPetEye(bodyGroup, -0.085, 0.56, 0.44);
  addPetEye(bodyGroup, 0.085, 0.56, 0.44);

  const tail = new THREE.Mesh(
    getSharedGeometry('pet_tail', () => new THREE.CylinderGeometry(0.04, 0.05, 0.34, 8)),
    furMat
  );
  tail.position.set(0, 0.42, -0.34);
  tail.rotation.x = -0.65;
  bodyGroup.add(tail);

  const pawGeo = getSharedGeometry('pet_paw', () => new THREE.CylinderGeometry(0.055, 0.055, 0.16, 6));
  [
    [-0.11, 0.08, 0.16],
    [0.11, 0.08, 0.16],
    [-0.11, 0.08, -0.16],
    [0.11, 0.08, -0.16]
  ].forEach(([px, py, pz]) => {
    const paw = new THREE.Mesh(pawGeo, furMat);
    paw.position.set(px, py, pz);
    bodyGroup.add(paw);
  });

  const readyRing = new THREE.Mesh(
    getSharedGeometry('pet_ready_ring', () => new THREE.RingGeometry(0.45, 0.6, 18)),
    getSharedMaterial('plot_ready_mat', () => new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }))
  );
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.position.y = 0.05;
  readyRing.visible = false;
  root.add(readyRing);

  const nameTag = createTextSprite(`${cfg.emoji} ${name || cfg.defaultName}`, 'rgba(255,255,255,0.92)', '#0f172a');
  nameTag.scale.set(1.65, 0.42, 1);
  nameTag.position.y = 1.1;
  root.add(nameTag);

  return { root, bodyGroup, tail, readyRing, nameTag };
}

export function initPet() {
  if (petObject) {
    disposeSceneChild(petObject.root);
    petObject = null;
  }
  followTargetId = 'local';
}

export function syncPetMesh(now = Date.now()) {
  const scene = getScene();
  if (!scene) return;
  const pet = AppState.farm.pet;

  if (!pet || !PETS[pet.type]) {
    if (petObject) {
      disposeSceneChild(petObject.root);
      petObject = null;
    }
    return;
  }

  const needsRebuild =
    !petObject || petObject.type !== pet.type || petObject.name !== pet.name;

  if (needsRebuild) {
    const prevX = petObject ? petObject.x : PET_HOME_POS.x;
    const prevZ = petObject ? petObject.z : PET_HOME_POS.z;
    if (petObject) disposeSceneChild(petObject.root);

    const built = buildPetMesh(pet.type, pet.name);
    built.root.position.set(prevX, 0, prevZ);
    scene.add(built.root);

    petObject = {
      id: 'farm_pet',
      type: pet.type,
      name: pet.name,
      x: prevX,
      z: prevZ,
      targetX: prevX,
      targetZ: prevZ,
      rotY: 0,
      waitUntil: 0,
      excitedUntil: 0,
      bubble: null,
      bubbleUntil: 0,
      ...built
    };
  }

  petObject.readyRing.visible = isPetDigReady(pet, now, PET_DIG_COOLDOWN_MS);
}

export function setPetFollowTarget(targetId) {
  followTargetId = targetId || 'local';
}

export function triggerPetExcited(bubbleText) {
  if (!petObject) return;
  petObject.excitedUntil = Date.now() + 2600;
  if (!bubbleText) return;
  if (petObject.bubble) {
    petObject.root.remove(petObject.bubble);
    disposeObject3D(petObject.bubble);
  }
  const spr = createTextSprite(bubbleText, '#fff1f2', '#be123c');
  spr.scale.set(1.9, 0.48, 1);
  spr.position.y = 1.6;
  petObject.root.add(spr);
  petObject.bubble = spr;
  petObject.bubbleUntil = Date.now() + 2800;
}

export function updatePetAnimation(dt, t) {
  if (!petObject) return;
  const now = Date.now();

  let targetPlayer = null;
  if (followTargetId === 'local') {
    targetPlayer = AppState.localPlayer;
  } else if (AppState.remotePlayers[followTargetId]) {
    targetPlayer = AppState.remotePlayers[followTargetId];
  } else {
    targetPlayer = AppState.localPlayer;
  }

  const distToPlayer = targetPlayer
    ? Math.hypot(targetPlayer.x - petObject.x, targetPlayer.z - petObject.z)
    : 99;

  let moving = false;
  if (targetPlayer && distToPlayer > 1.85 && distToPlayer < 12.5) {
    const dx = targetPlayer.x - petObject.x;
    const dz = targetPlayer.z - petObject.z;
    const spd = Math.min(3.4 * dt, distToPlayer - 1.65);
    petObject.x += (dx / distToPlayer) * spd;
    petObject.z += (dz / distToPlayer) * spd;
    petObject.rotY = Math.atan2(dx, dz);
    moving = true;
  } else if (!targetPlayer || distToPlayer >= 12.5) {
    const dx = petObject.targetX - petObject.x;
    const dz = petObject.targetZ - petObject.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.15) {
      const spd = 1.4 * dt;
      petObject.x += (dx / d) * Math.min(spd, d);
      petObject.z += (dz / d) * Math.min(spd, d);
      petObject.rotY = Math.atan2(dx, dz);
      moving = true;
    } else if (now > petObject.waitUntil) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.6 + Math.random() * 1.8;
      petObject.targetX = PET_HOME_POS.x + Math.cos(ang) * rad;
      petObject.targetZ = PET_HOME_POS.z + Math.sin(ang) * rad;
      petObject.waitUntil = now + 2400 + Math.random() * 2400;
    }
  }

  const excited = now < petObject.excitedUntil;
  petObject.bodyGroup.position.y = moving
    ? Math.abs(Math.sin(t * 14)) * 0.09
    : excited
      ? Math.abs(Math.sin(t * 11)) * 0.07
      : 0;
  petObject.tail.rotation.z = Math.sin(t * (moving || excited ? 18 : 7)) * 0.45;

  petObject.root.position.x = petObject.x;
  petObject.root.position.z = petObject.z;
  petObject.bodyGroup.rotation.y = petObject.rotY;

  if (petObject.bubble && now > petObject.bubbleUntil) {
    petObject.root.remove(petObject.bubble);
    disposeObject3D(petObject.bubble);
    petObject.bubble = null;
  }
}

export function getPetObject() {
  return petObject;
}
