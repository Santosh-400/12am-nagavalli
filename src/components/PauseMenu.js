import {
  QUALITY_PROFILES,
  RESOLUTION_PRESETS,
  gameSettings,
  setMasterVolume,
  setMouseSensitivity,
  setQualityMode,
  setResolutionMode,
  setShowFps,
} from '../utils/gameSettings.js';
import {
  canOfferFullscreen,
  closeIosFullscreenGuide,
  exitGame,
  isFullscreenActive,
  isFullscreenSupported,
  queryFullscreenState,
  showIosFullscreenGuide,
  toggleFullscreen,
} from '../utils/windowControls.js';

/**
 * In-game Pause Menu overlay (ESC / P) with Mouse Sensitivity, Audio Volume,
 * Resume, Restart, and Main Menu actions.
 */
export class PauseMenu {
  constructor(uiRoot, { onResume, onRestart, onMainMenu }) {
    this.uiRoot = uiRoot;
    this.onResume = onResume;
    this.onRestart = onRestart;
    this.onMainMenu = onMainMenu;

    this.overlay = null;
    this.isOpen = false;
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;

    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    const overlay = document.createElement('section');
    overlay.className = 'pause-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Pause Menu');

    const card = document.createElement('div');
    card.className = 'pause-card';

    const title = document.createElement('h2');
    title.className = 'pause-card__title';
    title.textContent = 'Paused';

    // Mouse Sensitivity slider
    const sensRow = document.createElement('label');
    sensRow.className = 'pause-setting';

    const sensHeader = document.createElement('div');
    sensHeader.className = 'pause-setting__header';
    const sensLabel = document.createElement('span');
    sensLabel.textContent = 'Mouse Sensitivity';
    const sensValue = document.createElement('span');
    sensValue.textContent = `${(gameSettings.mouseSensitivity * 1000).toFixed(1)}`;
    sensHeader.append(sensLabel, sensValue);

    const sensInput = document.createElement('input');
    sensInput.type = 'range';
    sensInput.min = '0.0005';
    sensInput.max = '0.005';
    sensInput.step = '0.0001';
    sensInput.value = String(gameSettings.mouseSensitivity);
    sensInput.addEventListener('input', () => {
      setMouseSensitivity(sensInput.value);
      sensValue.textContent = `${(gameSettings.mouseSensitivity * 1000).toFixed(1)}`;
    });
    sensRow.append(sensHeader, sensInput);

    // Audio Volume slider
    const volRow = document.createElement('label');
    volRow.className = 'pause-setting';

    const volHeader = document.createElement('div');
    volHeader.className = 'pause-setting__header';
    const volLabel = document.createElement('span');
    volLabel.textContent = 'Audio Volume';
    const volValue = document.createElement('span');
    volValue.textContent = `${Math.round(gameSettings.masterVolume * 100)}%`;
    volHeader.append(volLabel, volValue);

    const volInput = document.createElement('input');
    volInput.type = 'range';
    volInput.min = '0';
    volInput.max = '1';
    volInput.step = '0.02';
    volInput.value = String(gameSettings.masterVolume);
    volInput.addEventListener('input', () => {
      setMasterVolume(volInput.value);
      volValue.textContent = `${Math.round(gameSettings.masterVolume * 100)}%`;
    });
    volRow.append(volHeader, volInput);

    // Graphics Quality Preset (Auto / Low CPU / Medium / High)
    const qualityRow = document.createElement('div');
    qualityRow.className = 'pause-setting';

    const qualityHeader = document.createElement('div');
    qualityHeader.className = 'pause-setting__header';
    const qualityLabel = document.createElement('span');
    qualityLabel.textContent = 'Graphics / CPU Mode';
    const detectedShort = QUALITY_PROFILES[gameSettings.detectedTier]?.shortLabel || 'MED';
    const qualitySub = document.createElement('span');
    qualitySub.className = 'pause-setting__sub';
    qualitySub.textContent = `Auto: ${detectedShort}`;
    qualityHeader.append(qualityLabel, qualitySub);

