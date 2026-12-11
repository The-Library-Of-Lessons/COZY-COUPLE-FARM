import * as THREE from 'three';
import { DEFAULT_QUALITY_ID, QUALITY_PRESETS } from '../config/constants.js';
import { getTheme } from '../config/themes.js';
import { AppState } from '../core/store.js';
import { disposeObject3D, getSharedGeometry } from './assetCache.js';
import {
  createSkyDomeTexture,
  getCobblePathTexture,
  getGrassTexture,
  getTreeBarkTexture,
  getWaterCausticsTexture,
  getWoodPlanksTexture,
  updateSkyDomeTexture
} from './textureFactory.js';

const MAX_GRASS_TUFTS = 180;
const MAX_BUTTERFLIES = 10;

let scene = null;
let camera = null;
let renderer = null;
let hemiLight = null;
let sunLight = null;
let skyDomeMesh = null;
let skyDomeTex = null;
let groundMesh = null;
let beachMesh = null;
let cliffMesh = null;
let oceanMesh = null;
let waterTex = null;
let foamRing = null;
let grassTuftMesh = null;
let butterflyMesh = null;
let activeQuality = QUALITY_PRESETS[DEFAULT_QUALITY_ID];
let lastSkyHex = '';

const grassData = [];
const butterflyData = [];
const foliageMats = [];
const perimeterTrees = [];
const clouds = [];
const particles = [];
const dummy = new THREE.Object3D();
const clock = new THREE.Clock();

export function initScene(canvas, themeId) {
  activeQuality = QUALITY_PRESETS[AppState.qualityId] || QUALITY_PRESETS[DEFAULT_QUALITY_ID];

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, activeQuality.maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const theme = getTheme(themeId);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.sky);
  scene.fog = new THREE.Fog(theme.fog, 42, 118);

  camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 240);
  camera.position.set(0, 12.5, 13.5);
  camera.lookAt(0, 0, 0);

  hemiLight = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, theme.hemiIntensity);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
  sunLight.position.set(12, 20, 10);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = activeQuality.shadowMapSize;
  sunLight.shadow.mapSize.height = activeQuality.shadowMapSize;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 50;
  const d = 18;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);
  scene.add(sunLight.target);

  buildSkyDome(theme);
  buildIslandEnvironment(theme);
  buildAmbientLife();
  window.addEventListener('resize', onResize);
  applyTheme(themeId);
  setGraphicsQuality(AppState.qualityId);
}

