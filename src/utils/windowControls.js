/**
 * Cross-platform Fullscreen & Exit helpers working seamlessly in both
 * browsers and Tauri v2 desktop builds (`Nagavalli12AM.exe`).
 */
export function isTauriApp() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

export function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIPadOs = navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
  return /iPhone|iPad|iPod/i.test(ua) || isIPadOs;
}

export function isStandaloneApp() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.navigator?.standalone === true ||
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: fullscreen)')?.matches
  );
}

let tauriFullscreenCached = false;
let activeIosGuide = null;

export function closeIosFullscreenGuide() {
  activeIosGuide?.remove();
  activeIosGuide = null;
}

export function showIosFullscreenGuide(parent = document.body) {
  closeIosFullscreenGuide();
  try {
    window.scrollTo(0, 1);
  } catch {
    // Ignore scroll lock
  }

  const overlay = document.createElement('div');
  overlay.className = 'ios-fs-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'iPhone Fullscreen Instructions');

  const card = document.createElement('div');
  card.className = 'ios-fs-card';

  const title = document.createElement('h3');
  title.className = 'ios-fs-title';
  title.textContent = 'iPhone Fullscreen Mode';

  const desc = document.createElement('p');
  desc.className = 'ios-fs-desc';
  desc.textContent =
    'Apple disables browser fullscreen buttons inside iPhone tabs. Use either option below for true full screen:';

  const steps = document.createElement('ol');
  steps.className = 'ios-fs-steps';
  for (const html of [
    '<strong>True Fullscreen App (Best):</strong> In Safari, tap <strong>Share</strong> (square with ↑) → <strong>Add to Home Screen</strong> → open <strong>Nagavalli</strong> from your Home Screen.',
    '<strong>Quick Safari Bar Hide:</strong> Rotate to <strong>Landscape</strong>, or tap <strong>aA / Page Menu</strong> in the address bar → <strong>Hide Toolbar</strong>.',
  ]) {
    const li = document.createElement('li');
    li.innerHTML = html;
    steps.appendChild(li);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-start ios-fs-close';
  closeBtn.textContent = 'Got It';
  closeBtn.addEventListener('click', closeIosFullscreenGuide);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeIosFullscreenGuide();
  });

  card.append(title, desc, steps, closeBtn);
  overlay.appendChild(card);
  (parent || document.body).appendChild(overlay);
  activeIosGuide = overlay;
  closeBtn.focus();
}

export function isFullscreenSupported() {
  if (isTauriApp()) return true;
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

export function canOfferFullscreen() {
  if (isFullscreenSupported()) return true;
  return isIosDevice() && !isStandaloneApp();
}

export async function queryFullscreenState() {
  if (isTauriApp()) {
    try {
      const state = await window.__TAURI_INTERNALS__.invoke('is_fullscreen');
      tauriFullscreenCached = Boolean(state);
      return tauriFullscreenCached;
    } catch {
      return tauriFullscreenCached;
    }
  }
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export function isFullscreenActive() {
  if (isTauriApp()) return tauriFullscreenCached;
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export async function toggleFullscreen() {
  if (isTauriApp()) {
    try {
      const next = await window.__TAURI_INTERNALS__.invoke('toggle_fullscreen');
      tauriFullscreenCached = Boolean(next);
      return tauriFullscreenCached;
    } catch {
      // Fall back to DOM Fullscreen API if Tauri invoke fails
    }
  }

  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      return false;
    }

    const target = document.documentElement;
    if (target.requestFullscreen) {
      await target.requestFullscreen();
      return true;
    }
    if (target.webkitRequestFullscreen) {
      target.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Ignore browser fullscreen denial
  }
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export async function exitGame({ onBrowserFallback } = {}) {
  if (isTauriApp()) {
    try {
      await window.__TAURI_INTERNALS__.invoke('exit_game');
      return true;
    } catch {
      // Fall through to window.close
    }
  }

  try {
    window.close();
  } catch {
    // Ignore
  }
  onBrowserFallback?.();
  return false;
}
