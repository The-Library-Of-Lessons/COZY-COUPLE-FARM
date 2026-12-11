import { emit } from '../core/store.js';

export function isFullscreenSupported() {
  const el = document.documentElement;
  return Boolean(
    (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      (el.requestFullscreen || el.webkitRequestFullscreen)
  );
}

export function isFullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export function isIosSafari() {
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIos;
}

export function isStandaloneMode() {
  return Boolean(
    window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches)
  );
}

export async function enterFullscreen({ lockLandscape = true } = {}) {
  const docEl = document.documentElement;
  try {
    if (!isFullscreenActive()) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen({ navigationUI: 'hide' });
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen();
      }
    }
  } catch {
    // Ignore browser rejection when fullscreen is unavailable or blocked
  }

  if (lockLandscape && screen.orientation && typeof screen.orientation.lock === 'function') {
    try {
      await screen.orientation.lock('landscape');
    } catch {
      // Best-effort landscape lock (desktop / iOS ignore safely)
    }
  }
}

export async function exitFullscreen() {
  try {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit errors
  }
}

export async function toggleFullscreen() {
  if (isFullscreenActive()) {
    await exitFullscreen();
    return;
  }

  if (isFullscreenSupported()) {
    await enterFullscreen({ lockLandscape: true });
    return;
  }

  if (isIosSafari() && !isStandaloneMode()) {
    const iosModal = document.getElementById('ios-fullscreen-modal');
    if (iosModal) {
      iosModal.classList.remove('hidden');
      return;
    }
  }

  emit('ui:toast', '⛶ Tap your browser menu → Add to Home Screen for fullscreen!');
}

function syncFullscreenButtons() {
  const active = isFullscreenActive() || isStandaloneMode();
  const hudBtn = document.getElementById('toggle-fullscreen-btn');
  if (hudBtn) {
    hudBtn.textContent = active ? '🗗' : '⛶';
    hudBtn.title = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
  }
  const lobbyBtn = document.getElementById('lobby-fullscreen-btn');
  if (lobbyBtn) {
    lobbyBtn.textContent = active ? '🗗 Exit Full' : '⛶ Fullscreen';
  }
}

export function initFullscreenUi() {
  const hudBtn = document.getElementById('toggle-fullscreen-btn');
  if (hudBtn) hudBtn.addEventListener('click', () => toggleFullscreen());

  const lobbyBtn = document.getElementById('lobby-fullscreen-btn');
  if (lobbyBtn) lobbyBtn.addEventListener('click', () => toggleFullscreen());

  const closeIosBtn = document.getElementById('close-ios-fs-btn');
  const iosModal = document.getElementById('ios-fullscreen-modal');
  if (closeIosBtn && iosModal) {
    closeIosBtn.addEventListener('click', () => iosModal.classList.add('hidden'));
  }

  document.addEventListener('fullscreenchange', () => {
    syncFullscreenButtons();
    window.dispatchEvent(new Event('resize'));
  });
  document.addEventListener('webkitfullscreenchange', () => {
    syncFullscreenButtons();
    window.dispatchEvent(new Event('resize'));
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      window.dispatchEvent(new Event('resize'));
    });
  }

  syncFullscreenButtons();
}