function buildSkyDome(theme) {
  skyDomeTex = createSkyDomeTexture(theme.skyZenith || theme.sky, theme.skyHorizon || theme.fog);
  skyDomeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(180, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyDomeTex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(skyDomeMesh);
}

export function updateSkyDome(zenithColor, horizonColor) {
  if (!skyDomeTex) return;
  const zHex = zenithColor instanceof THREE.Color ? zenithColor.getHexString() : String(zenithColor);
  const hHex = horizonColor instanceof THREE.Color ? horizonColor.getHexString() : String(horizonColor);
  const key = `${zHex}_${hHex}`;
  if (key === lastSkyHex) return;
  lastSkyHex = key;
  updateSkyDomeTexture(skyDomeTex, zenithColor, horizonColor);
}

function onResize() {
  if (!renderer || !camera) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

function buildIslandEnvironment(theme) {
  // 1. Painterly meadow island top
  groundMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(17.9, 18.2, 0.5, 48),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getGrassTexture(theme.grass),
      roughness: 0.92,
      metalness: 0.0
    })
  );
  groundMesh.position.y = -0.25;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // 2. Warm sandy beach ring & rocky cliff strata
  beachMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(18.6, 19.6, 0.55, 48),
    new THREE.MeshStandardMaterial({
      color: theme.beach || 0xf3d79e,
      roughness: 0.95,
      metalness: 0.0
    })
  );
  beachMesh.position.y = -0.6;
  beachMesh.receiveShadow = true;
  scene.add(beachMesh);

  cliffMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(19.5, 21.0, 1.0, 36),
    new THREE.MeshStandardMaterial({
      color: theme.cliff || 0xb88b58,
      roughness: 0.96,
      metalness: 0.0
    })
  );
  cliffMesh.position.y = -1.2;
  scene.add(cliffMesh);

  // 3. Animated shimmering ocean + shoreline foam ring
  waterTex = getWaterCausticsTexture();
  waterTex.wrapS = THREE.RepeatWrapping;
  waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(28, 28);
  oceanMesh = new THREE.Mesh(
    new THREE.CircleGeometry(260, 64),
    new THREE.MeshStandardMaterial({
      color: theme.ocean,
      map: waterTex,
      roughness: 0.28,
      metalness: 0.08
    })
  );
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -1.18;
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  foamRing = new THREE.Mesh(
    new THREE.RingGeometry(19.2, 20.4, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55
    })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.y = -1.14;
  scene.add(foamRing);

  // Cobblestone garden paths with timber border trim
  const cobbleTex = getCobblePathTexture();
  const pathMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cobbleTex,
    roughness: 0.88
  });
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xb4743b,
    map: getWoodPlanksTexture(0xa86934, 0x6b3d16),
    roughness: 0.85
  });

  const path1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 9.6), pathMat);
  path1.position.set(4.1, 0.02, -0.5);
  path1.receiveShadow = true;
  scene.add(path1);

  [-1.08, 1.08].forEach((ox) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 9.6), borderMat);
    curb.position.set(4.1 + ox, 0.04, -0.5);
    curb.receiveShadow = true;
    scene.add(curb);
  });

  const path2 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.07, 1.9), pathMat);
  path2.position.set(-0.2, 0.02, -4.4);
  path2.receiveShadow = true;
  scene.add(path2);

  // Stylized multi-cluster painterly perimeter trees
  foliageMats.length = 0;
  perimeterTrees.length = 0;
  theme.foliage.forEach((col) => {
    foliageMats.push(new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 }));
  });

  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.38, 1.6, 8);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getTreeBarkTexture(),
    roughness: 0.9
  });
  const treeSpots = [
    [-10.5, -6.2, 1.15],
    [-11.4, 1.2, 1.0],
    [-9.2, 7.6, 1.2],
    [2.2, -9.8, 1.1],
    [9.5, -7.2, 1.25],
    [11.2, -0.8, 1.0],
    [9.2, 8.2, 1.1]
  ];
  treeSpots.forEach(([x, z, s], tIdx) => {
    const g = new THREE.Group();
    const swayGroup = new THREE.Group();
    g.add(swayGroup);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.8;
    trunk.castShadow = true;
    swayGroup.add(trunk);

    const puffs = [
      [0, 2.25, 0, 1.12],
      [-0.55, 1.95, 0.32, 0.82],
      [0.55, 2.02, -0.28, 0.85],
      [0.18, 2.68, 0.2, 0.72]
    ];
    puffs.forEach(([px, py, pz, rad], i) => {
      const leaf = new THREE.Mesh(
        new THREE.IcosahedronGeometry(rad, 1),
        foliageMats[i % foliageMats.length]
      );
      leaf.position.set(px, py, pz);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      swayGroup.add(leaf);
    });
    g.position.set(x, 0, z);
    g.scale.setScalar(s);
    scene.add(g);
    perimeterTrees.push({ swayGroup, phase: tIdx * 0.9 });
  });

  // White storybook picket fence along north border
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.8 });
  const postCapMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
  const postGeo = new THREE.BoxGeometry(0.18, 0.95, 0.18);
  const capGeo = new THREE.ConeGeometry(0.15, 0.16, 4);
  for (let x = -9; x <= 8; x += 1.4) {
    if (x > -7.2 && x < -3.2) continue;
    const post = new THREE.Mesh(postGeo, fenceMat);
    post.position.set(x, 0.47, -9.2);
    post.castShadow = true;
    scene.add(post);

    const cap = new THREE.Mesh(capGeo, postCapMat);
    cap.position.set(x, 1.0, -9.2);
    cap.rotation.y = Math.PI / 4;
    scene.add(cap);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.12, 0.08), fenceMat);
  rail.position.set(-0.5, 0.66, -9.2);
  scene.add(rail);
  const railBot = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.1, 0.08), fenceMat);
  railBot.position.set(-0.5, 0.34, -9.2);
  scene.add(railBot);

  // Wildflower clusters around island perimeter
  const flowerColors = [0xf43f5e, 0xfbbf24, 0xffffff, 0xc084fc, 0xfb7185];
  const flowerGeo = new THREE.SphereGeometry(0.15, 7, 7);
  const stemGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.22, 5);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const flowerMats = flowerColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2;
    const rad = 10.2 + (i % 4) * 1.45;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad;
    const fg = new THREE.Group();
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.11;
    const f = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
    f.scale.set(1.1, 0.65, 1.1);
    f.position.y = 0.22;
    fg.add(stem, f);
    fg.position.set(fx, 0, fz);
    scene.add(fg);
  }

  // Puffy drifting clouds spread across the archipelago sky
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  for (let i = 0; i < 12; i++) {
    const c = new THREE.Group();
    [
      [0, 0.2, 0, 1.15],
      [0.9, 0.02, 0.1, 0.82],
      [-0.85, 0.0, -0.1, 0.78]
    ].forEach(([ox, oy, oz, rad]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), cloudMat);
      puff.position.set(ox, oy, oz);
      puff.scale.set(1.15, 0.78, 0.95);
      c.add(puff);
    });
    const ang = (i / 12) * Math.PI * 2;
    const rad = 18 + (i % 4) * 16;
    c.position.set(Math.cos(ang) * rad, 11.5 + (i % 3) * 1.8, Math.sin(ang) * rad - 8);
    scene.add(c);
    clouds.push(c);
  }
}

