import { gameSettings } from '../utils/gameSettings.js';

/**
 * Fullscreen HTML5 video cutscene overlay with [Skip] button and a safe
 * 3-second dark placeholder fallback when the MP4 file is missing.
 */
export class VideoCutscene {
  constructor() {
    this.overlay = null;
    this.videoEl = null;
    this.skipBtn = null;
    this.fallbackTimer = null;
    this.loadTimeout = null;
    this.onKeyDown = null;
    this.finished = false;
    this.onCompleteCallback = null;
  }

  /**
   * SceneManager lifecycle entry when used as a registered scene.
   */
  enter({ uiRoot }, payload = {}) {
    this.play({
      parent: uiRoot,
      src: payload.src ?? '/videos/haveli_intro_cutscene_1080p.mp4',
      title: payload.title ?? 'Cutscene',
      subtitle: payload.subtitle ?? '',
      durationMs: payload.durationMs ?? 3000,
      onComplete: payload.onComplete,
    });
  }

  exit() {
    this.cleanup();
  }

  /**
   * Mounts and plays a cutscene overlay, invoking onComplete when finished or skipped.
   * Can be invoked standalone (e.g. mid-scene) or via SceneManager.
   */
  play({ parent = document.body, src, title, subtitle = '', durationMs = 3000, onComplete }) {
    this.cleanup();
    this.finished = false;
    this.onCompleteCallback = onComplete;
    this.placeholderDurationMs = durationMs;

    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    const overlay = document.createElement('section');
    overlay.className = 'cutscene-overlay';
    overlay.setAttribute('aria-label', title);

    const video = document.createElement('video');
    video.className = 'cutscene-overlay__video';
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.preload = 'auto';

    const unmuteBtn = document.createElement('button');
    unmuteBtn.type = 'button';
    unmuteBtn.className = 'btn-ghost audio-unlock-pill';
    unmuteBtn.hidden = true;
    unmuteBtn.textContent = '🔊 Tap to Unmute Cutscene';
    unmuteBtn.addEventListener('click', () => {
      if (!this.videoEl) return;
      this.videoEl.muted = false;
      this.videoEl.volume = gameSettings.masterVolume;
      this.videoEl.play().catch(() => {});
      unmuteBtn.hidden = true;
    });

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'btn-ghost cutscene-overlay__skip';
    skipBtn.textContent = '[Skip]';
    skipBtn.addEventListener('click', () => this.complete());

    overlay.append(video, unmuteBtn, skipBtn);
    parent.appendChild(overlay);

    this.overlay = overlay;
    this.videoEl = video;
    this.unmuteBtn = unmuteBtn;
    this.skipBtn = skipBtn;

    this.onKeyDown = (event) => {
      if (event.key === 'Escape' || event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        this.complete();
      }
    };
    window.addEventListener('keydown', this.onKeyDown);
    skipBtn.focus();

    this.startPlaybackOrFallback(src, title, subtitle);
  }

  async startPlaybackOrFallback(src, title, subtitle) {
    // Probe the URL first so Vite's SPA HTML fallback or 404 triggers placeholder cleanly,
    // while allowing generic binary/stream MIME types returned by desktop webview asset hosts.
    try {
      const response = await fetch(src, { method: 'HEAD' });
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!response.ok || contentType.includes('text/html')) {
        this.showPlaceholder(title, subtitle);
        return;
      }
    } catch {
      this.showPlaceholder(title, subtitle);
      return;
    }

    if (this.finished || !this.videoEl) return;

    this.videoEl.src = src;
    this.videoEl.volume = gameSettings.masterVolume;
    const clearStallTimer = () => {
      clearTimeout(this.loadTimeout);
      this.loadTimeout = null;
    };
    this.videoEl.addEventListener('loadeddata', clearStallTimer, { once: true });
    this.videoEl.addEventListener('playing', clearStallTimer, { once: true });
    this.videoEl.addEventListener('ended', () => this.complete(), { once: true });
    this.videoEl.addEventListener('error', () => this.showPlaceholder(title, subtitle), {
      once: true,
    });

    this.loadTimeout = setTimeout(() => {
      if (this.videoEl && this.videoEl.readyState === 0 && !this.finished) {
        this.showPlaceholder(title, subtitle);
      }
    }, 12000);

    try {
      await this.videoEl.play();
    } catch {
      // Retry muted if unmuted autoplay was blocked by browser policy (e.g. iOS Safari)
      if (!this.videoEl || this.finished) return;
      this.videoEl.muted = true;
      if (this.unmuteBtn) this.unmuteBtn.hidden = false;
      try {
        await this.videoEl.play();
      } catch {
        this.showPlaceholder(title, subtitle);
      }
    }
  }

  showPlaceholder(title, subtitle) {
    if (this.finished || !this.overlay) return;
    clearTimeout(this.loadTimeout);
    clearTimeout(this.fallbackTimer);

    if (this.videoEl) {
      this.videoEl.remove();
      this.videoEl = null;
    }
    if (this.unmuteBtn) {
      this.unmuteBtn.hidden = true;
    }

    const existing = this.overlay.querySelector('.cutscene-placeholder');
    if (existing) return;

    const card = document.createElement('div');
    card.className = 'cutscene-placeholder';

    const eyebrow = document.createElement('span');
    eyebrow.className = 'cutscene-placeholder__tag';
    eyebrow.textContent = 'Cutscene Placeholder';

    const heading = document.createElement('h2');
    heading.className = 'cutscene-placeholder__title';
    heading.textContent = title;

    const sub = document.createElement('p');
    sub.className = 'cutscene-placeholder__subtitle';
    sub.textContent = subtitle || 'Continuing in 3 seconds...';

    const bar = document.createElement('div');
    bar.className = 'cutscene-placeholder__bar';
    const fill = document.createElement('div');
    fill.className = 'cutscene-placeholder__bar-fill';
    const ms = this.placeholderDurationMs || 3000;
    fill.style.animationDuration = `${ms}ms`;
    bar.appendChild(fill);

    card.append(eyebrow, heading, sub, bar);
    this.overlay.prepend(card);

    this.fallbackTimer = setTimeout(() => {
      this.complete();
    }, ms);
  }

  complete() {
    if (this.finished) return;
    this.finished = true;
    const cb = this.onCompleteCallback;
    this.cleanup();
    cb?.();
  }

  cleanup() {
    clearTimeout(this.fallbackTimer);
    clearTimeout(this.loadTimeout);
    this.fallbackTimer = null;
    this.loadTimeout = null;

    if (this.onKeyDown) {
      window.removeEventListener('keydown', this.onKeyDown);
      this.onKeyDown = null;
    }

    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
      this.videoEl = null;
    }

    this.overlay?.remove();
    this.overlay = null;
    this.skipBtn = null;
    this.onCompleteCallback = null;
  }
}
