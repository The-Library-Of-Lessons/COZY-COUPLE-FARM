import * as THREE from 'three';
import { ANIMALS } from '../config/catalogs.js';
import { ANIMAL_ZONES } from '../config/constants.js';
import { getAnimalState } from '../core/rules.js';
import { AppState } from '../core/store.js';
import { createTextSprite, getSharedGeometry, getSharedMaterial } from './assetCache.js';
import { disposeSceneChild, getScene } from './sceneManager.js';
import { getRoofShinglesTexture, getWoodPlanksTexture } from './textureFactory.js';

const animalObjects = {};

function addEyeWithCatchlight(parent, x, y, z, radius = 0.045) {
  const eyeMat = getSharedMaterial('avatar_eye', () => new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  const shineMat = getSharedMaterial('eye_catchlight', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const eyeGeo = getSharedGeometry(`eye_${radius}`, () => new THREE.SphereGeometry(radius, 8, 8));
  const shineGeo = getSharedGeometry(`eye_shine_${radius}`, () => new THREE.SphereGeometry(radius * 0.36, 6, 6));

  const eye = new THREE.Mesh(eyeGeo, eyeMat);
  eye.position.set(x, y, z);
  const shine = new THREE.Mesh(shineGeo, shineMat);
  shine.position.set(x - radius * 0.28, y + radius * 0.28, z + radius * 0.72);
  parent.add(eye, shine);
}

export function initAnimals() {
  const scene = getScene();
  if (!scene) return;

  // Mini Storybook Barn Chicken Coop (north-center)
  const coop = new THREE.Group();
  const coopWoodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getWoodPlanksTexture(0xfef3c7, 0xd4a373),
    roughness: 0.84
  });
  const coopRoofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getRoofShinglesTexture(0xdc2626),
    roughness: 0.76
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });

  const coopBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.92, 1.05), coopWoodMat);
  coopBody.position.y = 0.46;
  coopBody.castShadow = true;
  coopBody.receiveShadow = true;
  coop.add(coopBody);

  const coopRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.75, 4), coopRoofMat);
  coopRoof.position.y = 1.28;
  coopRoof.rotation.y = Math.PI / 4;
  coopRoof.castShadow = true;
  coop.add(coopRoof);

  const coopDoor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.08), trimMat);
  coopDoor.position.set(0, 0.25, 0.54);
  coop.add(coopDoor);

  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.65), trimMat);
  ramp.position.set(0, 0.1, 0.8);
  ramp.rotation.x = 0.3;
  coop.add(ramp);

  coop.position.set(ANIMAL_ZONES.chicken.x, 0, ANIMAL_ZONES.chicken.z - 1.25);
  scene.add(coop);

  // Twine-wrapped Meadow Hay Bales (north-east)
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.92 });
  const twineMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const hayGroup = new THREE.Group();
  const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.86, 12), hayMat);
  hay.rotation.z = Math.PI / 2;
  hay.position.y = 0.46;
  hay.castShadow = true;
  hayGroup.add(hay);
  [-0.22, 0.22].forEach((tx) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 6, 16), twineMat);
    band.rotation.y = Math.PI / 2;
    band.position.set(tx, 0.46, 0);
    hayGroup.add(band);
  });
  hayGroup.position.set(ANIMAL_ZONES.sheep.x + 1.1, 0, ANIMAL_ZONES.sheep.z - 1.0);
  scene.add(hayGroup);

  // Pasture Wooden Fence Corner (south-west)
  const fenceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getWoodPlanksTexture(0xa16207, 0x6b3a14),
    roughness: 0.86
  });
  const postGeo = new THREE.BoxGeometry(0.16, 0.78, 0.16);
  [
    [-7.8, 9.6],
    [-6.5, 9.6],
    [-7.8, 8.3]
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, fenceMat);
    post.position.set(px, 0.39, pz);
    post.castShadow = true;
    scene.add(post);
  });
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 0.07), fenceMat);
  rail1.position.set(-7.15, 0.52, 9.6);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 1.4), fenceMat);
  rail2.position.set(-7.8, 0.52, 8.95);
  scene.add(rail1, rail2);
}