function buildAmbientLife() {
  grassData.length = 0;
  butterflyData.length = 0;

  // Instanced swaying grass tufts around perimeter
  const tuftGeo = new THREE.ConeGeometry(0.09, 0.34, 4);
  tuftGeo.translate(0, 0.17, 0);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 });
  grassTuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, MAX_GRASS_TUFTS);
  grassTuftMesh.frustumCulled = false;

  for (let i = 0; i < MAX_GRASS_TUFTS; i++) {
    const ang = (i * 2.39996) % (Math.PI * 2);
    const rad = 8.4 + ((i * 7) % 85) * 0.098;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    grassData.push({
      x,
      z,
      scale: 0.75 + (i % 5) * 0.16,
      phase: i * 0.65
    });
  }
  scene.add(grassTuftMesh);

  // Fluttering daytime butterflies
  const wingGeo = new THREE.PlaneGeometry(0.24, 0.16);
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    side: THREE.DoubleSide
  });
  butterflyMesh = new THREE.InstancedMesh(wingGeo, wingMat, MAX_BUTTERFLIES);
  butterflyMesh.frustumCulled = false;
  for (let i = 0; i < MAX_BUTTERFLIES; i++) {
    butterflyData.push({
      bx: (Math.sin(i * 1.7) * 8),
      bz: (Math.cos(i * 2.3) * 7),
      by: 0.95 + (i % 3) * 0.35,
      phase: i * 1.3,
      speed: 0.8 + (i % 4) * 0.2
    });
  }
  scene.add(butterflyMesh);
}

export function setGraphicsQuality(presetId) {
  const preset = QUALITY_PRESETS[presetId] || QUALITY_PRESETS[DEFAULT_QUALITY_ID];
  activeQuality = preset;
  AppState.qualityId = preset.id;

  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.maxDpr));
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  if (sunLight && sunLight.shadow.mapSize.width !== preset.shadowMapSize) {
    sunLight.shadow.mapSize.width = preset.shadowMapSize;
    sunLight.shadow.mapSize.height = preset.shadowMapSize;
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
      sunLight.shadow.map = null;
    }
  }

  if (grassTuftMesh) {
    grassTuftMesh.count = preset.grassTuftCount;
    grassTuftMesh.visible = preset.grassTuftCount > 0;
  }

  if (butterflyMesh) {
    butterflyMesh.count = preset.butterflyCount;
    butterflyMesh.visible = preset.butterflyCount > 0;
  }

  if (foamRing) {
    foamRing.visible = preset.waterWaves;
  }
}

export function applyTheme(themeId) {
  if (!scene) return;
  const theme = getTheme(themeId);
  scene.background.setHex(theme.sky);
  scene.fog.color.setHex(theme.fog);
  document.body.style.background = `#${theme.sky.toString(16).padStart(6, '0')}`;
  updateSkyDome(theme.skyZenith || theme.sky, theme.skyHorizon || theme.fog);

  if (hemiLight) {
    hemiLight.color.setHex(theme.hemiSky);
    hemiLight.groundColor.setHex(theme.hemiGround);
    hemiLight.intensity = theme.hemiIntensity;
  }
  if (sunLight) {
    sunLight.color.setHex(theme.sunColor);
    sunLight.intensity = theme.sunIntensity;
  }
  if (groundMesh) {
    groundMesh.material.map = getGrassTexture(theme.grass);
    groundMesh.material.needsUpdate = true;
  }
  if (beachMesh && theme.beach) beachMesh.material.color.setHex(theme.beach);
  if (cliffMesh && theme.cliff) cliffMesh.material.color.setHex(theme.cliff);
  if (oceanMesh) oceanMesh.material.color.setHex(theme.ocean);
  if (grassTuftMesh && theme.foliageHighlight) {
    grassTuftMesh.material.color.setHex(theme.foliageHighlight);
  }
  foliageMats.forEach((mat, i) => {
    if (theme.foliage[i] !== undefined) mat.color.setHex(theme.foliage[i]);
  });
}

export function spawnParticles(x, z, color, count = 8) {
  if (!scene) return;
  const geo = getSharedGeometry('particle_sphere', () => new THREE.SphereGeometry(0.11, 6, 6));
  const mat = new THREE.MeshBasicMaterial({ color });

  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(geo, mat);
    p.position.set(x + (Math.random() - 0.5) * 0.8, 0.5, z + (Math.random() - 0.5) * 0.8);
    p.userData = {
      vx: (Math.random() - 0.5) * 2.2,
      vy: 2.2 + Math.random() * 2.0,
      vz: (Math.random() - 0.5) * 2.2,
      life: 0.85,
      sharedMatGroup: mat
    };
    scene.add(p);
    particles.push(p);
  }
}

