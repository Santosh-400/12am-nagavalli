import * as THREE from 'three';
import {
  detectHardwareTier,
  gameSettings,
  getQualityProfile,
  getResolutionPreset,
  setShowFps,
  subscribeSettings,
} from './utils/gameSettings.js';

const TRANSITION_MS = 550;

/**
 * Coordinates transitions and lifecycle across UI and Three.js scenes.
 */
export class SceneManager {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {HTMLElement} options.uiRoot
   * @param {HTMLElement} options.curtain
   */
  constructor({ canvas, uiRoot, curtain }) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.curtain = curtain;

    this.scenes = new Map();
    this.currentScene = null;
    this.currentSceneName = null;
    this.isTransitioning = false;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    detectHardwareTier(this.renderer);
    this.applyQualityProfile();

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    // Live FPS & Frame Time Meter (toggle anytime with F3 or Pause Menu)
    this.fpsEl = document.createElement('div');
    this.fpsEl.className = 'fps-meter';
    this.fpsEl.hidden = !gameSettings.showFps;
    document.body.appendChild(this.fpsEl);

    this.fpsFrameCount = 0;
    this.fpsLastSample = performance.now();
    this.lastRenderedFps = 0;
    this.lastRenderedMs = 0;

    this.unsubscribeSettings = subscribeSettings(() => {
      this.applyQualityProfile();
      this.updateFpsVisibility();
    });

    this.onGlobalKeyDown = (event) => {
      if (event.code === 'F3') {
        event.preventDefault();
        setShowFps(!gameSettings.showFps);
      }
    };
    window.addEventListener('keydown', this.onGlobalKeyDown);

    this.clock = new THREE.Clock();
    this.rafId = null;

