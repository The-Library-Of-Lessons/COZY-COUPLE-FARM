import * as THREE from 'three';
import { DAY_CYCLE_MS, WEATHER_CYCLE_MS } from '../config/constants.js';
import { getTheme } from '../config/themes.js';
import { getDayCycleState, getWeatherState } from '../core/rules.js';
import { AppState, emit } from '../core/store.js';
import { getLightingHandles, getScene } from './sceneManager.js';
import { setNightGlow } from './structures.js';

const FIREFLY_COUNT = 24;
const PETAL_COUNT = 36;
const RAIN_COUNT = 96;

let fireflyMesh = null;
let petalMesh = null;
let rainMesh = null;

const fireflyData = [];
const petalData = [];
const rainData = [];

const dummy = new THREE.Object3D();
const cBase = new THREE.Color();
const cZenith = new THREE.Color();
const cTarget = new THREE.Color();
const cDawn = new THREE.Color(0xffc79a);
const cDusk = new THREE.Color(0xff8b6b);
const cNightSky = new THREE.Color(0x1b2448);
const cNightZenith = new THREE.Color(0x0b1026);
const cNightHemiSky = new THREE.Color(0x64748b);
const cNightHemiGround = new THREE.Color(0x1e293b);
const cNightSun = new THREE.Color(0x93c5fd);
const cRainSky = new THREE.Color(0x6b7f99);

let lastEmittedPhase = '';
let lastEmittedWeather = '';
let lastBgHex = '';

export function initAtmosphere() {
  const scene = getScene();
  if (!scene) return;

  fireflyData.length = 0;
  petalData.length = 0;
  rainData.length = 0;

  const fireflyGeo = new THREE.SphereGeometry(0.06, 6, 6);
  const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xd9f99d });
  fireflyMesh = new THREE.InstancedMesh(fireflyGeo, fireflyMat, FIREFLY_COUNT);
  fireflyMesh.visible = false;
  fireflyMesh.frustumCulled = false;
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    fireflyData.push({
      bx: (Math.random() - 0.5) * 20,
      bz: (Math.random() - 0.5) * 18,
      by: 0.7 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 0.8
    });
  }
  scene.add(fireflyMesh);

  const petalGeo = new THREE.PlaneGeometry(0.16, 0.12);
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xf9a8d4,
    side: THREE.DoubleSide
  });
  petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
  petalMesh.visible = false;
  petalMesh.frustumCulled = false;
  for (let i = 0; i < PETAL_COUNT; i++) {
    petalData.push({
      x: (Math.random() - 0.5) * 26,
      y: 2 + Math.random() * 8,
      z: (Math.random() - 0.5) * 22,
      vx: 0.6 + Math.random() * 0.6,
      vy: 0.7 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2
    });
  }
  scene.add(petalMesh);

  const rainGeo = new THREE.BoxGeometry(0.025, 0.55, 0.025);
  const rainMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.65
  });
  rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
  rainMesh.visible = false;
  rainMesh.frustumCulled = false;
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainData.push({
      x: (Math.random() - 0.5) * 26,
      y: 0.5 + Math.random() * 11,
      z: (Math.random() - 0.5) * 22,
      speed: 13 + Math.random() * 5
    });
  }
  scene.add(rainMesh);
}

function updateFireflies(t, nightFactor) {
  if (!fireflyMesh) return;
  const visible = nightFactor > 0.35;
  fireflyMesh.visible = visible;
  if (!visible) return;

  const strength = Math.min(1, (nightFactor - 0.35) / 0.45);
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const f = fireflyData[i];
    const pulse = 0.55 + 0.45 * Math.sin(t * 3.2 + f.phase);
    dummy.position.set(
      f.bx + Math.sin(t * f.speed + f.phase) * 0.85,
      f.by + Math.sin(t * 1.6 + f.phase) * 0.32,
      f.bz + Math.cos(t * f.speed * 0.8 + f.phase) * 0.85
    );
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(strength * pulse);
    dummy.updateMatrix();
    fireflyMesh.setMatrixAt(i, dummy.matrix);
  }
  fireflyMesh.instanceMatrix.needsUpdate = true;
}

function updatePetals(dt, t, active) {
  if (!petalMesh) return;
  petalMesh.visible = active;
  if (!active) return;

  for (let i = 0; i < PETAL_COUNT; i++) {
    const p = petalData[i];
    p.x += p.vx * dt;
    p.y -= p.vy * dt;
    p.z += Math.sin(t * 1.5 + p.phase) * 0.4 * dt;
    if (p.y < 0.1 || p.x > 14) {
      p.x = -13 + Math.random() * 14;
      p.y = 8.5 + Math.random() * 2.5;
      p.z = (Math.random() - 0.5) * 22;
    }
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(t * 1.8 + p.phase, t * 1.2 + p.phase, p.phase);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(i, dummy.matrix);
  }
  petalMesh.instanceMatrix.needsUpdate = true;
}

