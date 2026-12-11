import * as THREE from 'three';
import { getSharedTexture } from './assetCache.js';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexStr(numOrHex) {
  if (typeof numOrHex === 'string') return numOrHex;
  return `#${Number(numOrHex).toString(16).padStart(6, '0')}`;
}

function createCanvasTexture(key, size, drawFn, { repeatX = 1, repeatY = 1, wrap = true } = {}) {
  return getSharedTexture(key, () => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (wrap) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  });
}

export function getGrassTexture(baseHex = 0x6ec953) {
  const hex = hexStr(baseHex);
  return createCanvasTexture(
    `grass_${hex}`,
    256,
    (ctx, s) => {
      const rand = seededRand(101);
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, s, s);

      // Soft painterly sunlit & shaded patches
      for (let i = 0; i < 42; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const r = 14 + rand() * 28;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,220,0.11)' : 'rgba(20,75,18,0.09)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grass blade strokes & tiny clover dots
      for (let i = 0; i < 240; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const len = 4 + rand() * 6;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(220,252,180,0.28)' : 'rgba(22,101,32,0.24)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 4, y - len);
        ctx.stroke();
      }

      for (let i = 0; i < 26; i++) {
        const x = rand() * s;
        const y = rand() * s;
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(134,239,172,0.38)';
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 8, repeatY: 8, wrap: true }
  );
}

export function getSoilTexture(watered = false) {
  const key = watered ? 'soil_wet' : 'soil_dry';
  return createCanvasTexture(
    key,
    256,
    (ctx, s) => {
      const rand = seededRand(watered ? 202 : 303);
      ctx.fillStyle = watered ? '#4a2b14' : '#8d5b32';
      ctx.fillRect(0, 0, s, s);

      // FarmVille-style horizontal furrowed rows
      const rows = 6;
      const rowH = s / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = r * rowH;
        const grad = ctx.createLinearGradient(0, y0, 0, y0 + rowH);
        if (watered) {
          grad.addColorStop(0, '#2e1808');
          grad.addColorStop(0.28, '#5a3519');
          grad.addColorStop(0.55, '#6a4122');
          grad.addColorStop(0.85, '#3b200d');
          grad.addColorStop(1, '#2a1507');
        } else {
          grad.addColorStop(0, '#633c1e');
          grad.addColorStop(0.28, '#9b673c');
          grad.addColorStop(0.55, '#ad7749');
          grad.addColorStop(0.85, '#784a26');
          grad.addColorStop(1, '#5d371b');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, y0, s, rowH);
      }

      // Organic soil crumbs & moisture highlights
      for (let i = 0; i < 220; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const rad = 1 + rand() * 2.2;
        ctx.fillStyle =
          i % 3 === 0
            ? watered
              ? 'rgba(255,225,195,0.12)'
              : 'rgba(245,210,170,0.18)'
            : 'rgba(30,15,5,0.22)';
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 1, repeatY: 1, wrap: false }
  );
}

export function getCobblePathTexture() {
  return createCanvasTexture(
    'cobble_path',
    256,
    (ctx, s) => {
      const rand = seededRand(404);
      ctx.fillStyle = '#c89e69';
      ctx.fillRect(0, 0, s, s);

      for (let i = 0; i < 48; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const rx = 12 + rand() * 14;
        const ry = 9 + rand() * 10;
        const tone = i % 3 === 0 ? '#e7d4b5' : i % 3 === 1 ? '#d5ba94' : '#bfa078';
        ctx.fillStyle = 'rgba(70,45,20,0.28)';
        ctx.beginPath();
        ctx.ellipse(x + 2, y + 2, rx, ry, rand() * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, rand() * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,250,240,0.25)';
        ctx.beginPath();
        ctx.ellipse(x - 3, y - 2, rx * 0.55, ry * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 4, repeatY: 2, wrap: true }
  );
}

export function getWoodPlanksTexture(baseHex = 0x9a5b28, grainHex = 0x6b3a14) {
  const bHex = hexStr(baseHex);
  const gHex = hexStr(grainHex);
  return createCanvasTexture(
    `wood_${bHex}_${gHex}`,
    256,
    (ctx, s) => {
      const rand = seededRand(505);
      ctx.fillStyle = bHex;
      ctx.fillRect(0, 0, s, s);

      const planks = 5;
      const ph = s / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,220,0.08)' : 'rgba(40,20,5,0.08)';
        ctx.fillRect(0, y, s, ph);

        ctx.strokeStyle = gHex;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();

        // Subtle grain lines
        ctx.lineWidth = 1;
        for (let g = 0; g < 6; g++) {
          const gy = y + 6 + rand() * (ph - 12);
          ctx.strokeStyle = 'rgba(60,30,10,0.22)';
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(s * 0.33, gy + (rand() - 0.5) * 6, s * 0.66, gy + (rand() - 0.5) * 6, s, gy);
          ctx.stroke();
        }
      }
    },
    { repeatX: 1, repeatY: 1, wrap: true }
  );
}

