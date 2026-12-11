import * as THREE from 'three';
import { getBridgeElevation } from '../core/archipelago.js';
import { AppState } from '../core/store.js';
import { createTextSprite, disposeObject3D, getSharedGeometry, getSharedMaterial } from './assetCache.js';
import { disposeSceneChild, getScene } from './sceneManager.js';

let localAvatar = null;
const remoteAvatars = {};

function createChibiAvatar(profile) {
  const root = new THREE.Group();
  const skinMat = getSharedMaterial('avatar_std_skin', () => new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.72 }));
  const outfitMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(profile.color || '#3b82f6'), roughness: 0.72 });
  const eyeMat = getSharedMaterial('avatar_eye', () => new THREE.MeshBasicMaterial({ color: 0x1e293b }));
  const shineMat = getSharedMaterial('eye_catchlight', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const blushMat = getSharedMaterial('avatar_blush', () => new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
  const hairMat = getSharedMaterial('avatar_std_hair', () => new THREE.MeshStandardMaterial({ color: 0x3f2314, roughness: 0.82 }));
  const pantsMat = getSharedMaterial('avatar_std_pants', () => new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
  const beltMat = getSharedMaterial('avatar_std_belt', () => new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }));
  const bootMat = getSharedMaterial('avatar_std_boots', () => new THREE.MeshStandardMaterial({ color: 0x6b3a14, roughness: 0.78 }));

  const torso = new THREE.Mesh(
    getSharedGeometry('avatar_torso', () => new THREE.CylinderGeometry(0.32, 0.42, 0.65, 14)),
    outfitMat
  );
  torso.position.y = 0.62;
  torso.castShadow = true;
  root.add(torso);

  // Cozy farmer overall belt & brass buckle
  const belt = new THREE.Mesh(
    getSharedGeometry('avatar_belt', () => new THREE.CylinderGeometry(0.41, 0.42, 0.1, 14)),
    beltMat
  );
  belt.position.y = 0.38;
  root.add(belt);

  const head = new THREE.Mesh(
    getSharedGeometry('avatar_head', () => new THREE.SphereGeometry(0.46, 18, 16)),
    skinMat
  );
  head.position.y = 1.28;
  head.castShadow = true;
  root.add(head);

  const eyeGeo = getSharedGeometry('avatar_eye', () => new THREE.SphereGeometry(0.058, 8, 8));
  const shineGeo = getSharedGeometry('avatar_eye_shine', () => new THREE.SphereGeometry(0.022, 6, 6));
  const cheekGeo = getSharedGeometry('avatar_cheek', () => new THREE.SphereGeometry(0.06, 6, 6));
  [-0.16, 0.16].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 1.3, 0.41);
    root.add(eye);

    const shine = new THREE.Mesh(shineGeo, shineMat);
    shine.position.set(ex - 0.018, 1.32, 0.455);
    root.add(shine);

    const cheek = new THREE.Mesh(cheekGeo, blushMat);
    cheek.scale.set(1.2, 0.6, 0.5);
    cheek.position.set(ex * 1.55, 1.2, 0.39);
    root.add(cheek);
  });

  const hair = new THREE.Mesh(
    getSharedGeometry('avatar_hair', () => new THREE.SphereGeometry(0.48, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    hairMat
  );
  hair.position.y = 1.32;
  root.add(hair);

  if (profile.hat === 'straw') {
    const brim = new THREE.Mesh(
      getSharedGeometry('hat_straw_brim', () => new THREE.CylinderGeometry(0.72, 0.75, 0.07, 18)),
      getSharedMaterial('hat_std_straw_brim', () => new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.78 }))
    );
    brim.position.y = 1.66;
    brim.castShadow = true;
    root.add(brim);

    const top = new THREE.Mesh(
      getSharedGeometry('hat_straw_top', () => new THREE.CylinderGeometry(0.36, 0.44, 0.3, 16)),
      getSharedMaterial('hat_std_straw_top', () => new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.78 }))
    );
    top.position.y = 1.82;
    top.castShadow = true;
    root.add(top);

    const ribbon = new THREE.Mesh(
      getSharedGeometry('hat_straw_ribbon', () => new THREE.CylinderGeometry(0.445, 0.455, 0.07, 16)),
      getSharedMaterial('hat_std_ribbon', () => new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.65 }))
    );
    ribbon.position.y = 1.71;
    root.add(ribbon);
  } else if (profile.hat === 'bow') {
    const bowGeo = getSharedGeometry('hat_bow', () => new THREE.SphereGeometry(0.15, 8, 8));
    const bowMat = getSharedMaterial('hat_std_bow', () => new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.6 }));
    [-0.16, 0.16].forEach((bx) => {
      const wing = new THREE.Mesh(bowGeo, bowMat);
      wing.scale.set(1.2, 0.8, 0.6);
      wing.position.set(bx, 1.78, 0.05);
      root.add(wing);
    });
  } else if (profile.hat === 'flower_crown') {
    const vine = new THREE.Mesh(
      getSharedGeometry('hat_crown_vine', () => new THREE.TorusGeometry(0.42, 0.05, 6, 16)),
      getSharedMaterial('hat_std_crown_vine', () => new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 }))
    );
    vine.rotation.x = Math.PI / 2;
    vine.position.y = 1.63;
    root.add(vine);

    const petalGeo = getSharedGeometry('hat_crown_petal', () => new THREE.SphereGeometry(0.08, 6, 6));
    const petalColors = [0xf43f5e, 0xfbbf24, 0xf472b6, 0xffffff, 0xc084fc, 0x38bdf8];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const flower = new THREE.Mesh(
        petalGeo,
        getSharedMaterial(
          `hat_std_crown_petal_${petalColors[i]}`,
          () => new THREE.MeshStandardMaterial({ color: petalColors[i], roughness: 0.55 })
        )
      );
      flower.position.set(Math.cos(ang) * 0.43, 1.66, Math.sin(ang) * 0.43);
      root.add(flower);
    }
  } else if (profile.hat === 'chef') {
    const whiteMat = getSharedMaterial('hat_std_chef_white', () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
    const band = new THREE.Mesh(
      getSharedGeometry('hat_chef_band', () => new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14)),
      whiteMat
    );
    band.position.y = 1.72;
    root.add(band);
    const puff = new THREE.Mesh(
      getSharedGeometry('hat_chef_puff', () => new THREE.SphereGeometry(0.46, 12, 10)),
      whiteMat
    );
    puff.scale.set(1.05, 0.72, 1.05);
    puff.position.y = 1.95;
    root.add(puff);
  } else if (profile.hat === 'heart_crown') {
    const goldMat = getSharedMaterial('hat_std_crown_gold', () => new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.3 }));
    const gemMat = getSharedMaterial('hat_std_crown_gem', () => new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.25 }));
    const band = new THREE.Mesh(
      getSharedGeometry('hat_heart_crown_band', () => new THREE.TorusGeometry(0.32, 0.045, 8, 16)),
      goldMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.74;
    root.add(band);

    const gem = new THREE.Mesh(
      getSharedGeometry('hat_heart_crown_gem', () => new THREE.OctahedronGeometry(0.11, 0)),
      gemMat
    );
    gem.position.set(0, 1.84, 0.3);
    root.add(gem);
  } else if (profile.hat === 'pet_ears') {
    const bandMat = getSharedMaterial('hat_std_ears_band', () => new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.6 }));
    const earOuterMat = getSharedMaterial('hat_std_ears_outer', () => new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 }));
    const band = new THREE.Mesh(
      getSharedGeometry('hat_ears_band', () => new THREE.TorusGeometry(0.45, 0.035, 6, 16, Math.PI)),
      bandMat
    );
    band.position.y = 1.44;
    root.add(band);

    const earGeo = getSharedGeometry('hat_pet_ear', () => new THREE.ConeGeometry(0.11, 0.22, 6));
    [-0.28, 0.28].forEach((ex) => {
      const ear = new THREE.Mesh(earGeo, earOuterMat);
      ear.position.set(ex, 1.84, 0.02);
      ear.rotation.z = ex < 0 ? 0.25 : -0.25;
      root.add(ear);
    });
  } else {
    const cap = new THREE.Mesh(
      getSharedGeometry('hat_cap_dome', () => new THREE.SphereGeometry(0.49, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      outfitMat
    );
    cap.position.y = 1.36;
    root.add(cap);
    const visor = new THREE.Mesh(
      getSharedGeometry('hat_cap_visor', () => new THREE.BoxGeometry(0.55, 0.07, 0.35)),
      outfitMat
    );
    visor.position.set(0, 1.56, 0.38);
    root.add(visor);
  }

  const legGeo = getSharedGeometry('avatar_leg', () => new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8));
  const bootGeo = getSharedGeometry('avatar_boot', () => new THREE.BoxGeometry(0.24, 0.12, 0.3));
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.32, 0);
  const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
  lLegMesh.position.y = -0.14;
  const lBoot = new THREE.Mesh(bootGeo, bootMat);
  lBoot.position.set(0, -0.26, 0.03);
  leftLeg.add(lLegMesh, lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.32, 0);
  const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rLegMesh.position.y = -0.14;
  const rBoot = new THREE.Mesh(bootGeo, bootMat);
  rBoot.position.set(0, -0.26, 0.03);
  rightLeg.add(rLegMesh, rBoot);
  root.add(leftLeg, rightLeg);

  const armGeo = getSharedGeometry('avatar_arm', () => new THREE.CapsuleGeometry(0.085, 0.24, 4, 8));
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.44, 0.66, 0);
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.44, 0.66, 0);
  root.add(leftArm, rightArm);

  const nameTag = createTextSprite(profile.name || 'Farmer', 'rgba(255,255,255,0.92)', '#0f172a');
  nameTag.position.y = 2.42;
  root.add(nameTag);

  root.userData = { leftLeg, rightLeg, leftArm, rightArm, nameTag, bubble: null, bubbleUntil: 0 };
  return root;
}

