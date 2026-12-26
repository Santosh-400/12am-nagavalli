/**
 * Cross-platform Fullscreen & Exit helpers working seamlessly in both
 * browsers and Tauri v2 desktop builds (`Nagavalli12AM.exe`).
 */
export function isTauriApp() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

let tauriFullscreenCached = false;

export function isFullscreenSupported() {
  if (isTauriApp()) return true;
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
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
