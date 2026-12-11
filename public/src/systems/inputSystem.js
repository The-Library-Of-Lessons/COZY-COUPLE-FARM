import { unlockAudio } from './audioSystem.js';

let joyX = 0;
let joyY = 0;
let activeTouchId = null;
const keys = {};

export function initInput(onActionKey) {
  const zone = document.getElementById('joystick-zone');
  const knob = document.getElementById('joystick-knob');
  const maxR = 44;

  const updateStick = (clientX, clientY) => {
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joyX = dx / maxR;
    joyY = dy / maxR;
  };

  const resetStick = () => {
    activeTouchId = null;
    joyX = 0;
    joyY = 0;
    knob.style.transform = 'translate(0px, 0px)';
  };

  zone.addEventListener('pointerdown', (e) => {
    unlockAudio();
    zone.setPointerCapture(e.pointerId);
    activeTouchId = e.pointerId;
    updateStick(e.clientX, e.clientY);
  });

  zone.addEventListener('pointermove', (e) => {
    if (activeTouchId === e.pointerId) updateStick(e.clientX, e.clientY);
  });

  zone.addEventListener('pointerup', (e) => {
    if (activeTouchId === e.pointerId) resetStick();
  });

  zone.addEventListener('pointercancel', resetStick);

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'KeyE') {
      e.preventDefault();
      if (typeof onActionKey === 'function') onActionKey();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });
}

export function getMoveVector() {
  let mx = joyX;
  let mz = joyY;
  if (keys.KeyW || keys.ArrowUp) mz -= 1;
  if (keys.KeyS || keys.ArrowDown) mz += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1;
  if (keys.KeyD || keys.ArrowRight) mx += 1;
  const len = Math.hypot(mx, mz);
  if (len > 1) {
    mx /= len;
    mz /= len;
  }
  return { mx, mz };
}