export function rebuildLocalAvatar() {
  const scene = getScene();
  if (!scene) return;
  if (localAvatar) disposeSceneChild(localAvatar);
  localAvatar = createChibiAvatar(AppState.profile);
  localAvatar.position.set(AppState.localPlayer.x, 0, AppState.localPlayer.z);
  scene.add(localAvatar);
}

export function ensureRemoteAvatar(id, data) {
  const scene = getScene();
  if (!scene) return;
  if (remoteAvatars[id]) {
    disposeSceneChild(remoteAvatars[id]);
  }
  const mesh = createChibiAvatar(data);
  mesh.position.set(data.x || 0, 0, data.z || 0);
  scene.add(mesh);
  remoteAvatars[id] = mesh;
}

export function removeRemoteAvatar(id) {
  if (remoteAvatars[id]) {
    disposeSceneChild(remoteAvatars[id]);
    delete remoteAvatars[id];
  }
}

export function clearAllRemoteAvatars() {
  Object.keys(remoteAvatars).forEach((id) => removeRemoteAvatar(id));
}

export function showAvatarBubble(id, text) {
  const avatar = id === 'local' ? localAvatar : remoteAvatars[id];
  if (!avatar || !text) return;
  if (avatar.userData.bubble) {
    avatar.remove(avatar.userData.bubble);
    disposeObject3D(avatar.userData.bubble);
  }
  const spr = createTextSprite(text, '#fff1f2', '#be123c');
  spr.position.y = 3.05;
  avatar.add(spr);
  avatar.userData.bubble = spr;
  avatar.userData.bubbleUntil = Date.now() + 3400;
}

