import * as THREE from 'three';
import { MusicPlayer, getSharedAudioContext } from '../audio/SoundManager.js';
import { computeResponsiveFov, getQualityProfile } from '../utils/gameSettings.js';

const CREDIT_SECTIONS = [
  {
    type: 'hero',
    eyebrow: 'THE CURSE IS LIFTED',
    title: '12:00 AM: NAGAVALLI',
    subtitle: 'A First-Person Folklore Horror Experience',
  },
  {
    heading: 'CREATED & DIRECTED BY',
    items: [{ role: 'Creator, Concept & Creative Director', name: 'Santosh R Sunadholi' }],
  },
  {
    heading: 'HOW THIS GAME WAS BUILT',
    note: 'Built through human imagination paired with AI-assisted creation',
    items: [
      { role: 'Story, Design & Direction', name: 'Santosh R Sunadholi' },
      { role: 'Agentic Engineering & Co-Builder', name: 'Antigravity' },
      { role: 'AI Intelligence & Problem Solving', name: 'Gemini' },
      { role: 'Game Design Documentation & Notes', name: 'Google Docs' },
    ],
  },
  {
    heading: 'GAME ROLES & PRODUCTION',
    items: [
      { role: 'Game Design & Story Scripting', name: 'Santosh R Sunadholi' },
      { role: '3D Haveli Architecture & Visual Design', name: 'Santosh R Sunadholi • Antigravity' },
      { role: 'Gameplay Programming & Three.js Systems', name: 'Antigravity • Gemini' },
      { role: 'Cutscene Production & Hindi Voiceovers', name: 'Santosh R Sunadholi' },
      { role: '3D Audio, Gejje Acoustics & SFX Integration', name: 'ElevenLabs SFX • Web Audio API' },
      { role: 'Desktop Packaging & Engine Stack', name: 'Three.js • Vite • Tauri v2' },
      { role: 'Playtesting & Direction Feedback', name: 'Santosh R Sunadholi & Friends' },
    ],
  },
  {
    heading: 'MY MOTIVATORS & STRENGTH',
    note: 'With heartfelt gratitude to the people who inspired every step',
    items: [
      { role: 'Motivation & Endless Support', name: 'Dr.Savita' },
      { role: 'Inspiration & Joy', name: 'Sanjana' },
      { role: 'Encouragement & Brotherhood', name: 'Dr.Sunil' },
      { role: 'Unconditional Love & Backing', name: 'My Beloved Family' },
    ],
  },
  {
    heading: 'FEATURED CREDITS SOUNDTRACK',
    items: [
      { role: 'End Credits Song', name: 'Kaalavannu Tadeyoru Yaaru Illa' },
      { role: 'Main Menu & Atmospheric Audio', name: 'Custom Folklore Horror Score' },
    ],
  },
  {
    type: 'finale',
    quote: '“Through dark nights, storms, and shadows — friendship and family light the dawn.”',
    closing: 'Thank You For Playing 12:00 AM: Nagavalli',
    signature: '— Santosh R Sunadholi',
  },
];

/**
 * Creates a soft circular radial sprite texture for glowing ember / firefly particles.
 */
function createEmberTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 248, 224, 1)');
  grad.addColorStop(0.28, 'rgba(244, 178, 86, 0.85)');
  grad.addColorStop(0.65, 'rgba(176, 38, 42, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Movie-style end credits scene with animated 3D glowing embers, crimson-amber aura,
 * background soundtrack playback, speed-up/pause controls, and skip to Main Menu.
 */
export class CreditsScene {
  constructor() {
    this.threeScene = null;
    this.camera = null;
    this.manager = null;
    this.music = null;
    this.audioPill = null;

    this.overlay = null;
    this.viewport = null;
    this.trackEl = null;
    this.finalBanner = null;
    this.pauseBtn = null;
    this.onKeyDown = null;
    this.onKeyUp = null;

    this.emberPoints = null;
    this.emberVelocities = null;
    this.emberTex = null;
    this.crimsonParticles = null;
    this.auraLight = null;
    this.sacredRing = null;

    this.scrollY = 0;
    this.isScrollPaused = false;
    this.isFastScroll = false;
    this.scrollFinished = false;
  }

  enter({ manager, canvas, uiRoot }) {
    this.manager = manager;
    this.scrollY = 0;
    this.isScrollPaused = false;
    this.isFastScroll = false;
    this.scrollFinished = false;

    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    canvas.style.visibility = 'visible';

    this.buildAnimatedBackdrop();
    this.buildCreditsOverlay(uiRoot);

    this.music = new MusicPlayer('/audio/credits_theme.mp3', {
      volume: 0.78,
      loop: true,
      onBlocked: () => {
        if (this.audioPill) this.audioPill.hidden = false;
      },
      onPlaying: () => {
        if (this.audioPill) this.audioPill.hidden = true;
      },
    });
    this.music.start();
  }

  buildAnimatedBackdrop() {
    const profile = getQualityProfile();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040307);
    scene.fog = new THREE.FogExp2(0x07040a, 0.055);
    this.threeScene = scene;

    const aspect = window.innerWidth / window.innerHeight;
    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(54, aspect),
      aspect,
      0.1,
      80
    );
    camera.position.set(0, 0.5, 11);
    this.camera = camera;

    const emberTex = createEmberTexture();
    this.emberTex = emberTex;

    // 1. Warm golden Karpoora / Diya ember particles drifting upward
    const goldCount = profile.tier === 'low' ? 140 : 320;
    const goldPositions = new Float32Array(goldCount * 3);
    const goldVel = new Float32Array(goldCount * 2); // speedY, swayPhase
    for (let i = 0; i < goldCount; i++) {
      goldPositions[i * 3] = (Math.random() - 0.5) * 22;
      goldPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      goldPositions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
      goldVel[i * 2] = 0.25 + Math.random() * 0.55;
      goldVel[i * 2 + 1] = Math.random() * Math.PI * 2;
    }
    const goldGeo = new THREE.BufferGeometry();
    goldGeo.setAttribute('position', new THREE.BufferAttribute(goldPositions, 3));
    const goldMat = new THREE.PointsMaterial({
      size: 0.34,
      map: emberTex,
      color: 0xffc978,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.emberPoints = new THREE.Points(goldGeo, goldMat);
    this.emberVelocities = goldVel;
    scene.add(this.emberPoints);

    // 2. Deep crimson folklore mist embers drifting deeper in space
    const redCount = profile.tier === 'low' ? 60 : 140;
    const redPositions = new Float32Array(redCount * 3);
    for (let i = 0; i < redCount; i++) {
      redPositions[i * 3] = (Math.random() - 0.5) * 26;
      redPositions[i * 3 + 1] = (Math.random() - 0.5) * 15;
      redPositions[i * 3 + 2] = -3 - Math.random() * 14;
    }
    const redGeo = new THREE.BufferGeometry();
    redGeo.setAttribute('position', new THREE.BufferAttribute(redPositions, 3));
    const redMat = new THREE.PointsMaterial({
      size: 0.55,
      map: emberTex,
      color: 0xcf2a35,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.crimsonParticles = new THREE.Points(redGeo, redMat);
    scene.add(this.crimsonParticles);

    // 3. Subtle rotating golden mandala / anklet halo ring behind the credits
    const ringGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.02, 10, 72),
      new THREE.MeshBasicMaterial({
        color: 0xd4a359,
        transparent: true,
        opacity: 0.16,
      })
    );
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.015, 8, 56),
      new THREE.MeshBasicMaterial({
        color: 0x9e1b24,
        transparent: true,
        opacity: 0.22,
      })
    );
    ringGroup.add(outerRing, innerRing);
    ringGroup.position.set(0, 0, -4.5);
    this.sacredRing = ringGroup;
    scene.add(ringGroup);

    const auraLight = new THREE.PointLight(0xd4a359, 1.5, 22);
    auraLight.position.set(0, 0, 2);
    this.auraLight = auraLight;
    scene.add(auraLight);
  }

  buildCreditsOverlay(uiRoot) {
    const overlay = document.createElement('section');
    overlay.className = 'credits-overlay';
    overlay.setAttribute('aria-label', 'Game Credits');

    const vignette = document.createElement('div');
    vignette.className = 'credits-overlay__vignette';
    vignette.setAttribute('aria-hidden', 'true');

    // Floating ember/mist aurora layer on top of 3D backdrop
    const aurora = document.createElement('div');
    aurora.className = 'credits-overlay__aurora';
    aurora.setAttribute('aria-hidden', 'true');

    const controls = document.createElement('div');
    controls.className = 'credits-controls';

    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = 'btn-ghost credits-controls__btn';
    pauseBtn.textContent = 'Pause Scroll';
    pauseBtn.addEventListener('click', () => {
      this.isScrollPaused = !this.isScrollPaused;
      pauseBtn.textContent = this.isScrollPaused ? 'Resume Scroll' : 'Pause Scroll';
    });

    const speedBtn = document.createElement('button');
    speedBtn.type = 'button';
    speedBtn.className = 'btn-ghost credits-controls__btn';
    speedBtn.textContent = '2x Speed';
    speedBtn.addEventListener('click', () => {
      this.isFastScroll = !this.isFastScroll;
      speedBtn.textContent = this.isFastScroll ? '1x Speed' : '2x Speed';
    });

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'btn-ghost credits-controls__btn';
    menuBtn.textContent = 'Main Menu [ESC]';
    menuBtn.addEventListener('click', () => this.returnToMenu());

    controls.append(pauseBtn, speedBtn, menuBtn);

    const viewport = document.createElement('div');
    viewport.className = 'credits-viewport';

    const track = document.createElement('div');
    track.className = 'credits-track';

    for (const section of CREDIT_SECTIONS) {
      if (section.type === 'hero') {
        const block = document.createElement('div');
        block.className = 'credits-hero';
        block.innerHTML = `
          <p class="credits-hero__eyebrow">${section.eyebrow}</p>
          <h1 class="credits-hero__title">${section.title}</h1>
          <div class="credits-hero__divider"></div>
          <p class="credits-hero__subtitle">${section.subtitle}</p>
        `;
        track.appendChild(block);
      } else if (section.type === 'finale') {
        const block = document.createElement('div');
        block.className = 'credits-finale';
        block.innerHTML = `
          <p class="credits-finale__quote">${section.quote}</p>
          <h2 class="credits-finale__closing">${section.closing}</h2>
          <p class="credits-finale__sig">${section.signature}</p>
        `;
        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'btn-start credits-finale__btn';
        backBtn.textContent = 'Return to Main Menu';
        backBtn.addEventListener('click', () => this.returnToMenu());
        block.appendChild(backBtn);
        track.appendChild(block);
      } else {
        const block = document.createElement('div');
        block.className = 'credits-section';

        const h2 = document.createElement('h2');
        h2.className = 'credits-section__heading';
        h2.textContent = section.heading;
        block.appendChild(h2);

        if (section.note) {
          const note = document.createElement('p');
          note.className = 'credits-section__note';
          note.textContent = section.note;
          block.appendChild(note);
        }

        const list = document.createElement('div');
        list.className = 'credits-list';
        for (const item of section.items) {
          const row = document.createElement('div');
          row.className = 'credits-row';

          const roleEl = document.createElement('span');
          roleEl.className = 'credits-row__role';
          roleEl.textContent = item.role;

          const nameEl = document.createElement('span');
          nameEl.className = 'credits-row__name';
          nameEl.textContent = item.name;

          row.append(roleEl, nameEl);
          list.appendChild(row);
        }
        block.appendChild(list);
        track.appendChild(block);
      }
    }

    // Hint strip at bottom
    const hint = document.createElement('p');
    hint.className = 'credits-hint';
    hint.textContent = 'Hold [SPACE] / [↓] to fast-forward • [ESC] Main Menu';

    const audioPill = document.createElement('button');
    audioPill.type = 'button';
    audioPill.className = 'btn-ghost audio-unlock-pill';
    audioPill.hidden = true;
    audioPill.textContent = '♪ Click anywhere to play Credits Song';
    audioPill.addEventListener('click', () => {
      getSharedAudioContext();
      this.music?.start();
    });

    viewport.appendChild(track);
    overlay.append(aurora, vignette, viewport, controls, audioPill, hint);
    uiRoot.appendChild(overlay);

    this.overlay = overlay;
    this.viewport = viewport;
    this.trackEl = track;
    this.pauseBtn = pauseBtn;
    this.audioPill = audioPill;

    // Position the credits crawl starting just below the bottom of the screen
    this.scrollY = -(viewport.clientHeight * 0.78);
    track.style.transform = `translate3d(0, ${-this.scrollY}px, 0)`;

    this.onKeyDown = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        this.returnToMenu();
      } else if (e.code === 'Space' || e.code === 'ArrowDown') {
        e.preventDefault();
        this.isFastScroll = true;
      }
    };
    this.onKeyUp = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowDown') {
        this.isFastScroll = false;
      }
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  returnToMenu() {
    getSharedAudioContext();
    this.music?.stop();
    this.manager?.transitionTo('menu');
  }

  update(dt, elapsed) {
    // Animate rising golden & crimson folklore embers
    if (this.emberPoints && this.emberVelocities) {
      const pos = this.emberPoints.geometry.attributes.position;
      const arr = pos.array;
      const vel = this.emberVelocities;
      for (let i = 0; i < pos.count; i++) {
        const ix = i * 3;
        arr[ix + 1] += vel[i * 2] * dt;
        arr[ix] += Math.sin(elapsed * 0.8 + vel[i * 2 + 1]) * 0.18 * dt;
        if (arr[ix + 1] > 7.2) {
          arr[ix + 1] = -7.2;
          arr[ix] = (Math.random() - 0.5) * 22;
        }
      }
      pos.needsUpdate = true;
    }

    if (this.crimsonParticles) {
      this.crimsonParticles.rotation.z = elapsed * 0.03;
      this.crimsonParticles.rotation.y = Math.sin(elapsed * 0.15) * 0.08;
    }

    if (this.sacredRing) {
      this.sacredRing.rotation.z = elapsed * 0.06;
      this.sacredRing.rotation.x = Math.sin(elapsed * 0.35) * 0.18;
      this.sacredRing.rotation.y = Math.cos(elapsed * 0.28) * 0.22;
    }

    if (this.auraLight) {
      this.auraLight.intensity = 1.45 + Math.sin(elapsed * 1.9) * 0.35;
    }

    if (this.camera) {
      this.camera.position.x = Math.sin(elapsed * 0.22) * 0.45;
      this.camera.position.y = 0.5 + Math.cos(elapsed * 0.18) * 0.28;
      this.camera.lookAt(0, 0, -2);
    }

    // Smooth vertical cinema credit crawl stopping gracefully on the finale closing card
    if (this.trackEl && this.viewport && !this.isScrollPaused && !this.scrollFinished) {
      const speed = this.isFastScroll ? 125 : 46;
      this.scrollY += speed * dt;
      const maxScroll = Math.max(0, this.trackEl.scrollHeight - this.viewport.clientHeight * 0.62);
      if (this.scrollY >= maxScroll) {
        this.scrollY = maxScroll;
        this.scrollFinished = true;
      }
      this.trackEl.style.transform = `translate3d(0, ${-this.scrollY}px, 0)`;
    }
  }

  onResize(width, height) {
    if (!this.camera) return;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = computeResponsiveFov(54, aspect);
    this.camera.updateProjectionMatrix();
  }

  exit() {
    if (this.onKeyDown) window.removeEventListener('keydown', this.onKeyDown);
    if (this.onKeyUp) window.removeEventListener('keyup', this.onKeyUp);

    this.music?.dispose();
    this.music = null;
    this.audioPill = null;

    this.threeScene?.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
    this.emberTex?.dispose();
    this.emberTex = null;
    this.threeScene = null;
    this.camera = null;

    this.overlay?.remove();
    this.overlay = null;
    this.viewport = null;
    this.trackEl = null;
    this.pauseBtn = null;
  }
}
