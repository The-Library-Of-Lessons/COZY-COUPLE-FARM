import { getSeasonConfig } from '../config/seasons.js';
import { getIslandAtPosition } from '../core/archipelago.js';
import { AppState } from '../core/store.js';
import { getForageObjects } from '../world/forageRenderer.js';

let containerEl = null;
let backdropEl = null;
let canvasEl = null;
let labelEl = null;
let zoomIconEl = null;
let ctx = null;
let expanded = false;
let lastDrawAt = 0;

function setExpanded(next) {
  expanded = Boolean(next);
  if (!containerEl || !backdropEl || !zoomIconEl) return;
  containerEl.classList.toggle('expanded', expanded);
  backdropEl.classList.toggle('hidden', !expanded);
  zoomIconEl.textContent = expanded ? '✕' : '🔍';
  drawMinimap();
}

export function initMinimapUi() {
  containerEl = document.getElementById('minimap-container');
  backdropEl = document.getElementById('minimap-backdrop');
  canvasEl = document.getElementById('minimap-canvas');
  labelEl = document.getElementById('minimap-location-label');
  zoomIconEl = document.getElementById('minimap-toggle-icon');

  if (!containerEl || !canvasEl) return;
  ctx = canvasEl.getContext('2d');

  containerEl.addEventListener('click', (e) => {
    e.stopPropagation();
    setExpanded(!expanded);
  });

  if (backdropEl) {
    backdropEl.addEventListener('click', () => setExpanded(false));
  }

  drawMinimap();
}

function worldToMap(wx, wz, size, maxExtent) {
  const half = size * 0.5;
  const scale = (size * 0.44) / maxExtent;
  return {
    x: half + wx * scale,
    y: half + wz * scale,
    scale
  };
}

function drawMinimap() {
  if (!ctx || !canvasEl) return;
  const arch = AppState.archipelago;
  if (!arch || !Array.isArray(arch.islands)) return;

  const size = canvasEl.width;
  const maxExtent = arch.islands.reduce(
    (acc, isl) => Math.max(acc, Math.hypot(isl.cx, isl.cz) + isl.radius + 4),
    78
  );

  // 1. Ocean backdrop
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.45, 8, size * 0.5, size * 0.5, size * 0.65);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle compass / wave ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  // 2. Wooden bridges
  const { scale } = worldToMap(0, 0, size, maxExtent);
  (arch.bridges || []).forEach((b) => {
    const start = worldToMap(b.sx, b.sz, size, maxExtent);
    const end = worldToMap(b.ex, b.ez, size, maxExtent);

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(4, b.halfWidth * 2 * scale + 2.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = Math.max(2.5, b.halfWidth * 2 * scale);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  });

  // 3. Five Islands
  arch.islands.forEach((isl) => {
    const season = getSeasonConfig(isl.seasonId);
    const pos = worldToMap(isl.cx, isl.cz, size, maxExtent);
    const r = Math.max(12, isl.radius * scale);

    // Sandy beach halo
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Island fill
    ctx.fillStyle = season.minimapColor || '#4ca638';
    ctx.strokeStyle = season.minimapBorder || '#166534';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Emoji icon
    ctx.font = `${expanded ? 17 : 13}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(season.icon, pos.x, pos.y + 0.5);

    if (expanded) {
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = 'rgba(20, 15, 10, 0.75)';
      ctx.lineWidth = 3;
      ctx.strokeText(season.name.replace(' Island', ''), pos.x, pos.y + r + 10);
      ctx.fillText(season.name.replace(' Island', ''), pos.x, pos.y + r + 10);
    }
  });

  // 4. Active forage sparkles
  const forageObjs = Object.values(getForageObjects() || {});
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 1;
  forageObjs.forEach((f) => {
    const fp = worldToMap(f.x, f.z, size, maxExtent);
    ctx.beginPath();
    ctx.arc(fp.x, fp.y, expanded ? 3.2 : 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // 5. Remote partner(s)
  Object.values(AppState.remotePlayers || {}).forEach((rp) => {
    const pPos = worldToMap(rp.x || 0, rp.z || 0, size, maxExtent);
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pPos.x, pPos.y, expanded ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (expanded && rp.name) {
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.fillStyle = '#ffe4e6';
      ctx.strokeStyle = 'rgba(136, 19, 55, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.strokeText(rp.name, pPos.x, pPos.y - 10);
      ctx.fillText(rp.name, pPos.x, pPos.y - 10);
    }
  });

  // 6. Local player directional arrow
  const lp = AppState.localPlayer;
  const lPos = worldToMap(lp.x || 0, lp.z || 0, size, maxExtent);
  const arrowSize = expanded ? 7.5 : 6;
  // In world coordinates, rotY = atan2(mx, mz); forward vector is (sin(rotY), cos(rotY))
  const fx = Math.sin(lp.rotY || 0);
  const fz = Math.cos(lp.rotY || 0);
  const rx = fz;
  const rz = -fx;

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lPos.x + fx * arrowSize * 1.25, lPos.y + fz * arrowSize * 1.25);
  ctx.lineTo(lPos.x - fx * arrowSize * 0.75 + rx * arrowSize * 0.75, lPos.y - fz * arrowSize * 0.75 + rz * arrowSize * 0.75);
  ctx.lineTo(lPos.x - fx * arrowSize * 0.35, lPos.y - fz * arrowSize * 0.35);
  ctx.lineTo(lPos.x - fx * arrowSize * 0.75 - rx * arrowSize * 0.75, lPos.y - fz * arrowSize * 0.75 - rz * arrowSize * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (labelEl) {
    const loc = getIslandAtPosition(lp.x || 0, lp.z || 0, arch);
    labelEl.textContent = `${loc.icon} ${loc.name}`;
  }
}

export function updateMinimap(now = Date.now()) {
  if (!ctx || !containerEl) return;
  const hudHidden = document.getElementById('hud-layer')?.classList.contains('hidden');
  if (hudHidden) return;
  if (now - lastDrawAt < 65) return;
  lastDrawAt = now;
  drawMinimap();
}
