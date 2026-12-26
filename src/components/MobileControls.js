/**
 * Mobile / Android touch control detection & multi-touch HUD overlay:
 * - Driving mode: Left/Right steer pads + Brake/Reverse & Gas pedals + Pause/Exit Car
 * - On-foot mode: Left analog joystick + Right-screen touch look + Light, Use & Pause buttons
 */
export function isMobileTouchDevice() {
  if (typeof window === 'undefined') return false;
  const isIPadOs =
    navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
  return Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches ||
      isIPadOs ||
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')
  );
}

function summarizeAction(prompt) {
  if (!prompt) return '';
  const clean = prompt
    .replace(/\[.*?\]/g, '')
    .replace(/Press/gi, '')
    .trim();
  if (/exit car/i.test(clean)) return 'EXIT CAR';
  if (/open gate/i.test(clean)) return 'OPEN GATE';
  if (/unlock/i.test(clean)) return 'UNLOCK';
  if (/breaker/i.test(clean)) return 'BREAKER';
  if (/sachin|call/i.test(clean)) return 'CALL';
  if (/karpoora|ritual/i.test(clean)) return 'RITUAL';
  if (/collect/i.test(clean)) return 'COLLECT';
  if (/lamp/i.test(clean)) return 'LIGHT';
  if (/exit hiding/i.test(clean)) return 'EXIT HIDE';
  if (/hide|cupboard|cot/i.test(clean)) return 'HIDE';
  if (/battery/i.test(clean)) return 'BATTERY';
  if (/door/i.test(clean)) return 'INSPECT';
  return 'USE';
}

export class MobileControls {
  constructor(
    uiRoot,
    { mode = 'onFoot', onLook, onInteract, onFlashlight, onPause, onGesture } = {}
  ) {
    this.uiRoot = uiRoot;
    this.enabled = isMobileTouchDevice();
    this.mode = mode;
    this.onLook = onLook;
    this.onInteract = onInteract;
    this.onFlashlight = onFlashlight;
    this.onPause = onPause;
    this.onGesture = onGesture;

    this.moveX = 0;
    this.moveY = 0;
    this.steerLeft = false;
    this.steerRight = false;
    this.gasPressed = false;
    this.brakePressed = false;

    this.stickTouchId = null;
    this.lookTouchId = null;
    this.lookLastX = 0;
    this.lookLastY = 0;
    this.stickCenter = { x: 0, y: 0 };

    this.root = null;
    this.driveWrap = null;
    this.footWrap = null;
    this.lookZone = null;
    this.stickBase = null;
    this.stickKnob = null;
    this.useBtn = null;
    this.driveActionBtn = null;
    this.lightBtn = null;
    this.listeners = [];

    if (!this.enabled) return;
    this.buildDom();
  }

  addListen(el, type, fn, opts) {
    el.addEventListener(type, fn, opts);
    this.listeners.push(() => el.removeEventListener(type, fn, opts));
  }

  buildDom() {
    const root = document.createElement('div');
    root.className = 'mobile-controls';
    this.root = root;

    this.addListen(
      root,
      'touchend',
      () => {
        this.onGesture?.();
      },
      { passive: true }
    );

    // Pause button (always accessible at top-right on mobile)
    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = 'mc-btn mc-pause';
    pauseBtn.textContent = '⏸ Pause';
    this.addListen(
      pauseBtn,
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onPause?.();
      },
      { passive: false }
    );
    this.addListen(pauseBtn, 'click', (e) => {
      e.stopPropagation();
      this.onPause?.();
    });

    // =====================================================
    // Driving Overlay (CarDriveScene)
    // =====================================================
    const driveWrap = document.createElement('div');
    driveWrap.className = 'mc-drive';

    const steerPad = document.createElement('div');
    steerPad.className = 'mc-drive__steer';

    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.className = 'mc-btn mc-pedal mc-pedal--steer';
    leftBtn.textContent = '◀';

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = 'mc-btn mc-pedal mc-pedal--steer';
    rightBtn.textContent = '▶';