    const qualitySelect = document.createElement('select');
    qualitySelect.id = 'pause-quality';
    qualitySelect.name = 'quality';
    qualitySelect.className = 'pause-select';
    const options = [
      ['auto', `Auto (${QUALITY_PROFILES[gameSettings.detectedTier]?.label || 'Balanced'})`],
      ['low', 'Low (CPU / Battery Saver)'],
      ['medium', 'Medium (Laptop iGPU)'],
      ['high', 'High (Dedicated GPU)'],
    ];
    for (const [val, label] of options) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      if (gameSettings.qualityMode === val) opt.selected = true;
      qualitySelect.appendChild(opt);
    }
    qualitySelect.addEventListener('change', () => {
      setQualityMode(qualitySelect.value);
    });
    qualityRow.append(qualityHeader, qualitySelect);

    // Resolution selector
    const resRow = document.createElement('div');
    resRow.className = 'pause-setting';

    const resHeader = document.createElement('div');
    resHeader.className = 'pause-setting__header';
    const resLabel = document.createElement('span');
    resLabel.textContent = 'Resolution';
    const nativeW = Math.round(window.innerWidth * (window.devicePixelRatio || 1));
    const nativeH = Math.round(window.innerHeight * (window.devicePixelRatio || 1));
    const resSub = document.createElement('span');
    resSub.className = 'pause-setting__sub';
    resSub.textContent = `Current: ${nativeW}×${nativeH}`;
    resHeader.append(resLabel, resSub);

    const resSelect = document.createElement('select');
    resSelect.id = 'pause-resolution';
    resSelect.name = 'resolution';
    resSelect.className = 'pause-select';
    for (const preset of RESOLUTION_PRESETS) {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent =
        preset.id === 'default' ? `Default (${nativeW}×${nativeH})` : preset.label;
      if (gameSettings.resolutionMode === preset.id) opt.selected = true;
      resSelect.appendChild(opt);
    }
    resSelect.addEventListener('change', () => {
      setResolutionMode(resSelect.value);
    });
    resRow.append(resHeader, resSelect);

    // Show FPS toggle
    const fpsRow = document.createElement('label');
    fpsRow.className = 'pause-toggle';
    const fpsCheck = document.createElement('input');
    fpsCheck.type = 'checkbox';
    fpsCheck.checked = gameSettings.showFps;
    fpsCheck.addEventListener('change', () => {
      setShowFps(fpsCheck.checked);
    });
    const fpsText = document.createElement('span');
    fpsText.textContent = 'Show Live FPS Meter [F3]';
    fpsRow.append(fpsCheck, fpsText);

    // Action buttons
    const actions = document.createElement('div');
    actions.className = 'pause-actions';

    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'btn-start pause-actions__primary';
    resumeBtn.textContent = 'Resume';
    resumeBtn.addEventListener('click', () => {
      this.close();
      this.onResume?.();
    });

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'btn-ghost';
    restartBtn.textContent = 'Restart';
    restartBtn.addEventListener('click', () => {
      this.close();
      this.onRestart?.();
    });

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'btn-ghost';
    menuBtn.textContent = 'Main Menu';
    menuBtn.addEventListener('click', () => {
      this.close();
      this.onMainMenu?.();
    });

    const fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.className = 'btn-ghost';
    const syncFs = (active) => {
      fsBtn.textContent = active ? 'Exit Fullscreen' : 'Fullscreen';
    };
    syncFs(isFullscreenActive());
    queryFullscreenState().then((active) => {
      if (this.isOpen) syncFs(active);
    });
    fsBtn.addEventListener('click', async () => {
      if (!isFullscreenSupported()) {
        showIosFullscreenGuide(this.overlay);
        return;
      }
      const active = await toggleFullscreen();
      syncFs(active);
    });

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'btn-ghost pause-actions__exit';
    exitBtn.textContent = 'Exit Game';
    exitBtn.addEventListener('click', () => {
      exitGame({
        onBrowserFallback: () => {
          exitBtn.textContent = 'Close tab to exit';
        },
      });
    });

    actions.append(
      resumeBtn,
      ...(canOfferFullscreen() ? [fsBtn] : []),
      restartBtn,
      menuBtn,
      exitBtn
    );
    card.append(title, sensRow, volRow, qualityRow, resRow, fpsRow, actions);
    overlay.appendChild(card);
    this.uiRoot.appendChild(overlay);

    this.overlay = overlay;
    resumeBtn.focus();
  }

  close() {
    if (!this.isOpen) return;
    closeIosFullscreenGuide();
    this.isOpen = false;
    this.overlay?.remove();
    this.overlay = null;
  }

  destroy() {
    this.close();
  }
}