export function updateEnvironment(dt, localX, localZ) {
  const t = clock.elapsedTime;

  clouds.forEach((c, i) => {
    c.position.x += dt * (0.35 + i * 0.05);
    if (c.position.x > 85) c.position.x = -85;
  });

  if (waterTex && activeQuality.waterWaves) {
    waterTex.offset.x = (waterTex.offset.x + dt * 0.028) % 1;
    waterTex.offset.y = (waterTex.offset.y + dt * 0.018) % 1;
  }

  if (foamRing && foamRing.visible) {
    const pulse = 1 + Math.sin(t * 2.1) * 0.012;
    foamRing.scale.set(pulse, pulse, 1);
    foamRing.material.opacity = 0.42 + Math.sin(t * 2.1) * 0.16;
  }

  perimeterTrees.forEach((tr) => {
    tr.swayGroup.rotation.z = Math.sin(t * 1.4 + tr.phase) * 0.028;
  });

  if (grassTuftMesh && grassTuftMesh.visible && grassTuftMesh.count > 0) {
    for (let i = 0; i < grassTuftMesh.count; i++) {
      const g = grassData[i];
      dummy.position.set(g.x, 0, g.z);
      dummy.rotation.set(0, g.phase, Math.sin(t * 2.4 + g.phase) * 0.18);
      dummy.scale.setScalar(g.scale);
      dummy.updateMatrix();
      grassTuftMesh.setMatrixAt(i, dummy.matrix);
    }
    grassTuftMesh.instanceMatrix.needsUpdate = true;
  }

  if (butterflyMesh) {
    const isNight = (AppState.atmosphere?.nightFactor || 0) > 0.35;
    butterflyMesh.visible = !isNight && activeQuality.butterflyCount > 0;
    if (butterflyMesh.visible) {
      for (let i = 0; i < butterflyMesh.count; i++) {
        const b = butterflyData[i];
        dummy.position.set(
          b.bx + Math.sin(t * b.speed + b.phase) * 1.8,
          b.by + Math.sin(t * 3.1 + b.phase) * 0.25,
          b.bz + Math.cos(t * b.speed * 0.8 + b.phase) * 1.6
        );
        const flap = 0.35 + Math.abs(Math.sin(t * 14 + b.phase)) * 0.85;
        dummy.rotation.set(0.3, t * b.speed + b.phase, 0);
        dummy.scale.set(flap, 1, 1);
        dummy.updateMatrix();
        butterflyMesh.setMatrixAt(i, dummy.matrix);
      }
      butterflyMesh.instanceMatrix.needsUpdate = true;
    }
  }

  if (skyDomeMesh) {
    skyDomeMesh.position.set(localX, 0, localZ);
  }

  if (sunLight) {
    sunLight.position.set(localX + 12, 20, localZ + 10);
    sunLight.target.position.set(localX, 0, localZ);
    sunLight.target.updateMatrixWorld();
  }

  if (camera) {
    camera.position.x += (localX - camera.position.x) * 0.08;
    camera.position.z += (localZ + 11.2 - camera.position.z) * 0.08;
    camera.lookAt(localX, 0.6, localZ - 0.6);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.userData.life -= dt;
    p.position.x += p.userData.vx * dt;
    p.position.y += p.userData.vy * dt;
    p.position.z += p.userData.vz * dt;
    p.userData.vy -= 7.5 * dt;
    p.scale.setScalar(Math.max(0.01, p.userData.life));
    if (p.userData.life <= 0) {
      scene.remove(p);
      const groupMat = p.userData.sharedMatGroup;
      particles.splice(i, 1);
      if (groupMat && !particles.some((other) => other.userData.sharedMatGroup === groupMat)) {
        groupMat.dispose();
      }
    }
  }
}

export function projectToScreen(x, y, z) {
  if (!camera) return { x: 0, y: 0, inFront: false, onScreen: false };
  const v = new THREE.Vector3(x, y, z).project(camera);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const inFront = v.z <= 1;
  const sx = (v.x * 0.5 + 0.5) * w;
  const sy = (-v.y * 0.5 + 0.5) * h;
  const onScreen = inFront && sx >= 24 && sx <= w - 24 && sy >= 24 && sy <= h - 24;
  return { x: sx, y: sy, inFront, onScreen };
}

export function getScene() {
  return scene;
}

export function getLightingHandles() {
  return { scene, hemiLight, sunLight, updateSkyDome };
}

export function getClock() {
  return clock;
}

export function renderScene() {
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

export function disposeSceneChild(obj) {
  if (!scene || !obj) return;
  scene.remove(obj);
  disposeObject3D(obj);
}