function animateAvatar(avatar, isWalking, t, anim = 'idle', isHoldingHands = false, baseY = 0) {
  if (!avatar || !avatar.userData) return;
  const u = avatar.userData;
  if (isWalking) {
    const swing = Math.sin(t * 12) * 0.55;
    u.leftLeg.rotation.x = swing;
    u.rightLeg.rotation.x = -swing;
    u.leftArm.rotation.x = -swing * 0.8;
    u.rightArm.rotation.x = isHoldingHands ? -0.55 : swing * 0.8;
    u.rightArm.rotation.z = isHoldingHands ? 0.35 : 0;
    avatar.position.y = baseY + Math.abs(Math.sin(t * 12)) * 0.12;
  } else if (anim === 'dance') {
    u.leftLeg.rotation.x = Math.sin(t * 10) * 0.25;
    u.rightLeg.rotation.x = -Math.sin(t * 10) * 0.25;
    u.leftArm.rotation.x = -2.2 + Math.sin(t * 10) * 0.45;
    u.rightArm.rotation.x = -2.2 - Math.sin(t * 10) * 0.45;
    u.rightArm.rotation.z = 0;
    avatar.position.y = baseY + Math.abs(Math.sin(t * 10)) * 0.22;
  } else if (anim === 'wave') {
    u.leftLeg.rotation.x *= 0.8;
    u.rightLeg.rotation.x *= 0.8;
    u.leftArm.rotation.x *= 0.8;
    u.rightArm.rotation.x = -2.4;
    u.rightArm.rotation.z = 0.25 + Math.sin(t * 14) * 0.45;
    avatar.position.y = baseY;
  } else if (anim === 'sleepy') {
    u.leftLeg.rotation.x *= 0.8;
    u.rightLeg.rotation.x *= 0.8;
    u.leftArm.rotation.x *= 0.8;
    u.rightArm.rotation.x *= 0.8;
    u.rightArm.rotation.z = 0;
    avatar.position.y = baseY + Math.sin(t * 2.2) * 0.04;
  } else if (anim === 'hug') {
    u.leftLeg.rotation.x *= 0.8;
    u.rightLeg.rotation.x *= 0.8;
    u.leftArm.rotation.x = -1.1;
    u.rightArm.rotation.x = -1.1;
    u.rightArm.rotation.z = -0.2;
    avatar.position.y = baseY + 0.04;
  } else {
    u.leftLeg.rotation.x *= 0.8;
    u.rightLeg.rotation.x *= 0.8;
    u.leftArm.rotation.x *= 0.8;
    u.rightArm.rotation.x = isHoldingHands ? -0.55 : u.rightArm.rotation.x * 0.8;
    u.rightArm.rotation.z = isHoldingHands ? 0.35 : 0;
    avatar.position.y = baseY;
  }

  if (u.bubble && Date.now() > u.bubbleUntil) {
    avatar.remove(u.bubble);
    disposeObject3D(u.bubble);
    u.bubble = null;
  }
}