function buildAnimalMesh(type, name) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const orangeMat = getSharedMaterial('animal_std_orange', () => new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }));

  if (type === 'chicken') {
    const whiteMat = getSharedMaterial('animal_std_white', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }));
    const redMat = getSharedMaterial('animal_std_red', () => new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }));

    const body = new THREE.Mesh(
      getSharedGeometry('chicken_body', () => new THREE.SphereGeometry(0.28, 12, 10)),
      whiteMat
    );
    body.scale.set(1, 0.9, 1.22);
    body.position.y = 0.32;
    body.castShadow = true;
    bodyGroup.add(body);

    [-0.24, 0.24].forEach((wx) => {
      const wing = new THREE.Mesh(
        getSharedGeometry('chicken_wing', () => new THREE.SphereGeometry(0.14, 8, 8)),
        whiteMat
      );
      wing.scale.set(0.45, 0.8, 1.15);
      wing.position.set(wx, 0.32, -0.02);
      bodyGroup.add(wing);
    });

    const head = new THREE.Mesh(
      getSharedGeometry('chicken_head', () => new THREE.SphereGeometry(0.18, 12, 10)),
      whiteMat
    );
    head.position.set(0, 0.56, 0.22);
    bodyGroup.add(head);

    addEyeWithCatchlight(bodyGroup, -0.1, 0.6, 0.36, 0.03);
    addEyeWithCatchlight(bodyGroup, 0.1, 0.6, 0.36, 0.03);

    const beak = new THREE.Mesh(
      getSharedGeometry('chicken_beak', () => new THREE.ConeGeometry(0.06, 0.14, 6)),
      orangeMat
    );
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.54, 0.42);
    bodyGroup.add(beak);

    const comb = new THREE.Mesh(
      getSharedGeometry('chicken_comb', () => new THREE.BoxGeometry(0.06, 0.11, 0.15)),
      redMat
    );
    comb.position.set(0, 0.74, 0.22);
    bodyGroup.add(comb);
  } else if (type === 'duck') {
    const yellowMat = getSharedMaterial('animal_std_duck', () => new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.7 }));
    const body = new THREE.Mesh(
      getSharedGeometry('duck_body', () => new THREE.SphereGeometry(0.28, 12, 10)),
      yellowMat
    );
    body.scale.set(1, 0.75, 1.3);
    body.position.y = 0.24;
    body.castShadow = true;
    bodyGroup.add(body);

    const head = new THREE.Mesh(
      getSharedGeometry('duck_head', () => new THREE.SphereGeometry(0.18, 12, 10)),
      yellowMat
    );
    head.position.set(0, 0.48, 0.24);
    bodyGroup.add(head);

    addEyeWithCatchlight(bodyGroup, -0.1, 0.52, 0.38, 0.03);
    addEyeWithCatchlight(bodyGroup, 0.1, 0.52, 0.38, 0.03);

    const bill = new THREE.Mesh(
      getSharedGeometry('duck_bill', () => new THREE.BoxGeometry(0.14, 0.06, 0.16)),
      orangeMat
    );
    bill.position.set(0, 0.45, 0.43);
    bodyGroup.add(bill);
  } else if (type === 'cow') {
    const creamMat = getSharedMaterial('animal_std_cow_cream', () => new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.78 }));
    const spotMat = getSharedMaterial('animal_std_cow_spot', () => new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 }));
    const pinkMat = getSharedMaterial('animal_std_pink', () => new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.68 }));
    const goldMat = getSharedMaterial('animal_std_gold', () => new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.35 }));

    const body = new THREE.Mesh(
      getSharedGeometry('cow_body_round', () => new THREE.CapsuleGeometry(0.32, 0.48, 6, 12)),
      creamMat
    );
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.54;
    body.castShadow = true;
    bodyGroup.add(body);

    const spot = new THREE.Mesh(
      getSharedGeometry('cow_spot_round', () => new THREE.SphereGeometry(0.28, 10, 8)),
      spotMat
    );
    spot.scale.set(1.18, 0.8, 0.85);
    spot.position.set(0.06, 0.62, -0.08);
    bodyGroup.add(spot);

    const legGeo = getSharedGeometry('cow_leg', () => new THREE.CylinderGeometry(0.075, 0.065, 0.32, 8));
    [
      [-0.18, 0.16, 0.25],
      [0.18, 0.16, 0.25],
      [-0.18, 0.16, -0.25],
      [0.18, 0.16, -0.25]
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, creamMat);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      bodyGroup.add(leg);
    });

    const head = new THREE.Mesh(
      getSharedGeometry('cow_head_round', () => new THREE.SphereGeometry(0.28, 12, 10)),
      creamMat
    );
    head.scale.set(1, 0.92, 1.05);
    head.position.set(0, 0.74, 0.56);
    head.castShadow = true;
    bodyGroup.add(head);

    // Cute horns + golden bell
    const hornGeo = getSharedGeometry('cow_horn', () => new THREE.ConeGeometry(0.045, 0.16, 6));
    [-0.18, 0.18].forEach((hx) => {
      const horn = new THREE.Mesh(hornGeo, creamMat);
      horn.position.set(hx, 0.98, 0.52);
      horn.rotation.z = hx < 0 ? 0.35 : -0.35;
      bodyGroup.add(horn);
    });

    const bell = new THREE.Mesh(getSharedGeometry('cow_bell', () => new THREE.SphereGeometry(0.07, 8, 8)), goldMat);
    bell.position.set(0, 0.44, 0.44);
    bodyGroup.add(bell);

    const snout = new THREE.Mesh(
      getSharedGeometry('cow_snout_round', () => new THREE.SphereGeometry(0.18, 10, 8)),
      pinkMat
    );
    snout.scale.set(1.15, 0.68, 0.75);
    snout.position.set(0, 0.64, 0.78);
    bodyGroup.add(snout);

    addEyeWithCatchlight(bodyGroup, -0.14, 0.81, 0.78, 0.042);
    addEyeWithCatchlight(bodyGroup, 0.14, 0.81, 0.78, 0.042);
  } else {
    // Fluffy multi-puff Sheep
    const woolMat = getSharedMaterial('animal_std_wool', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 }));
    const faceMat = getSharedMaterial('animal_std_sheep_face', () => new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }));

    const woolGeo = getSharedGeometry('sheep_puff', () => new THREE.SphereGeometry(0.28, 10, 10));
    [
      [0, 0.54, 0, 1.3],
      [-0.18, 0.52, 0.12, 0.9],
      [0.18, 0.52, 0.12, 0.9],
      [0, 0.64, -0.12, 0.95]
    ].forEach(([wx, wy, wz, sc]) => {
      const puff = new THREE.Mesh(woolGeo, woolMat);
      puff.position.set(wx, wy, wz);
      puff.scale.setScalar(sc);
      puff.castShadow = true;
      bodyGroup.add(puff);
    });

    const head = new THREE.Mesh(
      getSharedGeometry('sheep_head', () => new THREE.SphereGeometry(0.22, 12, 10)),
      faceMat
    );
    head.position.set(0, 0.62, 0.48);
    bodyGroup.add(head);

    addEyeWithCatchlight(bodyGroup, -0.09, 0.66, 0.67, 0.036);
    addEyeWithCatchlight(bodyGroup, 0.09, 0.66, 0.67, 0.036);
  }

  const readyRing = new THREE.Mesh(
    getSharedGeometry('animal_ready_ring', () => new THREE.RingGeometry(0.55, 0.72, 20)),
    getSharedMaterial('plot_ready_mat', () => new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }))
  );
  readyRing.rotation.x = -Math.PI / 2;
  readyRing.position.y = 0.06;
  readyRing.visible = false;
  root.add(readyRing);

  const nameTag = createTextSprite(name || 'Buddy', 'rgba(255,255,255,0.92)', '#1e293b');
  nameTag.scale.set(1.6, 0.4, 1);
  nameTag.position.y = type === 'cow' ? 1.48 : 1.18;
  root.add(nameTag);

  return { root, bodyGroup, readyRing, nameTag };
}