    this.handleResize = this.handleResize.bind(this);
    this.handleOrientationChange = () => {
      this.handleResize();
      setTimeout(this.handleResize, 120);
      setTimeout(this.handleResize, 320);
      setTimeout(this.handleResize, 600);
    };
    this.loop = this.loop.bind(this);
    this._lastCssWidth = 0;
    this._lastCssHeight = 0;
    this._lastResPresetId = 'default';

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  applyQualityProfile() {
    const profile = getQualityProfile();
    const resPreset = getResolutionPreset();
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = Math.max(1, Math.round(this.canvas.clientWidth || window.innerWidth));
    const cssHeight = Math.max(1, Math.round(this.canvas.clientHeight || window.innerHeight));
    this._lastCssWidth = cssWidth;
    this._lastCssHeight = cssHeight;
    this._lastResPresetId = resPreset.id;

    if (resPreset.width > 0 && resPreset.height > 0) {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(resPreset.width, resPreset.height, false);
    } else {
      // Allow fractional pixelRatio < 1.0 on CPU/Low laptops for massive fill-rate savings
      const targetRatio =
        profile.pixelRatioCap < 1 ? profile.pixelRatioCap : Math.min(dpr, profile.pixelRatioCap);

      this.renderer.setPixelRatio(targetRatio);
      this.renderer.setSize(cssWidth, cssHeight, false);
    }
    this.canvas.style.width = '';
    this.canvas.style.height = '';

    const shadowChanged =
      this.renderer.shadowMap.enabled !== profile.shadowsEnabled ||
      this.renderer.shadowMap.type !== profile.shadowMapType;
    this.renderer.shadowMap.enabled = profile.shadowsEnabled;
    this.renderer.shadowMap.type = profile.shadowMapType;
    this.renderer.shadowMap.autoUpdate = profile.shadowsEnabled;

    if (shadowChanged && this.currentScene?.threeScene) {
      this.currentScene.threeScene.traverse((obj) => {
        if (obj.isMaterial && obj.needsUpdate !== undefined) {
          obj.needsUpdate = true;
        } else if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m.needsUpdate = true;
        }
      });
    }
  }

  /**
   * Register a named scene instance.
   * @param {string} name
   * @param {object} scene
   */
  register(name, scene) {
    this.scenes.set(name, scene);
  }

  /**
   * Switch to a registered scene with a smooth black fade transition.
   * @param {string} name
   * @param {unknown} [payload]
   */
  async transitionTo(name, payload) {
    if (this.isTransitioning) return;
    const nextScene = this.scenes.get(name);
    if (!nextScene) {
      throw new Error(`Unknown scene: "${name}"`);
    }

    this.isTransitioning = true;

    const shouldFade = this.currentScene !== null;
    if (shouldFade) {
      await this.fadeCurtain(true);
    }

    if (this.currentScene) {
      await this.currentScene.exit?.();
      this.uiRoot.replaceChildren();
    }

    this.currentScene = nextScene;
    this.currentSceneName = name;
    this.updateFpsVisibility();
    this.clock.getDelta();

    await this.currentScene.enter?.(this.getContext(), payload);
    this.handleResize();

    if (shouldFade) {
      await this.fadeCurtain(false);
    }

    this.isTransitioning = false;
  }

  getContext() {
    return {
      manager: this,
      canvas: this.canvas,
      uiRoot: this.uiRoot,
      renderer: this.renderer,
    };
  }

  fadeCurtain(active) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReducedMotion ? 160 : TRANSITION_MS;

    return new Promise((resolve) => {
      this.curtain.classList.toggle('is-active', active);
      setTimeout(resolve, duration);
    });
  }

  handleResize() {
    const width = Math.max(1, Math.round(this.canvas.clientWidth || window.innerWidth));
    const height = Math.max(1, Math.round(this.canvas.clientHeight || window.innerHeight));
    this.applyQualityProfile();
    this.currentScene?.onResize?.(width, height);
  }

  updateFpsVisibility() {
    if (!this.fpsEl) return;
    const isGameplay = ['carDrive', 'mansion'].includes(this.currentSceneName);
    this.fpsEl.hidden = !gameSettings.showFps || !isGameplay;
  }

  updateFpsMeter(now) {
    this.fpsFrameCount++;
    const elapsedMs = now - this.fpsLastSample;
    if (elapsedMs < 350) return;

    const fps = Math.round((this.fpsFrameCount * 1000) / elapsedMs);
    const frameMs = (elapsedMs / this.fpsFrameCount).toFixed(1);
    this.fpsFrameCount = 0;
    this.fpsLastSample = now;

    if (!gameSettings.showFps || !this.fpsEl) return;

    const tierLabel = getQualityProfile().shortLabel;
    this.fpsEl.textContent = `${fps} FPS • ${frameMs} ms • ${tierLabel}`;
    this.fpsEl.classList.toggle('is-good', fps >= 48);
    this.fpsEl.classList.toggle('is-mid', fps >= 28 && fps < 48);
    this.fpsEl.classList.toggle('is-low', fps < 28);
  }

  loop() {
    this.rafId = requestAnimationFrame(this.loop);
    if (this._lastResPresetId === 'default') {
      const cw = Math.round(this.canvas.clientWidth || window.innerWidth);
      const ch = Math.round(this.canvas.clientHeight || window.innerHeight);
      if (cw > 0 && ch > 0 && (cw !== this._lastCssWidth || ch !== this._lastCssHeight)) {
        this.handleResize();
      }
    }
    const now = performance.now();
    this.updateFpsMeter(now);

    const dt = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.elapsedTime;

    if (this.currentScene) {
      this.currentScene.update?.(dt, elapsed);
      const { threeScene, camera } = this.currentScene;
      if (threeScene && camera) {
        this.renderer.render(threeScene, camera);
      }
    }
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.unsubscribeSettings?.();
    window.removeEventListener('keydown', this.onGlobalKeyDown);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.fpsEl?.remove();
    this.currentScene?.exit?.();
    this.renderer.dispose();
  }
}
