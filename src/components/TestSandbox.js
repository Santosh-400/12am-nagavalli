/**
 * Floating developer Test Sandbox overlay for instant scene warps,
 * car showcase camera inspection, and midnight event triggers.
 * Toggle anytime with F2 or `?sandbox=1` URL param.
 */
export class TestSandbox {
  constructor(manager, { startVisible = false } = {}) {
    this.manager = manager;
    this.visible = startVisible;
    this.collapsed = false;
    this.inspectActive = false;

    this.root = document.createElement('div');
    this.root.className = 'sandbox-bar';
    this.root.hidden = !this.visible;

    const actions = [
      { label: 'Car Drive', run: () => this.warp('carDrive') },
      { label: 'Car Orbit', id: 'orbit', run: () => this.toggleCarOrbit() },
      { label: 'Car @ Gate', run: () => this.warp('carDrive', { nearGate: true }) },
      { label: 'Courtyard', run: () => this.warp('mansion', { spawn: 'courtyard' }) },
      { label: 'Grand Hall', run: () => this.warp('mansion', { spawn: 'hall' }) },
      { label: 'Basement', run: () => this.warp('mansion', { spawn: 'basement' }) },
      { label: '1st Floor', run: () => this.warp('mansion', { spawn: 'firstFloor' }) },
      { label: '2nd Floor', run: () => this.warp('mansion', { spawn: 'secondFloor' }) },
      { label: '12:00 AM', run: () => this.triggerMidnight() },
      { label: 'Night 2 Hunt', run: () => this.warp('mansion', { spawn: 'hall', night: 2 }) },
      { label: 'Night 3 Ritual', run: () => this.warp('mansion', { spawn: 'hall', night: 3 }) },
      { label: 'Dance Room', run: () => this.warp('mansion', { spawn: 'danceRoom', night: 3 }) },
      { label: 'Jumpscare', run: () => this.triggerJumpscareTest() },
      { label: 'Credits', run: () => this.warp('credits') },
      { label: 'Menu', run: () => this.warp('menu') },
    ];

    this.panel = document.createElement('div');
    this.panel.className = 'sandbox-bar__panel';

    const badge = document.createElement('span');
    badge.className = 'sandbox-bar__badge';
    badge.textContent = 'SANDBOX';
    this.panel.appendChild(badge);

    this.orbitBtn = null;
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sandbox-bar__btn';
      btn.textContent = act.label;
      btn.addEventListener('click', act.run);
      if (act.id === 'orbit') this.orbitBtn = btn;
      this.panel.appendChild(btn);
    }

    this.hideBtn = document.createElement('button');
    this.hideBtn.type = 'button';
    this.hideBtn.className = 'sandbox-bar__btn sandbox-bar__btn--muted';
    this.hideBtn.textContent = 'Hide [F2]';
    this.hideBtn.addEventListener('click', () => this.setCollapsed(true));
    this.panel.appendChild(this.hideBtn);

    this.pillBtn = document.createElement('button');
    this.pillBtn.type = 'button';
    this.pillBtn.className = 'sandbox-bar__pill';
    this.pillBtn.textContent = 'Sandbox [F2]';
    this.pillBtn.hidden = true;
    this.pillBtn.addEventListener('click', () => this.setCollapsed(false));

    this.root.append(this.panel, this.pillBtn);
    document.body.appendChild(this.root);

    this.onKeyDown = (e) => {
      if (e.code === 'F2' || e.code === 'Backquote') {
        e.preventDefault();
        if (!this.visible) {
          this.show();
        } else {
          this.setCollapsed(!this.collapsed);
        }
      }
    };
    window.addEventListener('keydown', this.onKeyDown);
  }

  show() {
    this.visible = true;
    this.root.hidden = false;
    this.setCollapsed(false);
  }

  setCollapsed(collapsed) {
    this.collapsed = collapsed;
    this.panel.hidden = collapsed;
    this.pillBtn.hidden = !collapsed;
  }

  async warp(sceneName, payload) {
    this.inspectActive = false;
    this.updateOrbitLabel();
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    await this.manager.transitionTo(sceneName, payload);
  }

  async toggleCarOrbit() {
    if (this.manager.currentSceneName !== 'carDrive') {
      await this.warp('carDrive');
      this.inspectActive = true;
      this.manager.currentScene?.setSandboxInspect?.(true);
    } else {
      this.inspectActive = !this.inspectActive;
      this.manager.currentScene?.setSandboxInspect?.(this.inspectActive);
    }
    this.updateOrbitLabel();
  }

  updateOrbitLabel() {
    if (!this.orbitBtn) return;
    this.orbitBtn.textContent = this.inspectActive ? 'Driver View' : 'Car Orbit';
    this.orbitBtn.classList.toggle('is-active', this.inspectActive);
  }

  async triggerMidnight() {
    if (this.manager.currentSceneName !== 'mansion') {
      await this.warp('mansion', { spawn: 'hall', midnight: true });
    } else {
      this.manager.currentScene?.forceMidnight?.();
    }
  }

  async triggerJumpscareTest() {
    if (this.manager.currentSceneName !== 'mansion') {
      await this.warp('mansion', { spawn: 'hall', night: 2 });
    }
    this.manager.currentScene?.handleCaughtByGhost?.();
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    this.root.remove();
  }
}