export function syncAllAnimals(now = Date.now()) {
  const scene = getScene();
  if (!scene) return;
  const animals = AppState.farm.animals || {};

  Object.keys(animalObjects).forEach((id) => {
    if (!animals[id] || animalObjects[id].type !== animals[id].type) {
      disposeSceneChild(animalObjects[id].root);
      delete animalObjects[id];
    }
  });

  Object.entries(animals).forEach(([id, data]) => {
    if (!data || !ANIMALS[data.type]) return;
    if (!animalObjects[id]) {
      const zone = ANIMAL_ZONES[data.type] || ANIMAL_ZONES.chicken;
      const angle = (Object.keys(animalObjects).length * 2.1) % (Math.PI * 2);
      const startX = zone.x + Math.cos(angle) * (zone.radius * 0.45);
      const startZ = zone.z + Math.sin(angle) * (zone.radius * 0.45);

      const built = buildAnimalMesh(data.type, data.name);
      built.root.position.set(startX, zone.aquatic ? 0.05 : 0, startZ);
      scene.add(built.root);

      animalObjects[id] = {
        id,
        type: data.type,
        name: data.name,
        x: startX,
        z: startZ,
        targetX: startX,
        targetZ: startZ,
        rotY: 0,
        waitUntil: 0,
        aquatic: Boolean(zone.aquatic),
        ...built
      };
    }
    const obj = animalObjects[id];
    obj.name = data.name;
    const state = getAnimalState(data, now);
    obj.readyRing.visible = state === 'ready';
  });
}

export function updateAnimalsAnimation(dt, t) {
  const now = Date.now();
  Object.values(animalObjects).forEach((obj) => {
    const zone = ANIMAL_ZONES[obj.type] || ANIMAL_ZONES.chicken;
    const dx = obj.targetX - obj.x;
    const dz = obj.targetZ - obj.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.12) {
      const spd = (obj.aquatic ? 0.85 : 1.05) * dt;
      obj.x += (dx / dist) * Math.min(spd, dist);
      obj.z += (dz / dist) * Math.min(spd, dist);
      obj.rotY = Math.atan2(dx, dz);
      obj.bodyGroup.position.y = obj.aquatic
        ? Math.sin(t * 4) * 0.04
        : Math.abs(Math.sin(t * 9)) * 0.08;
    } else {
      obj.bodyGroup.position.y = obj.aquatic ? Math.sin(t * 3) * 0.03 : 0;
      if (now > obj.waitUntil) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * zone.radius;
        obj.targetX = zone.x + Math.cos(ang) * rad;
        obj.targetZ = zone.z + Math.sin(ang) * rad;
        obj.waitUntil = now + 2200 + Math.random() * 3200;
      }
    }

    obj.root.position.x = obj.x;
    obj.root.position.z = obj.z;
    obj.bodyGroup.rotation.y = obj.rotY;
  });
}

export function getAnimalObjects() {
  return animalObjects;
}
