import { MusicPlayer, getSharedAudioContext } from '../audio/SoundManager.js';
import { playMenuStartSting } from '../audio/ProceduralAudio.js';
import {
  QUALITY_PROFILES,
  RESOLUTION_PRESETS,
  gameSettings,
  setQualityMode,
  setResolutionMode,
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
 * Dark, atmospheric Main Menu for "12:00 AM: NAGAVALLI".
 */
export class MainMenu {
  constructor() {
    this.container = null;
    this.startBtn = null;
    this.fullscreenBtn = null;
    this.creditsBtn = null;
    this.exitBtn = null;
    this.music = null;
    this.audioPill = null;
    this.onStartClick = null;
    this.onFullscreenClick = null;
    this.onCreditsClick = null;
    this.onExitClick = null;
    this.onFullscreenChange = null;
  }

  enter({ manager, canvas, uiRoot }, payload = {}) {
    canvas.style.visibility = 'hidden';

    const root = document.createElement('section');
    root.className = 'main-menu';
    root.setAttribute('aria-label', 'Main Menu');

    const vignette = document.createElement('div');
    vignette.className = 'main-menu__vignette';
    vignette.setAttribute('aria-hidden', 'true');

    const content = document.createElement('div');
    content.className = 'main-menu__content';

    const clockLabel = document.createElement('p');
    clockLabel.className = 'main-menu__clock';
    clockLabel.textContent = '07:45 PM • Outskirts of Nagavalli';

    const title = document.createElement('h1');
    title.className = 'main-menu__title';
    title.textContent = '12:00 AM: NAGAVALLI';

    const divider = document.createElement('div');
    divider.className = 'main-menu__divider';
    divider.setAttribute('aria-hidden', 'true');

    const tagline = document.createElement('p');
    tagline.className = 'main-menu__tagline';
    tagline.textContent =
      'The broker gave you the key and refused to stay past dusk. Whatever waits inside the manor does not sleep past midnight.';

    const startButton = document.createElement('button');
    startButton.type = 'button';
    startButton.className = 'btn-start';
    startButton.textContent = 'Start Game';

    const secondaryRow = document.createElement('div');
    secondaryRow.className = 'main-menu__actions';

    const fullscreenButton = document.createElement('button');
    fullscreenButton.type = 'button';
    fullscreenButton.className = 'btn-ghost main-menu__sub-btn';
    const syncFsLabel = (active) => {
      fullscreenButton.textContent = active ? 'Exit Fullscreen' : 'Fullscreen';
    };
    syncFsLabel(isFullscreenActive());
    queryFullscreenState().then((active) => {
      if (this.fullscreenBtn === fullscreenButton) syncFsLabel(active);
    });

    const creditsButton = document.createElement('button');
    creditsButton.type = 'button';
    creditsButton.className = 'btn-ghost main-menu__sub-btn';
    creditsButton.textContent = 'Credits';

    const exitButton = document.createElement('button');
    exitButton.type = 'button';
    exitButton.className = 'btn-ghost main-menu__sub-btn main-menu__sub-btn--exit';
    exitButton.textContent = 'Exit Game';

    secondaryRow.append(
      ...(canOfferFullscreen() ? [fullscreenButton] : []),
      creditsButton,
      exitButton
    );

    const perfRow = document.createElement('div');
    perfRow.className = 'main-menu__perf';

    const qualityGroup = document.createElement('label');
    qualityGroup.className = 'main-menu__perf-pair';
    const perfLabel = document.createElement('span');
    perfLabel.textContent = 'Graphics:';
    const perfSelect = document.createElement('select');
    perfSelect.id = 'menu-quality';
    perfSelect.name = 'quality';
    perfSelect.className = 'main-menu__select';
    for (const [val, label] of [
      ['auto', `Auto (${QUALITY_PROFILES[gameSettings.detectedTier]?.shortLabel || 'MED'})`],
      ['low', 'Low (CPU / Battery)'],
      ['medium', 'Medium (Laptop iGPU)'],
      ['high', 'High (Dedicated GPU)'],
    ]) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      if (gameSettings.qualityMode === val) opt.selected = true;
      perfSelect.appendChild(opt);
    }
    perfSelect.addEventListener('change', () => setQualityMode(perfSelect.value));
    qualityGroup.append(perfLabel, perfSelect);

    const resGroup = document.createElement('label');
    resGroup.className = 'main-menu__perf-pair';
    const resLabel = document.createElement('span');
    resLabel.textContent = 'Resolution:';
    const resSelect = document.createElement('select');
    resSelect.id = 'menu-resolution';
    resSelect.name = 'resolution';
    resSelect.className = 'main-menu__select';
    const nativeW = Math.round(window.innerWidth * (window.devicePixelRatio || 1));
    const nativeH = Math.round(window.innerHeight * (window.devicePixelRatio || 1));
    for (const preset of RESOLUTION_PRESETS) {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent =
        preset.id === 'default' ? `Default (${nativeW}×${nativeH})` : preset.label;
      if (gameSettings.resolutionMode === preset.id) opt.selected = true;
      resSelect.appendChild(opt);
    }
    resSelect.addEventListener('change', () => setResolutionMode(resSelect.value));
    resGroup.append(resLabel, resSelect);

    perfRow.append(qualityGroup, resGroup);

    const hint = document.createElement('p');
    hint.className = 'main-menu__hint';
    hint.textContent =
      'Use headphones and a darkened room. Press [F3] for FPS • [P/ESC] Pause & Settings.';

    this.onStartClick = () => {
      startButton.disabled = true;
      getSharedAudioContext();
      this.music?.stop();
      playMenuStartSting();
      manager.transitionTo('cutscene', {
        src: '/videos/haveli_intro_cutscene_1080p.mp4',
        title: 'ACT 0 — THE BROKER’S KEY',
        subtitle: 'Driving out past the farmland before night swallows the road...',
        onComplete: () => manager.transitionTo('carDrive'),
      });
    };
    startButton.addEventListener('click', this.onStartClick);

    this.onFullscreenClick = async () => {
      if (!isFullscreenSupported()) {
        showIosFullscreenGuide(root);
        return;
      }
      const active = await toggleFullscreen();
      syncFsLabel(active);
    };
    fullscreenButton.addEventListener('click', this.onFullscreenClick);

    this.onFullscreenChange = () => {
      syncFsLabel(isFullscreenActive());
    };
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', this.onFullscreenChange);

    this.onCreditsClick = () => {
      getSharedAudioContext();
      this.music?.stop();
      manager.transitionTo('credits');
    };
    creditsButton.addEventListener('click', this.onCreditsClick);

    this.onExitClick = () => {
      this.music?.stop();
      exitGame({
        onBrowserFallback: () => {
          hint.textContent = 'Please close this browser tab to exit the game.';
        },
      });
    };
    exitButton.addEventListener('click', this.onExitClick);

    const audioPill = document.createElement('button');
    audioPill.type = 'button';
    audioPill.className = 'btn-ghost audio-unlock-pill';
    audioPill.hidden = true;
    audioPill.textContent = '♪ Click anywhere to enable Menu Music';
    audioPill.addEventListener('click', () => {
      getSharedAudioContext();
      this.music?.start();
    });

    this.music = new MusicPlayer('/audio/main_menu_theme.mp3', {
      volume: 0.72,
      loop: true,
      onBlocked: () => {
        audioPill.hidden = false;
      },
      onPlaying: () => {
        audioPill.hidden = true;
      },
    });
    this.music.start();

    content.append(
      clockLabel,
      title,
      divider,
      tagline,
      startButton,
      secondaryRow,
      perfRow,
      hint
    );
    root.append(vignette, content, audioPill);
    uiRoot.appendChild(root);

    this.container = root;
    this.audioPill = audioPill;
    this.startBtn = startButton;
    this.fullscreenBtn = fullscreenButton;
    this.creditsBtn = creditsButton;
    this.exitBtn = exitButton;
    startButton.focus();
  }

  exit() {
    closeIosFullscreenGuide();
    this.music?.dispose();
    this.music = null;
    this.audioPill = null;
    if (this.onFullscreenChange) {
      document.removeEventListener('fullscreenchange', this.onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', this.onFullscreenChange);
    }
    if (this.startBtn && this.onStartClick) {
      this.startBtn.removeEventListener('click', this.onStartClick);
    }
    if (this.fullscreenBtn && this.onFullscreenClick) {
      this.fullscreenBtn.removeEventListener('click', this.onFullscreenClick);
    }
    if (this.creditsBtn && this.onCreditsClick) {
      this.creditsBtn.removeEventListener('click', this.onCreditsClick);
    }
    if (this.exitBtn && this.onExitClick) {
      this.exitBtn.removeEventListener('click', this.onExitClick);
    }
    this.container?.remove();
    this.container = null;
    this.startBtn = null;
    this.fullscreenBtn = null;
    this.creditsBtn = null;
    this.exitBtn = null;
    this.onStartClick = null;
    this.onFullscreenClick = null;
    this.onCreditsClick = null;
    this.onExitClick = null;
    this.onFullscreenChange = null;
  }
}