export function updateAvatars(dt, t, isLocalMoving) {
  const lp = AppState.localPlayer;
  const arch = AppState.archipelago;
  if (localAvatar) {
    localAvatar.position.x = lp.x;
    localAvatar.position.z = lp.z;
    localAvatar.rotation.y = lp.rotY;
    const localBaseY = getBridgeElevation(lp.x, lp.z, arch);
    animateAvatar(localAvatar, isLocalMoving, t, lp.anim, Boolean(lp.holdingWith), localBaseY);
  }

  Object.entries(AppState.remotePlayers).forEach(([id, rp]) => {
    const av = remoteAvatars[id];
    if (!av) return;
    const oldX = rp.x;
    const oldZ = rp.z;
    rp.x += (rp.targetX - rp.x) * Math.min(1, dt * 8);
    rp.z += (rp.targetZ - rp.z) * Math.min(1, dt * 8);
    rp.rotY = rp.targetRotY;
    av.position.x = rp.x;
    av.position.z = rp.z;
    av.rotation.y = rp.rotY;
    const moved = Math.hypot(rp.x - oldX, rp.z - oldZ) > 0.008 || rp.anim === 'walk';
    const holding = Boolean(rp.holdingWith || lp.holdingWith === id);
    const remoteBaseY = getBridgeElevation(rp.x, rp.z, arch);
    animateAvatar(av, moved, t, rp.anim, holding, remoteBaseY);
  });
}
