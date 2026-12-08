import * as THREE from 'three';

const geometryCache = new Map();
const materialCache = new Map();
const textureCache = new Map();

export function getSharedGeometry(key, factory) {
  if (!geometryCache.has(key)) {
    const geo = factory();
    geo.userData.shared = true;
    geometryCache.set(key, geo);
  }
  return geometryCache.get(key);
}

export function getSharedMaterial(key, factory) {
  if (!materialCache.has(key)) {
    const mat = factory();
    mat.userData.shared = true;
    materialCache.set(key, mat);
  }
  return materialCache.get(key);
}

export function getSharedTexture(key, factory) {
  if (!textureCache.has(key)) {
    const tex = factory();
    tex.userData = { ...(tex.userData || {}), shared: true };
    textureCache.set(key, tex);
  }
  return textureCache.get(key);
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && !obj.geometry.userData?.shared) {
      obj.geometry.dispose();
    }
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    materials.forEach((mat) => {
      if (!mat) return;
      ['map', 'bumpMap', 'roughnessMap'].forEach((prop) => {
        if (mat[prop] && !mat[prop].userData?.shared) {
          mat[prop].dispose();
        }
      });
      if (!mat.userData?.shared) {
        mat.dispose();
      }
    });
  });
}

export function createTextSprite(text, bgColor = 'rgba(255,255,255,0.92)', textColor = '#1e293b') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(12, 10, 232, 44, 22);
  } else {
    ctx.rect(12, 10, 232, 44);
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text).slice(0, 18), 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.55, 1);
  return sprite;
}