    const bindHold = (btn, setter) => {
      this.addListen(
        btn,
        'touchstart',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          btn.classList.add('is-pressed');
          setter(true);
        },
        { passive: false }
      );
      const release = (e) => {
        e.preventDefault();
        btn.classList.remove('is-pressed');
        setter(false);
      };
      this.addListen(btn, 'touchend', release, { passive: false });
      this.addListen(btn, 'touchcancel', release, { passive: false });
    };

    bindHold(leftBtn, (v) => {
      this.steerLeft = v;
    });
    bindHold(rightBtn, (v) => {
      this.steerRight = v;
    });
    steerPad.append(leftBtn, rightBtn);

    const pedalPad = document.createElement('div');
    pedalPad.className = 'mc-drive__pedals';

    const brakeBtn = document.createElement('button');
    brakeBtn.type = 'button';
    brakeBtn.className = 'mc-btn mc-pedal mc-pedal--brake';
    brakeBtn.textContent = 'BRAKE';

    const gasBtn = document.createElement('button');
    gasBtn.type = 'button';
    gasBtn.className = 'mc-btn mc-pedal mc-pedal--gas';
    gasBtn.textContent = 'GAS';

    bindHold(brakeBtn, (v) => {
      this.brakePressed = v;
    });
    bindHold(gasBtn, (v) => {
      this.gasPressed = v;
    });
    pedalPad.append(brakeBtn, gasBtn);

    const driveActionBtn = document.createElement('button');
    driveActionBtn.type = 'button';
    driveActionBtn.className = 'mc-btn mc-drive__action';
    driveActionBtn.hidden = true;
    driveActionBtn.textContent = 'EXIT CAR';
    this.addListen(
      driveActionBtn,
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onInteract?.();
      },
      { passive: false }
    );
    this.addListen(driveActionBtn, 'click', (e) => {
      e.stopPropagation();
      this.onInteract?.();
    });

    driveWrap.append(steerPad, pedalPad, driveActionBtn);
    this.driveWrap = driveWrap;
    this.driveActionBtn = driveActionBtn;

    // =====================================================
    // On-Foot Overlay (Exit Car & Mansion)
    // =====================================================
    const footWrap = document.createElement('div');
    footWrap.className = 'mc-foot';

    // Touch-drag camera look surface covering right/open screen area
    const lookZone = document.createElement('div');
    lookZone.className = 'mc-look-zone';

    this.addListen(
      lookZone,
      'touchstart',
      (e) => {
        if (this.lookTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        e.preventDefault();
        this.lookTouchId = t.identifier;
        this.lookLastX = t.clientX;
        this.lookLastY = t.clientY;
      },
      { passive: false }
    );
    this.addListen(
      lookZone,
      'touchmove',
      (e) => {
        if (this.lookTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            e.preventDefault();
            const dx = t.clientX - this.lookLastX;
            const dy = t.clientY - this.lookLastY;
            this.lookLastX = t.clientX;
            this.lookLastY = t.clientY;
            this.onLook?.(dx, dy);
            break;
          }
        }
      },
      { passive: false }
    );
    const endLook = (e) => {
      if (this.lookTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) {
          this.lookTouchId = null;
          break;
        }
      }
    };
    this.addListen(lookZone, 'touchend', endLook, { passive: true });
    this.addListen(lookZone, 'touchcancel', endLook, { passive: true });

    // Virtual Analog Thumbstick (bottom-left)
    const stickBase = document.createElement('div');
    stickBase.className = 'mc-stick';
    const stickKnob = document.createElement('div');
    stickKnob.className = 'mc-stick__knob';
    stickBase.appendChild(stickKnob);

    let maxR = 40;
    const updateStick = (clientX, clientY) => {
      maxR = Math.max(28, (stickBase.clientWidth || 118) * 0.34);
      const dx = clientX - this.stickCenter.x;
      const dy = clientY - this.stickCenter.y;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;
      stickKnob.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
      this.moveX = Math.abs(kx / maxR) < 0.14 ? 0 : kx / maxR;
      this.moveY = Math.abs(ky / maxR) < 0.14 ? 0 : ky / maxR;
    };

    this.addListen(
      stickBase,
      'touchstart',
      (e) => {
        if (this.stickTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        e.preventDefault();
        e.stopPropagation();
        const rect = stickBase.getBoundingClientRect();
        this.stickCenter = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
        this.stickTouchId = t.identifier;
        stickBase.classList.add('is-active');
        updateStick(t.clientX, t.clientY);
      },
      { passive: false }
    );
    this.addListen(
      window,
      'touchmove',
      (e) => {
        if (this.stickTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.stickTouchId) {
            e.preventDefault();
            updateStick(t.clientX, t.clientY);
            break;
          }
        }
      },
      { passive: false }
    );
    const resetStick = (e) => {
      if (this.stickTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.stickTouchId) {
          this.stickTouchId = null;
          this.moveX = 0;
          this.moveY = 0;
          stickKnob.style.transform = 'translate3d(0, 0, 0)';
          stickBase.classList.remove('is-active');
          break;
        }
      }
    };
    this.addListen(window, 'touchend', resetStick, { passive: true });
    this.addListen(window, 'touchcancel', resetStick, { passive: true });

    // Bottom-right Action buttons (Flashlight & Interact)
    const rightBtns = document.createElement('div');
    rightBtns.className = 'mc-actions';

    const lightBtn = document.createElement('button');
    lightBtn.type = 'button';
    lightBtn.className = 'mc-btn mc-action mc-action--light';
    lightBtn.textContent = 'LIGHT';
    this.addListen(
      lightBtn,
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onFlashlight?.();
      },
      { passive: false }
    );
    this.addListen(lightBtn, 'click', (e) => {
      e.stopPropagation();
      this.onFlashlight?.();
    });

    const useBtn = document.createElement('button');
    useBtn.type = 'button';
    useBtn.className = 'mc-btn mc-action mc-action--use';
    useBtn.textContent = 'USE';
    this.addListen(
      useBtn,
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onInteract?.();
      },
      { passive: false }
    );
    this.addListen(useBtn, 'click', (e) => {
      e.stopPropagation();
      this.onInteract?.();
    });

    rightBtns.append(lightBtn, useBtn);
    footWrap.append(lookZone, stickBase, rightBtns);
    this.footWrap = footWrap;
    this.lookZone = lookZone;
    this.stickBase = stickBase;
    this.stickKnob = stickKnob;
    this.lightBtn = lightBtn;
    this.useBtn = useBtn;

    root.append(driveWrap, footWrap, pauseBtn);
    this.uiRoot.appendChild(root);
    this.setMode(this.mode);
  }

  setMode(mode) {
    this.mode = mode;
    if (!this.enabled || !this.root) return;
    this.moveX = 0;
    this.moveY = 0;
    this.steerLeft = false;
    this.steerRight = false;
    this.gasPressed = false;
    this.brakePressed = false;
    this.stickTouchId = null;
    this.lookTouchId = null;
    if (this.stickKnob) {
      this.stickKnob.style.transform = 'translate3d(0, 0, 0)';
    }
    if (this.driveWrap) this.driveWrap.hidden = mode !== 'driving';
    if (this.footWrap) this.footWrap.hidden = mode !== 'onFoot';
  }

  setVisible(visible) {
    if (!this.enabled || !this.root) return;
    this.root.hidden = !visible;
    if (!visible) {
      this.moveX = 0;
      this.moveY = 0;
      this.steerLeft = false;
      this.steerRight = false;
      this.gasPressed = false;
      this.brakePressed = false;
      this.stickTouchId = null;
      this.lookTouchId = null;
    }
  }

  setHidingState(isHiding) {
    if (!this.enabled || !this.stickBase) return;
    this.stickBase.hidden = Boolean(isHiding);
    if (isHiding) {
      this.moveX = 0;
      this.moveY = 0;
    }
  }

  setActionLabel(prompt) {
    if (!this.enabled) return;
    const summary = summarizeAction(prompt);
    if (this.mode === 'driving' && this.driveActionBtn) {
      this.driveActionBtn.hidden = !summary;
      if (summary) this.driveActionBtn.textContent = summary;
    }
    if (this.useBtn) {
      this.useBtn.classList.toggle('is-ready', Boolean(summary));
      this.useBtn.textContent = summary || 'USE';
    }
  }

  getDriveInput() {
    if (!this.enabled || this.mode !== 'driving') {
      return { accel: 0, steer: 0 };
    }
    return {
      accel: (this.gasPressed ? 1 : 0) - (this.brakePressed ? 1 : 0),
      steer: (this.steerLeft ? 1 : 0) - (this.steerRight ? 1 : 0),
    };
  }

  getMoveInput() {
    if (!this.enabled || this.mode !== 'onFoot') {
      return { x: 0, y: 0 };
    }
    return { x: this.moveX, y: this.moveY };
  }

  destroy() {
    for (const unbind of this.listeners) {
      unbind();
    }
    this.listeners = [];
    this.root?.remove();
    this.root = null;
  }
}