function updateRain(dt, active) {
  if (!rainMesh) return;
  rainMesh.visible = active;
  if (!active) return;

  for (let i = 0; i < RAIN_COUNT; i++) {
    const r = rainData[i];
    r.x -= 1.6 * dt;
    r.y -= r.speed * dt;
    if (r.y < 0.1) {
      r.x = (Math.random() - 0.5) * 26;
      r.y = 10 + Math.random() * 3;
      r.z = (Math.random() - 0.5) * 22;
    }
    dummy.position.set(r.x, r.y, r.z);
    dummy.rotation.set(0, 0, -0.14);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    rainMesh.setMatrixAt(i, dummy.matrix);
  }
  rainMesh.instanceMatrix.needsUpdate = true;
}

export function updateAtmosphere(dt, t, serverNow = Date.now()) {
  const dayState = getDayCycleState(serverNow, DAY_CYCLE_MS);
  const weatherState = getWeatherState(serverNow, WEATHER_CYCLE_MS);

  const { scene, hemiLight, sunLight, updateSkyDome } = getLightingHandles();
  if (scene) {
    const theme = getTheme(AppState.themeId);
    const nf = dayState.nightFactor;
    const isRain = weatherState.weather === 'rain';

    // Determine warm dawn/dusk tint amount (peaks around 0.08 sunrise / 0.67 sunset)
    let warmAmount = 0;
    let warmColor = cDusk;
    if (dayState.phase === 'sunrise') {
      warmAmount = Math.sin((dayState.progress / 0.18) * Math.PI) * 0.45;
      warmColor = cDawn;
    } else if (dayState.phase === 'sunset') {
      warmAmount = Math.sin(((dayState.progress - 0.58) / 0.18) * Math.PI) * 0.55;
      warmColor = cDusk;
    }

    // Sky & Fog blend
    cBase.setHex(theme.skyHorizon || theme.sky);
    if (warmAmount > 0.01) cBase.lerp(warmColor, warmAmount);
    if (nf > 0.01) cBase.lerp(cNightSky, nf * 0.92);
    if (isRain) cBase.lerp(cRainSky, 0.36);

    cZenith.setHex(theme.skyZenith || theme.sky);
    if (warmAmount > 0.01) cZenith.lerp(warmColor, warmAmount * 0.75);
    if (nf > 0.01) cZenith.lerp(cNightZenith, nf * 0.95);
    if (isRain) cZenith.lerp(cRainSky, 0.45);

    scene.background.copy(cBase);
    if (scene.fog) scene.fog.color.copy(cBase);
    if (typeof updateSkyDome === 'function') updateSkyDome(cZenith, cBase);

    const hexStr = `#${cBase.getHexString()}`;
    if (hexStr !== lastBgHex) {
      lastBgHex = hexStr;
      document.body.style.background = hexStr;
    }

    if (hemiLight) {
      cTarget.setHex(theme.hemiSky);
      if (warmAmount > 0.01) cTarget.lerp(warmColor, warmAmount * 0.6);
      if (nf > 0.01) cTarget.lerp(cNightHemiSky, nf * 0.85);
      hemiLight.color.copy(cTarget);

      cTarget.setHex(theme.hemiGround).lerp(cNightHemiGround, nf * 0.8);
      hemiLight.groundColor.copy(cTarget);
      hemiLight.intensity = theme.hemiIntensity * (1 - nf * 0.48) * (isRain ? 0.85 : 1);
    }

    if (sunLight) {
      cTarget.setHex(theme.sunColor);
      if (warmAmount > 0.01) cTarget.lerp(warmColor, warmAmount * 0.75);
      if (nf > 0.01) cTarget.lerp(cNightSun, nf * 0.85);
      sunLight.color.copy(cTarget);
      sunLight.intensity = theme.sunIntensity * (1 - nf * 0.55) * (isRain ? 0.65 : 1);

      const arc = dayState.sunAngle;
      sunLight.position.set(
        Math.cos(arc) * 14,
        Math.max(8, 13 + Math.sin(arc) * 7),
        10
      );
    }

    setNightGlow(nf);
    updateFireflies(t, nf);
    updatePetals(dt, t, weatherState.weather === 'petals');
    updateRain(dt, isRain);
  }

  AppState.atmosphere = {
    phase: dayState.phase,
    weather: weatherState.weather,
    nightFactor: dayState.nightFactor,
    label: dayState.label,
    icon: dayState.icon,
    weatherLabel: weatherState.label,
    weatherIcon: weatherState.icon
  };

  if (dayState.phase !== lastEmittedPhase || weatherState.weather !== lastEmittedWeather) {
    lastEmittedPhase = dayState.phase;
    lastEmittedWeather = weatherState.weather;
    emit('atmosphere:changed', AppState.atmosphere);
  }

  return { dayState, weatherState };
}
