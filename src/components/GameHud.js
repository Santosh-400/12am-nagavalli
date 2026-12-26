/**
 * Minimal atmospheric HUD overlay:
 * - Top-left: In-game clock
 * - Bottom-center: Context interaction prompt
 * - Bottom-right: Flashlight battery indicator
 * - Center: Optional crosshair, pointer-lock hint, and "Mohan..." whisper overlay
 */
export class GameHud {
  constructor(uiRoot) {
    this.root = document.createElement('div');
    this.root.className = 'game-hud';

    // Top-left clock
    this.clockEl = document.createElement('div');
    this.clockEl.className = 'hud-clock';
    this.clockEl.textContent = '07:45 PM';

    // Top-left persistent current objective
    this.objectiveEl = document.createElement('div');
    this.objectiveEl.className = 'hud-objective';
    this.objectiveEl.hidden = true;

    // Top-right subtle controls reminder
    this.controlsEl = document.createElement('div');
    this.controlsEl.className = 'hud-controls';

    // Center crosshair
    this.crosshairEl = document.createElement('div');
    this.crosshairEl.className = 'hud-crosshair';
    this.crosshairEl.hidden = true;

    // Pointer-lock / status banner
    this.bannerEl = document.createElement('div');
    this.bannerEl.className = 'hud-banner';
    this.bannerEl.hidden = true;

    // Spooky whisper overlay ("Mohan...")
    this.whisperEl = document.createElement('div');
    this.whisperEl.className = 'hud-whisper';
    this.whisperEl.hidden = true;

    // Bottom-center interaction prompt
    this.promptEl = document.createElement('div');
    this.promptEl.className = 'hud-prompt';
    this.promptEl.hidden = true;

    // Bottom-right flashlight battery indicator
    this.batteryWrap = document.createElement('div');
    this.batteryWrap.className = 'hud-battery';

    this.batteryLabel = document.createElement('span');
    this.batteryLabel.className = 'hud-battery__label';
    this.batteryLabel.textContent = 'FLASHLIGHT';

    this.batteryBar = document.createElement('div');
    this.batteryBar.className = 'hud-battery__bar';
    this.batteryFill = document.createElement('div');
    this.batteryFill.className = 'hud-battery__fill';
    this.batteryBar.appendChild(this.batteryFill);

    this.batteryPct = document.createElement('span');
    this.batteryPct.className = 'hud-battery__pct';
    this.batteryPct.textContent = '100%';

    this.batteryWrap.append(this.batteryLabel, this.batteryBar, this.batteryPct);

    this.root.append(
      this.clockEl,
      this.objectiveEl,
      this.controlsEl,
      this.crosshairEl,
      this.bannerEl,
      this.whisperEl,
      this.promptEl,
      this.batteryWrap
    );
    uiRoot.appendChild(this.root);
  }

  setClock(timeString, isMidnight = false) {
    this.clockEl.textContent = timeString;
    this.clockEl.classList.toggle('is-midnight', isMidnight);
  }

  setObjective(text) {
    if (!text) {
      this.objectiveEl.hidden = true;
      this.objectiveEl.textContent = '';
      return;
    }
    this.objectiveEl.textContent = `OBJECTIVE: ${text}`;
    this.objectiveEl.hidden = false;
  }

  setControlsHint(text) {
    this.controlsEl.textContent = text;
  }

  setPrompt(text) {
    if (!text) {
      this.promptEl.hidden = true;
      this.promptEl.textContent = '';
      return;
    }
    this.promptEl.textContent = text;
    this.promptEl.hidden = false;
  }

  setCrosshairVisible(visible) {
    this.crosshairEl.hidden = !visible;
  }

  setBanner(text) {
    if (!text) {
      this.bannerEl.hidden = true;
      this.bannerEl.textContent = '';
      return;
    }
    this.bannerEl.textContent = text;
    this.bannerEl.hidden = false;
  }

  setBattery(percent, isOn) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    this.batteryFill.style.width = `${clamped}%`;
    this.batteryPct.textContent = `${clamped}%`;
    this.batteryWrap.classList.toggle('is-on', isOn);
    this.batteryWrap.classList.toggle('is-low', clamped <= 20);
  }

  showWhisper(text) {
    this.whisperEl.textContent = text;
    this.whisperEl.hidden = false;
    requestAnimationFrame(() => {
      this.whisperEl.classList.add('is-visible');
    });
  }

  hideWhisper() {
    this.whisperEl.classList.remove('is-visible');
    this.whisperEl.hidden = true;
  }

  destroy() {
    this.root.remove();
  }
}