export function getRoofShinglesTexture(baseHex = 0xd9483b) {
  const hex = hexStr(baseHex);
  return createCanvasTexture(
    `shingles_${hex}`,
    256,
    (ctx, s) => {
      const rand = seededRand(606);
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, s, s);

      const rows = 8;
      const cols = 8;
      const rh = s / rows;
      const cw = s / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const cx = c * cw + offset;
          const cy = r * rh;
          ctx.fillStyle = rand() > 0.5 ? 'rgba(255,225,190,0.14)' : 'rgba(90,20,10,0.16)';
          ctx.beginPath();
          ctx.arc(cx + cw * 0.5, cy + rh * 0.55, cw * 0.48, 0, Math.PI);
          ctx.fill();

          ctx.strokeStyle = 'rgba(75,20,12,0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx + cw * 0.5, cy + rh * 0.55, cw * 0.48, 0.1, Math.PI - 0.1);
          ctx.stroke();
        }
      }
    },
    { repeatX: 2, repeatY: 2, wrap: true }
  );
}

export function getPlasterWallTexture() {
  return createCanvasTexture(
    'plaster_wall',
    256,
    (ctx, s) => {
      const rand = seededRand(707);
      ctx.fillStyle = '#fff5de';
      ctx.fillRect(0, 0, s, s);

      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(245,215,165,0.18)' : 'rgba(255,255,250,0.25)';
        ctx.beginPath();
        ctx.arc(rand() * s, rand() * s, 10 + rand() * 24, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 1, repeatY: 1, wrap: true }
  );
}

export function getWaterCausticsTexture() {
  return createCanvasTexture(
    'water_caustics',
    256,
    (ctx, s) => {
      const rand = seededRand(808);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, s, s);

      // Soft azure ripple cells & sunlit caustics (tinted by material color)
      for (let i = 0; i < 36; i++) {
        const x = rand() * s;
        const y = rand() * s;
        const r = 18 + rand() * 26;
        ctx.strokeStyle = 'rgba(180,235,255,0.35)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.62, rand() * Math.PI, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const x = rand() * s;
        const y = rand() * s;
        ctx.fillStyle = 'rgba(215,248,255,0.28)';
        ctx.beginPath();
        ctx.arc(x, y, 4 + rand() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { repeatX: 6, repeatY: 6, wrap: true }
  );
}

export function getTreeBarkTexture() {
  return createCanvasTexture(
    'tree_bark',
    128,
    (ctx, s) => {
      const rand = seededRand(909);
      ctx.fillStyle = '#7c4d25';
      ctx.fillRect(0, 0, s, s);

      for (let i = 0; i < 42; i++) {
        const x = rand() * s;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(55,28,10,0.4)' : 'rgba(195,140,85,0.25)';
        ctx.lineWidth = 1.5 + rand() * 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + (rand() - 0.5) * 8, s * 0.33, x + (rand() - 0.5) * 8, s * 0.66, x, s);
        ctx.stroke();
      }
    },
    { repeatX: 1, repeatY: 1, wrap: true }
  );
}

export function createSkyDomeTexture(zenithHex = 0x4fb8f5, horizonHex = 0xc6f0ff) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { shared: true, canvas };
  updateSkyDomeTexture(tex, zenithHex, horizonHex);
  return tex;
}

export function updateSkyDomeTexture(tex, zenithColor, horizonColor) {
  if (!tex || !tex.userData?.canvas) return;
  const canvas = tex.userData.canvas;
  const ctx = canvas.getContext('2d');
  const zHex = zenithColor instanceof THREE.Color ? `#${zenithColor.getHexString()}` : hexStr(zenithColor);
  const hHex = horizonColor instanceof THREE.Color ? `#${horizonColor.getHexString()}` : hexStr(horizonColor);

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, zHex);
  grad.addColorStop(0.55, hHex);
  grad.addColorStop(1, hHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  tex.needsUpdate = true;
}
