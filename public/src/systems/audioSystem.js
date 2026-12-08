import { STORAGE_KEYS } from '../config/constants.js';
import { safeStorageGet, safeStorageSet } from '../core/store.js';

let ctx = null;
let muted = safeStorageGet(STORAGE_KEYS.muted) === 'true';
let rainWanted = false;
let rainNodes = null;

function syncRainNode() {
  const shouldPlay = rainWanted && !muted && ctx && ctx.state === 'running';
  if (shouldPlay && !rainNodes) {
    const sampleRate = ctx.sampleRate || 44100;
    const len = sampleRate * 2;
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;

    const gain = ctx.createGain();
    gain.gain.value = 0.024;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    rainNodes = { src, filter, gain };
  } else if (!shouldPlay && rainNodes) {
    try {
      rainNodes.src.stop();
      rainNodes.src.disconnect();
      rainNodes.filter.disconnect();
      rainNodes.gain.disconnect();
    } catch {
      // Ignore audio node cleanup errors
    }
    rainNodes = null;
  }
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  safeStorageSet(STORAGE_KEYS.muted, muted ? 'true' : 'false');
  syncRainNode();
  return muted;
}

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().then(syncRainNode).catch(() => {});
  } else {
    syncRainNode();
  }
}

export function setRainAmbience(active) {
  const next = Boolean(active);
  if (next === rainWanted && Boolean(rainNodes) === (next && !muted && ctx?.state === 'running')) {
    return;
  }
  rainWanted = next;
  syncRainNode();
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (muted) return;
  unlockAudio();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);

  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

export const SoundFX = {
  unlock: unlockAudio,
  till() {
    tone(170, 0.12, 'triangle', 0.15, 95);
  },
  plant() {
    tone(420, 0.1, 'sine', 0.12, 620);
  },
  water() {
    tone(520, 0.11, 'sine', 0.09, 780);
    setTimeout(() => tone(660, 0.12, 'sine', 0.08, 920), 65);
  },
  harvest() {
    tone(523, 0.1, 'triangle', 0.13);
    setTimeout(() => tone(659, 0.1, 'triangle', 0.13), 70);
    setTimeout(() => tone(784, 0.15, 'triangle', 0.14), 140);
  },
  coin() {
    tone(988, 0.08, 'sine', 0.11);
    setTimeout(() => tone(1319, 0.16, 'sine', 0.12), 75);
  },
  love() {
    tone(587, 0.14, 'sine', 0.11, 880);
    setTimeout(() => tone(784, 0.2, 'sine', 0.11, 1046), 100);
  },
  levelUp() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(f, 0.18, 'triangle', 0.14), i * 90);
    });
  },
  splash() {
    tone(360, 0.12, 'sine', 0.11, 180);
  },
  bite() {
    tone(740, 0.08, 'triangle', 0.14, 980);
    setTimeout(() => tone(980, 0.1, 'triangle', 0.14), 70);
  },
  setRainAmbience
};
