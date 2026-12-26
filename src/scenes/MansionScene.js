import * as THREE from 'three';
import { GameHud } from '../components/GameHud.js';
import { PauseMenu } from '../components/PauseMenu.js';
import { MobileControls, isMobileTouchDevice } from '../components/MobileControls.js';
import { VideoCutscene } from '../components/VideoCutscene.js';
import { GejjeAudio } from '../audio/GejjeAudio.js';
import { SOUND_KEYS, SoundManager, THUNDER_KEYS } from '../audio/SoundManager.js';
import {
  playChainSnap,
  playDoorUnlock,
  playFootstep,
  playMohanSting,
  playRelicPickup,
} from '../audio/ProceduralAudio.js';
import { NagavalliGhost } from '../entities/NagavalliGhost.js';
import { computeResponsiveFov, gameSettings, getQualityProfile } from '../utils/gameSettings.js';
import {
  configureSoftShadow,
  createLightningSystem,
  createMoonSystem,
  createProceduralTrees,
  createRainSystem,
  createRustTexture,
} from '../utils/proceduralTextures.js';
import { createAncestralMansion, createScaledBoxGeometry } from '../utils/createAncestralMansion.js';
import { createHaveliInterior } from '../utils/createHaveliInterior.js';

const EYE_HEIGHT = 1.7;
const PLAYER_RADIUS = 0.38;
const MOVE_SPEED = 6.0; // Matches 0.1 units/frame @ 60fps, frame-rate independent

/**
 * Act 2: Arrival outside the manor, bat trigger, 3-story greybox + basement,
 * flashlight hand, 12:00 AM clock countdown, and spatial Gejje audio.
 */
export class MansionScene {
  constructor() {
    this.threeScene = null;
    this.camera = null;
    this.hud = null;
    this.manager = null;
    this.uiRoot = null;
    this.canvas = null;

    this.yaw = 0;
    this.pitch = 0;
    this.isPointerLocked = false;
    this.isDraggingLook = false;

    this.flashlightGroup = null;
    this.flashlightSpot = null;
    this.flashlightLensMat = null;
    this.flashlightOn = true;
    this.battery = 100;

    this.bats = [];
    this.batElapsed = 0;
    this.batSoundPlayed = false;

    this.rain = null;
    this.lightning = null;
    this.moon = null;
    this.candles = [];
    this.batteryPickups = [];
    this.nearbyPickup = null;

    this.pauseMenu = null;
    this.mobileControls = null;
    this.isPaused = false;
    this.hasLockedOnce = false;

    this.gejjeAudio = null;
    this.soundManager = null;
    this.lockedDoorMesh = null;
    this.frontDoorPos = new THREE.Vector3(0, 2.15, 0.25);
    this.lockedDoorPos = new THREE.Vector3(8.35, 9.5, -2.8);
    this.breakerPos = new THREE.Vector3(-1.2, -2.6, -16.8);

    this.currentNight = 1;
    this.useDeepa = false;
    this.isHiding = false;
    this.activeHideSpot = null;
    this.nearbyHideSpot = null;
    this.nearbyRelic = null;
    this.nearbyLamp = null;
    this.relicsCollected = 0;
    this.lampsLit = 0;
    this.poojaEscapeReady = false;
    this.night3DoorUnlocked = false;
    this.ritualCompleted = false;
    this.jumpscareActive = false;
    this.lastElapsed = 0;
    clearTimeout(this.jumpscareTimer);
    this.jumpscareTimer = null;
    this.stairMistCollider = null;
    this.floorZones = [];
    this.ramps = [];
    this.colliders = [];

    this.keys = new Set();
    this.groundY = 0;
    this.walkBobPhase = 0;
    this.lastStepCycle = 0;

    this.isInside = false;
    this.isCutscenePlaying = false;
    this.insideElapsed = 0;
    this.clockMinuteStep = 0; // 0 => 11:53 PM ... 7 => 12:00 AM
    this.midnightReached = false;
    this.powerCutTriggered = false;
    this.breakerFlipped = false;
    this.mohanTriggered = false;
    this.diaryDropped = false;
    this.night1Stage = 'arrival'; // arrival | powerCut | breakerChecked | escapeToBedroom | sachinCalled
    this.phoneRingTimer = 0;
    this.whisperTimer = null;
    this.activePromptAction = null;
    this.statusMessageTimer = null;
    this.houseLights = [];
    this.chainGroup = null;
    this.lockedDoorPivot = null;
    this.lockedDoorCollider = null;
    this.diaryPageMesh = null;
    this.bedroomPhonePos = new THREE.Vector3(-2.02, 5.0, -2.32);
    this.phoneLedMat = null;

    this.currentNight = 1; // 1 = Arrival, 2 = Hunt/Relics, 3 = Amavasya Ritual
    this.useDeepa = false;
    this.isHiding = false;
    this.activeHideSpot = null;
    this.nearbyHideSpot = null;
    this.nearbyRelic = null;
    this.nearbyLamp = null;
    this.relicsCollected = 0;
    this.lampsLit = 0;
    this.poojaEscapeReady = false;
    this.night3DoorUnlocked = false;
    this.ritualCompleted = false;

    this.ghost = null;
    this.poojaZone = null;
    this.hideSpots = [];
    this.relicItems = [];
    this.sacredLamps = [];
    this.stairMistBarrier = null;
    this.stairMistCollider = null;
    this.danceRoomGroup = null;
    this.ritualAltarPos = null;
    this.flashlightVisuals = null;
    this.deepaGroup = null;
    this.deepaLight = null;
    this.deepaFlame = null;
    this.jumpscareActive = false;
    this.jumpscareFlashEl = null;
    this.jumpscareTimer = null;
    this.lastElapsed = 0;

    this.activeCutscene = null;
    this.onKeyDown = null;
    this.onKeyUp = null;
    this.onMouseMove = null;
    this.onMouseDown = null;
    this.onMouseUp = null;
    this.onPointerLockChange = null;
    this.onCanvasClick = null;
    this.onWindowBlur = null;
  }

  enter({ manager, canvas, uiRoot }, payload = {}) {
    this.manager = manager;
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.keys.clear();
    this.groundY = 0;
    this.walkBobPhase = 0;
    this.lastStepCycle = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.isPointerLocked = false;
    this.isDraggingLook = false;
    this.isInside = false;
    this.isCutscenePlaying = false;
    this.insideElapsed = 0;
    this.clockMinuteStep = 0;
    this.midnightReached = false;
    this.powerCutTriggered = false;
    this.breakerFlipped = false;
    this.mohanTriggered = false;
    this.diaryDropped = false;
    this.night1Stage = 'arrival';
    this.phoneRingTimer = 0;
    clearTimeout(this.whisperTimer);
    this.whisperTimer = null;
    this.flashlightOn = true;
    this.battery = 100;
    this.bats = [];
    this.batElapsed = 0;
    this.batSoundPlayed = false;
    this.candles = [];
    this.batteryPickups = [];
    this.nearbyPickup = null;
    this.isPaused = false;
    this.hasLockedOnce = false;
    this.currentNight = 1;
    this.useDeepa = false;
    this.isHiding = false;
    this.activeHideSpot = null;
    this.nearbyHideSpot = null;
    this.nearbyRelic = null;
    this.nearbyLamp = null;
    this.relicsCollected = 0;
    this.lampsLit = 0;
    this.poojaEscapeReady = false;
    this.night3DoorUnlocked = false;
    this.ritualCompleted = false;
    this.jumpscareActive = false;
    this.lastElapsed = 0;
    clearTimeout(this.jumpscareTimer);
    this.jumpscareTimer = null;
    this.stairMistCollider = null;
    this.floorZones = [];
    this.ramps = [];
    this.colliders = [];

    canvas.style.visibility = 'visible';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040508);
    scene.fog = new THREE.FogExp2(0x040508, 0.048);

    const aspect = window.innerWidth / window.innerHeight;
    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(75, aspect),
      aspect,
      0.1,
      100
    );
    camera.position.set(0, EYE_HEIGHT, 10.5);
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    scene.add(camera);

    // Dim eerie moonlight so exterior & interior retain silhouettes
    const hemi = new THREE.HemisphereLight(0x1b2133, 0x050507, 0.16);
    scene.add(hemi);

    this.buildMansionWorld(scene);
    this.buildFlashlightHand(camera);
    this.spawnArrivalBats(scene);

    const profile = getQualityProfile();
    this.rain = createRainSystem({
      count: Math.round(180 * profile.rainScale),
      area: { x: 24, y: 15, z: 24 },
      speed: 9.5,
      slantX: -0.1,
      streakLength: 0.23,
      opacity: 0.16,
    });
    scene.add(this.rain.mesh);

    this.lightning = createLightningSystem(scene, {
      initialDelay: 2.8,
      minInterval: 8.0,
      maxInterval: 15.0,
      onThunder: (vol) => this.soundManager?.playRandomThunder(vol),
    });

    this.moon = createMoonSystem(scene, {
      offset: { x: -42, y: 26, z: -44 },
      lightOffset: { x: -14, y: 26, z: 28 },
      radius: 3.1,
      intensity: 1.75,
    });
    this.moon.update(camera.position, true);

    this.gejjeAudio = new GejjeAudio(camera, this.lockedDoorMesh, this.phoneMesh);
    this.ghost = new NagavalliGhost(scene);
    this.soundManager = new SoundManager();
    this.soundManager.preload([
      SOUND_KEYS.INTERIOR_AMBIENCE,
      SOUND_KEYS.FLASHLIGHT_TAP,
      SOUND_KEYS.CLOCK_CHIME,
      SOUND_KEYS.BREAKER_BOX,
      SOUND_KEYS.LOCKED_DOOR,
      SOUND_KEYS.MOHAN_WHISPER,
      SOUND_KEYS.POWER_CUT,
      SOUND_KEYS.BAT_SWARM,
      SOUND_KEYS.NAGAVALLI_RARA,
      SOUND_KEYS.NAGAVALLI_JUMPSCARE,
      ...THUNDER_KEYS,
    ]);

    this.hud = new GameHud(uiRoot);
    this.hud.setClock('07:45 PM');
    this.hud.setObjective('Walk up the porch stairs & unlock the main door [E]');
    this.hud.setControlsHint(
      isMobileTouchDevice()
        ? 'Left Stick: Walk • Drag Right: Look • LIGHT / USE'
        : 'Click to look • WASD: Walk • F: Light • E: Interact • P/ESC: Pause'
    );
    this.hud.setBattery(this.battery, this.flashlightOn);
    this.hud.setCrosshairVisible(isMobileTouchDevice());
    this.hud.setBanner(
      isMobileTouchDevice()
        ? 'Drag the right side to look • Tap USE near doors & items'
        : 'Click anywhere to lock mouse look'
    );

    const flashEl = document.createElement('div');
    Object.assign(flashEl.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '12',
      background: 'radial-gradient(circle, rgba(255,35,20,0.18) 20%, rgba(160,0,10,0.48) 100%)',
      opacity: '0',
      pointerEvents: 'none',
      transition: 'opacity 100ms linear',
    });
    uiRoot.appendChild(flashEl);
    this.jumpscareFlashEl = flashEl;

    this.pauseMenu = new PauseMenu(uiRoot, {
      onResume: () => this.resumeFromPause(),
      onRestart: () => manager.transitionTo('mansion'),
      onMainMenu: () => manager.transitionTo('menu'),
    });

    this.mobileControls = new MobileControls(uiRoot, {
      mode: 'onFoot',
      onLook: (dx, dy) => {
        if (this.isCutscenePlaying || this.isPaused) return;
        const sens = (gameSettings.mouseSensitivity ?? 0.002) * 1.45;
        this.yaw -= dx * sens;
        this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch - dy * sens));
        camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      },
      onFlashlight: () => {
        if (this.isCutscenePlaying || this.isPaused) return;
        this.soundManager?.ensureContext();
        this.gejjeAudio?.resumeContext();
        this.toggleFlashlight();
      },
      onInteract: () => {
        if (this.isCutscenePlaying || this.isPaused) return;
        this.soundManager?.ensureContext();
        this.gejjeAudio?.resumeContext();
        this.handleInteract();
      },
      onPause: () => {
        if (this.isCutscenePlaying) return;
        if (this.isPaused) this.resumeFromPause();
        else this.openPauseMenu();
      },
      onGesture: () => {
        this.soundManager?.ensureContext();
        this.gejjeAudio?.resumeContext();
      },
    });

    this.onCanvasClick = () => {
      this.gejjeAudio?.resumeContext();
      this.soundManager?.ensureContext();
      if (
        !isMobileTouchDevice() &&
        !this.isCutscenePlaying &&
        !this.isPaused &&
        document.pointerLockElement !== canvas
      ) {
        try {
          const res = canvas.requestPointerLock();
          if (res && typeof res.catch === 'function') {
            res.catch(() => { });
          }
        } catch {
          // Fallback click-and-drag look remains active if Pointer Lock is blocked
        }
      }
    };

    this.onMouseDown = (event) => {
      if (isMobileTouchDevice()) return;
      if (event.button === 0 && !this.isCutscenePlaying && !this.isPaused) {
        this.isDraggingLook = true;
      }
    };

    this.onMouseUp = () => {
      if (isMobileTouchDevice()) return;
      this.isDraggingLook = false;
    };

    this.onPointerLockChange = () => {
      const locked = document.pointerLockElement === canvas;
      this.isPointerLocked = locked;
      if (locked) {
        this.hasLockedOnce = true;
        this.isDraggingLook = false;
        this.hud?.setBanner('');
        this.hud?.setCrosshairVisible(true);
      } else {
        this.keys.clear();
        this.hud?.setCrosshairVisible(false);
        this.soundManager?.stopLoop('footsteps');
        if (!this.isCutscenePlaying && !this.mohanTriggered && !this.isPaused) {
          if (this.hasLockedOnce) {
            this.openPauseMenu();
          } else {
            this.hud?.setBanner('Click canvas to capture mouse • WASD: Move • P/ESC: Pause');
          }
        }
      }
    };

    this.onMouseMove = (event) => {
      if (isMobileTouchDevice() || this.isCutscenePlaying || this.isPaused) return;
      const canLook = document.pointerLockElement === canvas || this.isDraggingLook;
      if (!canLook) return;
      const sens = gameSettings.mouseSensitivity;
      this.yaw -= event.movementX * sens;
      this.pitch -= event.movementY * sens;
      this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
      camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    };

    this.onKeyDown = (event) => {
      this.soundManager?.ensureContext();

      if (event.code === 'KeyP' || event.code === 'Escape') {
        if (!this.isCutscenePlaying) {
          event.preventDefault();
          if (this.isPaused) {
            this.resumeFromPause();
          } else {
            this.openPauseMenu();
          }
        }
        return;
      }

      if (this.isCutscenePlaying || this.isPaused) {
      this.mobileControls?.setVisible(false);
      return;
    }
    this.mobileControls?.setVisible(true);
      this.keys.add(event.code);

      if (event.code === 'KeyF') {
        this.toggleFlashlight();
      } else if (event.code === 'KeyE') {
        this.handleInteract();
      }
    };

    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
    };

    this.onWindowBlur = () => {
      this.keys.clear();
      this.isDraggingLook = false;
    };

    canvas.addEventListener('click', this.onCanvasClick);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    this.threeScene = scene;
    this.camera = camera;

    if (payload?.spawn && payload.spawn !== 'courtyard') {
      this.enterMansionInterior();
      this.bats = [];
      if (payload.spawn === 'basement') {
        this.groundY = -4;
        this.yaw = 0;
        this.camera.position.set(-1.2, -4 + EYE_HEIGHT, -13.2);
      } else if (payload.spawn === 'firstFloor') {
        this.groundY = 4;
        this.yaw = Math.PI;
        this.camera.position.set(0, 4 + EYE_HEIGHT, -14.2);
      } else if (payload.spawn === 'secondFloor') {
        this.groundY = 8;
        this.yaw = -Math.PI / 2;
        this.camera.position.set(1.8, 8 + EYE_HEIGHT, -2.8);
      }
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    }

    if (payload?.midnight) {
      this.forceMidnight();
    }
    if (payload?.night === 2) {
      this.startNight2Hunt({ skipMorningCutscene: true });
    } else if (payload?.night === 3) {
      this.startNight3Ritual({ skipCutscene: true });
    }

    if (payload?.spawn === 'danceRoom' && this.currentNight === 3) {
      for (const lamp of this.sacredLamps) {
        if (!lamp.lit) this.lightSacredLamp(lamp);
      }
      this.groundY = 8;
      this.yaw = -Math.PI / 2;
      this.pitch = -0.06;
      this.camera.position.set(9.2, 8 + EYE_HEIGHT, -2.7);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    }
  }

  forceMidnight() {
    if (!this.isInside) {
      this.enterMansionInterior();
    }
    if (!this.powerCutTriggered) {
      this.triggerPowerCut();
    }
    if (this.midnightReached) return;
    this.clockMinuteStep = 7;
    this.midnightReached = true;
    this.hud?.setClock('12:00 AM', true);
    this.soundManager?.playOneShot(SOUND_KEYS.CLOCK_CHIME, 0.78, { repeat: 3, intervalSec: 2.35 });
    this.gejjeAudio?.start();
    this.updateObjectiveHud();
    this.hud?.setBanner('12:00 AM! Investigate the anklet bells on the 2nd Floor.');
  }

  buildFlashlightHand(camera) {
    const group = new THREE.Group();
    group.position.set(0.26, -0.22, -0.44);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.45,
      metalness: 0.65,
    });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.24, 12), bodyMat);
    barrel.rotation.x = Math.PI / 2;

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.06, 12), bodyMat);
    head.rotation.x = Math.PI / 2;
    head.position.z = -0.13;

    const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 12), lensMat);
    lens.position.z = -0.162;
    lens.rotation.y = Math.PI;

    const spot = new THREE.SpotLight(0xfff1cf, 62, 38, Math.PI / 5.6, 0.58, 1.4);
    spot.position.set(0, 0, -0.16);
    configureSoftShadow(spot, {
      mapSize: 1024,
      radius: 2.5,
      bias: -0.0005,
      normalBias: 0.02,
      near: 0.25,
      far: 38,
    });

    const target = new THREE.Object3D();
    target.position.set(-0.18, 0.14, -14);
    group.add(target);
    spot.target = target;

    group.add(barrel, head, lens, spot);

    // Night 2 & 3 Handheld Brass Oil Lamp (Deepa) — toggled via setUseDeepa(true)
    const fVis = new THREE.Group();
    fVis.add(barrel, head, lens);
    group.add(fVis);

    const deepaGrp = new THREE.Group();
    const brassDeepaMat = new THREE.MeshStandardMaterial({ color: 0xc29338, metalness: 0.85, roughness: 0.3 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.032, 0.045, 12), brassDeepaMat);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 0.055, 10), brassDeepaMat);
    stem.position.y = -0.04;
    const dFlame = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffb84d }));
    dFlame.position.set(0, 0.035, -0.02);
    const dLight = new THREE.PointLight(0xffa448, 0, 18, 1.5);
    dLight.position.set(0, 0.08, -0.06);
    deepaGrp.add(cup, stem, dFlame, dLight);
    deepaGrp.position.set(-0.02, -0.02, 0.04);
    deepaGrp.visible = false;
    group.add(deepaGrp);

    camera.add(group);

    this.flashlightGroup = group;
    this.flashlightSpot = spot;
    this.flashlightLensMat = lensMat;
    this.flashlightVisuals = fVis;
    this.deepaGroup = deepaGrp;
    this.deepaLight = dLight;
    this.deepaFlame = dFlame;
  }

  setUseDeepa(enabled) {
    this.useDeepa = Boolean(enabled);
    if (this.flashlightVisuals) this.flashlightVisuals.visible = !this.useDeepa;
    if (this.deepaGroup) this.deepaGroup.visible = this.useDeepa;
    this.updateLightOutputs();
  }

  updateLightOutputs() {
    if (!this.flashlightSpot) return;
    if (this.useDeepa) {
      this.flashlightSpot.intensity = this.flashlightOn ? 38 : 0;
      this.flashlightSpot.color.setHex(0xffb85c);
      if (this.deepaLight) this.deepaLight.intensity = this.flashlightOn ? 3.2 : 0;
      if (this.deepaFlame) this.deepaFlame.visible = this.flashlightOn;
    } else {
      this.flashlightSpot.intensity = this.flashlightOn ? 62 : 0;
      this.flashlightSpot.color.setHex(0xfff1cf);
      if (this.deepaLight) this.deepaLight.intensity = 0;
      if (this.deepaFlame) this.deepaFlame.visible = false;
    }
    this.flashlightLensMat?.color.setHex(this.flashlightOn ? 0xfff0c2 : 0x222222);
    this.hud?.setBattery(this.battery, this.flashlightOn);
  }

  spawnArrivalBats(scene) {
    // 15 dark triangle/box bats erupting from the mansion roof into the night sky
    const batMat = new THREE.MeshStandardMaterial({
      color: 0x26232e,
      emissive: 0x10131d,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    const wingGeo = new THREE.ConeGeometry(0.28, 0.64, 3);

    for (let i = 0; i < 15; i++) {
      const bat = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.28), batMat);
      body.castShadow = true;

      const leftWing = new THREE.Mesh(wingGeo, batMat);
      leftWing.rotation.z = Math.PI / 2;
      leftWing.position.x = -0.28;
      leftWing.castShadow = true;

      const rightWing = new THREE.Mesh(wingGeo, batMat);
      rightWing.rotation.z = -Math.PI / 2;
      rightWing.position.x = 0.28;
      rightWing.castShadow = true;

      bat.add(body, leftWing, rightWing);
      bat.position.set(
        (Math.random() - 0.5) * 9.5,
        11.2 + Math.random() * 2.2,
        -0.4 - Math.random() * 3.0
      );

      scene.add(bat);
      this.bats.push({
        group: bat,
        leftWing,
        rightWing,
        vx: (Math.random() - 0.5) * 3.6,
        vy: 3.4 + Math.random() * 2.4,
        vz: 2.2 + Math.random() * 2.8,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  buildMansionWorld(scene) {
    // Build the detailed 3-tier ancestral mansion exterior using ONLY textures extracted from reference images
    const mansion = createAncestralMansion({ includeInteriorShell: true });
    scene.add(mansion.group);

    const stoneMat = mansion.materials.plinthMat;
    const exteriorWallMat = mansion.materials.wallMat;
    const rustMat = new THREE.MeshStandardMaterial({
      color: 0xdec0b4,
      map: createRustTexture(2, 1),
      roughness: 0.82,
      metalness: 0.45,
    });

    const addBox = (w, h, d, x, y, z, mat, solid = true) => {
      const tileScale = 3.2;
      const mesh = new THREE.Mesh(createScaledBoxGeometry(w, h, d, tileScale), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      if (solid) {
        this.colliders.push({
          minX: x - w / 2,
          maxX: x + w / 2,
          minY: y - h / 2,
          maxY: y + h / 2,
          minZ: z - d / 2,
          maxZ: z + d / 2,
        });
      }
      return mesh;
    };

    // Exterior ground & courtyard (cut out mansion footprint x: [-8.6..+8.6], z: [-17.8..0] so interior floors & basement stairs stay clear)
    const addGroundStrip = (w, d, cx, cz) => {
      const geo = new THREE.PlaneGeometry(w, d);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * (w / 4.0), uv.getY(i) * (d / 4.0));
      }
      uv.needsUpdate = true;
      const strip = new THREE.Mesh(geo, stoneMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(cx, 0, cz);
      strip.receiveShadow = true;
      scene.add(strip);
    };
    addGroundStrip(120, 60, 0, 30);         // South courtyard (z: 0..+60)
    addGroundStrip(120, 42.2, 0, -38.9);    // North grounds (z: -60..-17.8)
    addGroundStrip(51.4, 17.8, -34.3, -8.9); // West side (x: -60..-8.6)
    addGroundStrip(51.4, 17.8, 34.3, -8.9);  // East side (x: +8.6..+60)

    // Rusted iron gate pillars & opened double gate wings behind player spawn (z = 11.2)
    addBox(1.0, 3.6, 1.0, -4.0, 1.8, 11.2, stoneMat);
    addBox(1.0, 3.6, 1.0, 4.0, 1.8, 11.2, stoneMat);
    const buildOpenGateLeaf = (hingeX, dirSign) => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0, 11.2);
      pivot.rotation.y = -dirSign * (Math.PI * 0.4); // Swung inward toward courtyard
      scene.add(pivot);
      for (const ry of [0.6, 2.2]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.12, 0.12), rustMat);
        rail.position.set(dirSign * 1.72, ry, 0);
        rail.castShadow = true;
        rail.receiveShadow = true;
        pivot.add(rail);
      }
      const barGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6);
      for (let bx = 0.25; bx <= 3.35; bx += 0.5) {
        const bar = new THREE.Mesh(barGeo, rustMat);
        bar.position.set(dirSign * bx, 1.38, 0);
        bar.castShadow = true;
        bar.receiveShadow = true;
        pivot.add(bar);
      }
    };
    buildOpenGateLeaf(-3.45, 1);
    buildOpenGateLeaf(3.45, -1);

    // Exterior courtyard, front stone steps, veranda porch & entrance threshold ramps
    this.floorZones.push({ minX: -7.5, maxX: 7.5, minZ: 4.35, maxZ: 16.5, y: 0 });
    this.ramps.push({
      minX: -1.85,
      maxX: 1.85,
      minZ: 2.5,
      maxZ: 4.45,
      startZ: 4.45,
      endZ: 2.5,
      startY: 0,
      endY: 0.7,
    });
    this.floorZones.push({ minX: -10.5, maxX: 10.5, minZ: 0.2, maxZ: 2.65, y: 0.7 });
    this.ramps.push({
      minX: -1.35,
      maxX: 1.35,
      minZ: -1.15,
      maxZ: 0.25,
      startZ: 0.25,
      endZ: -1.15,
      startY: 0.7,
      endY: 0,
    });

    // Balustrade & veranda edge colliders so player stays behind railings
    this.colliders.push(
      { minX: -11.2, maxX: -2.05, minY: 0.7, maxY: 2.2, minZ: 2.0, maxZ: 2.45 },
      { minX: 2.05, maxX: 11.2, minY: 0.7, maxY: 2.2, minZ: 2.0, maxZ: 2.45 },
      { minX: -11.2, maxX: -10.6, minY: 0.7, maxY: 2.2, minZ: 0, maxZ: 2.5 },
      { minX: 10.6, maxX: 11.2, minY: 0.7, maxY: 2.2, minZ: 0, maxZ: 2.5 }
    );

    // Subtle warm veranda lantern light under the front gable canopy (no shadow pass needed)
    const porchLantern = new THREE.PointLight(0xffa44d, 2.2, 7.5, 1.8);
    porchLantern.position.set(0, 3.1, 1.9);
    scene.add(porchLantern);

    // Varied multi-style trees framing the mansion grounds (kept clear of upper-left moon)
    createProceduralTrees(scene, [
      { x: 13.8, z: 9.5, style: 'gnarled', heightScale: 1.15, widthScale: 1.1 },
      { x: 16.0, z: 2.0, style: 'pine', heightScale: 1.35, widthScale: 1.0 },
      { x: 14.5, z: -6.5, style: 'dead', heightScale: 1.05, widthScale: 1.0 },
      { x: 17.0, z: -15.0, style: 'cypress', heightScale: 1.4, widthScale: 0.95 },
      { x: -16.5, z: 12.0, style: 'pine', heightScale: 0.85, widthScale: 0.95 },
      { x: -16.0, z: 3.5, style: 'dead', heightScale: 0.72, widthScale: 0.9 },
      { x: -14.5, z: -12.0, style: 'gnarled', heightScale: 1.25, widthScale: 1.05 },
      { x: -17.5, z: -21.0, style: 'cypress', heightScale: 1.3, widthScale: 1.0 },
      { x: 8.5, z: -24.5, style: 'pine', heightScale: 1.45, widthScale: 1.1 },
      { x: -4.5, z: -25.5, style: 'gnarled', heightScale: 1.2, widthScale: 1.15 },
    ]);

    // =====================================================
    // Outer Shell of 3-Story Mansion (x: -9..9, z: 0..-18, y: 0..11.4) using exterior plaster
    // =====================================================
    // Front wall with doorway cutout at x: [-1.4, +1.4], y: [0..3.65]
    addBox(7.6, 11.4, 0.5, -5.2, 5.7, 0, exteriorWallMat);
    addBox(7.6, 11.4, 0.5, 5.2, 5.7, 0, exteriorWallMat);
    addBox(2.8, 7.75, 0.5, 0, 7.52, 0, exteriorWallMat);

    // Carved Front Door collision (visual door mesh built inside createAncestralMansion)
    this.frontDoorMesh = mansion.frontDoorMesh;
    this.colliders.push({
      minX: -1.4,
      maxX: 1.4,
      minY: 0,
      maxY: 3.7,
      minZ: -0.2,
      maxZ: 0.25,
    });

    // Side & Back perimeter walls (Ground through 2nd floor exterior shell)
    addBox(0.5, 11.4, 18.0, -8.8, 5.7, -9, exteriorWallMat);
    // East wall split around 2nd-floor Dance Room doorway (y: 8.0..11.12, z: -3.72..-1.88)
    addBox(0.5, 8.0, 18.0, 8.8, 4.0, -9, exteriorWallMat);
    addBox(0.5, 3.4, 14.28, 8.8, 9.7, -10.86, exteriorWallMat);
    addBox(0.5, 3.4, 1.88, 8.8, 9.7, -0.94, exteriorWallMat);
    addBox(0.5, 0.28, 1.84, 8.8, 11.26, -2.8, exteriorWallMat);
    addBox(18.0, 11.4, 0.5, 0, 5.7, -17.8, exteriorWallMat);
    this.danceRoomObstructions = mansion.danceRoomObstructions || [];

    // Build detailed architectural Haveli interior (all floors, staircases, ceilings, furnishings & PBR textures)
    const interior = createHaveliInterior({
      scene,
      colliders: this.colliders,
      floorZones: this.floorZones,
      ramps: this.ramps,
      candles: this.candles,
      batteryPickups: this.batteryPickups,
    });
    this.lockedDoorMesh = interior.lockedDoorMesh;
    this.lockedDoorPivot = interior.lockedDoorPivot;
    this.lockedDoorCollider = interior.lockedDoorCollider;
    this.chainGroup = interior.chainGroup;
    this.diaryPageMesh = interior.diaryPageMesh;
    this.phoneMesh = interior.phoneScreen;
    this.bedroomPhonePos = interior.bedroomPhonePos;
    this.phoneLedMat = interior.phoneLedMat;
    this.houseLights = interior.houseLights;
    this.poojaZone = interior.poojaZone;
    this.hideSpots = interior.hideSpots;
    this.relicItems = interior.relicItems;
    this.sacredLamps = interior.sacredLamps;
    this.stairMistBarrier = interior.stairMistBarrier;
    this.danceRoomGroup = interior.danceRoomGroup;
    this.ritualAltarPos = interior.ritualAltarPos;
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    if (!this.useDeepa && this.battery <= 0) this.flashlightOn = false;

    this.soundManager?.playOneShot(SOUND_KEYS.FLASHLIGHT_TAP, 0.65);
    this.updateLightOutputs();
    if (this.isHiding) {
      this.hud?.setBanner(
        this.flashlightOn
          ? 'Press [F] to kill your light so Nagavalli passes by!'
          : 'Hidden in the dark — wait until the bells fade...'
      );
    }
  }

  handleInteract() {
    if (this.isHiding) {
      this.exitHiding();
      return;
    }

    if (this.nearbyPickup && !this.nearbyPickup.collected) {
      this.collectBattery(this.nearbyPickup);
      return;
    }

    if (this.activePromptAction === 'pickupRelic' && this.nearbyRelic) {
      this.collectRelic(this.nearbyRelic);
    } else if (this.activePromptAction === 'lightLamp' && this.nearbyLamp) {
      this.lightSacredLamp(this.nearbyLamp);
    } else if (this.activePromptAction === 'performRitual') {
      this.performAmavasyaRitual();
    } else if (this.activePromptAction === 'hideSpot' && this.nearbyHideSpot) {
      this.enterHiding(this.nearbyHideSpot);
    } else if (this.activePromptAction === 'unlockFrontDoor') {
      this.triggerDoorUnlockCutscene();
    } else if (this.activePromptAction === 'investigateLockedDoor') {
      if (this.currentNight === 1 && this.midnightReached && !this.mohanTriggered) {
        this.triggerMohanEvent();
      } else {
        this.soundManager?.playOneShot(SOUND_KEYS.LOCKED_DOOR, 0.75);
        this.showTempBanner(
          this.currentNight === 3
            ? 'Light all 3 Sacred Brass Lamps to weaken her and clear the stairs!'
            : 'Locked tight from inside... Wait for midnight.'
        );
      }
    } else if (this.activePromptAction === 'inspectBreaker') {
      this.soundManager?.playOneShot(SOUND_KEYS.BREAKER_BOX, 0.75);
      this.breakerFlipped = true;
      if (this.night1Stage === 'powerCut' || this.night1Stage === 'arrival') {
        this.night1Stage = 'breakerChecked';
        this.insideElapsed = Math.max(this.insideElapsed, 19.5); // 1.5s to 12:00 AM
        this.updateObjectiveHud();
        this.showTempBanner('Breaker is dead! Listen — anklet bells echoing on the 2nd Floor...');
      } else {
        this.showTempBanner('The main breaker is dead. Something cut the lines upstairs.');
      }
    } else if (this.activePromptAction === 'callSachin') {
      this.triggerSachinCallCutscene();
    }
  }

  collectBattery(pickup) {
    pickup.collected = true;
    pickup.mesh.visible = false;
    this.battery = Math.min(100, this.battery + 45);
    this.soundManager?.playOneShot(SOUND_KEYS.FLASHLIGHT_TAP, 0.65);
    this.hud?.setBattery(this.battery, this.flashlightOn);
    this.showTempBanner('Collected Spare Battery (+45%)');
  }

  openPauseMenu() {
    if (this.isPaused || this.isCutscenePlaying) return;
    this.isPaused = true;
    this.keys.clear();
    this.isDraggingLook = false;
    this.soundManager?.stopLoop('footsteps');
    this.gejjeAudio?.stopPhoneRing();
    this.mobileControls?.setVisible(false);
    this.hud?.setCrosshairVisible(false);
    this.hud?.setBanner('');
    this.pauseMenu?.open();
  }

  resumeFromPause() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.pauseMenu?.close();
    this.mobileControls?.setVisible(true);
    if (isMobileTouchDevice()) {
      this.hud?.setCrosshairVisible(true);
    }
    if (this.night1Stage === 'escapeToBedroom' && !this.isCutscenePlaying) {
      this.gejjeAudio?.startPhoneRing();
    }
    if (!isMobileTouchDevice() && !this.isCutscenePlaying && !this.mohanTriggered && this.canvas) {
      try {
        const res = this.canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => { });
        }
      } catch {
        // Fallback drag look remains active
      }
    }
  }

  updateObjectiveHud() {
    if (!this.hud) return;

    if (!this.isInside) {
      this.hud.setObjective('Walk up the porch stairs & unlock the main door [E]');
      return;
    }

    if (this.currentNight === 1) {
      if (this.night1Stage === 'escapeToBedroom') {
        this.hud.setObjective('Run down to the 1st Floor West Bedroom & answer the ringing phone [E]');
      } else if (this.midnightReached || this.night1Stage === 'breakerChecked') {
        this.hud.setObjective('Climb to the 2nd Floor East corridor & inspect the Locked Door [E]');
      } else if (this.powerCutTriggered) {
        this.hud.setObjective('Head down the NW Basement stairs & check the Main Breaker [E]');
      } else {
        this.hud.setObjective('Explore the Grand Hall & rooms before midnight');
      }
      return;
    }

    if (this.currentNight === 2) {
      if (this.poojaEscapeReady) {
        this.hud.setObjective('All 3 Relics collected! Sprint to the Ground SE Pooja Room!');
      } else {
        const roomMap = {
          salangai: 'Anklet (Ground NE Kitchen)',
          confession: 'Letter (1st Fl Study)',
          necklace: 'Necklace (Basement)',
        };
        const remaining = this.relicItems
          .filter((r) => !r.collected)
          .map((r) => roomMap[r.id] || r.name);
        this.hud.setObjective(
          `Collect Relics (${this.relicsCollected}/3): ${remaining.join(' • ')}`
        );
      }
      return;
    }

    if (this.currentNight === 3) {
      if (this.ritualCompleted) {
        this.hud.setObjective('');
      } else if (this.night3DoorUnlocked) {
        this.hud.setObjective("Enter Nagavalli's open 2nd-Floor Dance Room & light Karpoora [E]");
      } else {
        const floorHint = {
          'Basement Sacred Lamp': 'Basement',
          'Ground Hall Sacred Lamp': 'Ground Hall',
          '1st Floor Sacred Lamp': '1st Floor',
        };
        const remaining = this.sacredLamps
          .filter((l) => !l.lit)
          .map((l) => floorHint[l.label] || l.label);
        this.hud.setObjective(
          `Light Sacred Brass Lamps (${this.lampsLit}/3): ${remaining.join(' • ')}`
        );
      }
    }
  }

  showTempBanner(text) {
    clearTimeout(this.statusMessageTimer);
    this.hud?.setBanner(text);
    this.statusMessageTimer = setTimeout(() => {
      if (this.isPointerLocked) {
        this.hud?.setBanner('');
      }
    }, 2800);
  }

  triggerDoorUnlockCutscene() {
    this.isCutscenePlaying = true;
    this.soundManager?.stopLoop('footsteps');
    this.soundManager?.stopLoop('ambience');
    playDoorUnlock();
    this.hud?.setPrompt('');
    this.hud?.setBanner('');
    this.hud?.setObjective('');
    this.hud?.setCrosshairVisible(false);

    this.activeCutscene = new VideoCutscene();
    this.activeCutscene.play({
      parent: this.uiRoot,
      src: '/videos/cutscene_02_door_open.mp4',
      title: 'ACT 2 — ENTERING NAGAVALLI MANOR',
      subtitle: 'The broker’s rusted key turns with a dry screech...',
      onComplete: () => {
        this.activeCutscene = null;
        this.isCutscenePlaying = false;
        this.enterMansionInterior();
      },
    });
  }

  enterMansionInterior() {
    this.isInside = true;
    if (this.rain) {
      this.rain.mesh.visible = false;
    }
    this.groundY = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.camera.position.set(0, EYE_HEIGHT, -2.5);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    this.insideElapsed = 0;
    this.clockMinuteStep = 0;
    this.night1Stage = 'arrival';
    this.soundManager?.startLoop('ambience', SOUND_KEYS.INTERIOR_AMBIENCE, 0.34);
    this.hud?.setClock('11:53 PM', false);
    this.updateObjectiveHud();
    this.hud?.setBanner('Explore the mansion... (Click canvas to capture mouse)');
  }

  triggerPowerCut() {
    if (this.powerCutTriggered) return;
    this.powerCutTriggered = true;
    this.night1Stage = 'powerCut';
    this.soundManager?.playOneShot(SOUND_KEYS.POWER_CUT, 0.85);
    for (const h of this.houseLights) {
      h.light.intensity = 0;
      h.bulbMat.color.setHex(0x161618);
    }
    this.updateObjectiveHud();
    this.hud?.setBanner('Power cut! Go down the NW Basement stairs to check the main breaker.');
  }

  triggerMohanEvent() {
    if (this.mohanTriggered) return;
    this.mohanTriggered = true;
    this.diaryDropped = true;
    this.night1Stage = 'escapeToBedroom';
    this.gejjeAudio?.stop();
    playMohanSting();
    this.soundManager?.playOneShot(SOUND_KEYS.LOCKED_DOOR, 0.55);
    this.soundManager?.playOneShot(SOUND_KEYS.MOHAN_WHISPER, 0.95);

    if (this.diaryPageMesh) {
      this.diaryPageMesh.visible = true;
    }

    this.hud?.setPrompt('');
    this.hud?.showWhisper('Mohan... Andar aaja...');
    clearTimeout(this.whisperTimer);
    this.whisperTimer = setTimeout(() => {
      this.hud?.hideWhisper();
      if (!this.isPaused && !this.isCutscenePlaying) {
        this.gejjeAudio?.startPhoneRing();
      }
      this.updateObjectiveHud();
      this.hud?.setBanner('Run downstairs to the 1st Floor West Bedroom and call Sachin! ([E])');
    }, 4200);
  }

  async triggerSachinCallCutscene() {
    if (this.isCutscenePlaying) return;
    this.isCutscenePlaying = true;
    this.night1Stage = 'sachinCalled';
    this.soundManager?.stopLoop('footsteps');
    this.gejjeAudio?.stopPhoneRing();
    this.soundManager?.stopLoop('ambience');
    this.soundManager?.stopOneShots();
    this.hud?.hideWhisper();
    this.hud?.setPrompt('');
    this.hud?.setBanner('');
    this.hud?.setObjective('');
    this.hud?.setCrosshairVisible(false);

    await this.manager?.fadeCurtain(true);
    if (!this.threeScene) return;

    this.activeCutscene = new VideoCutscene();
    this.activeCutscene.play({
      parent: this.uiRoot,
      src: '/videos/nagavalli_cutscene2_1080p.mp4',
      title: 'CALLING SACHIN — THE CURSE OF NAGAVALLI',
      subtitle:
        'Mohan tells Sachin everything. Sachin reveals Nagavalli’s betrayal 50 years ago and warns: "Collect the 3 bound relics hidden in the house before Mahaguru and I arrive for the Pooja!"',
      durationMs: 6000,
      onComplete: async () => {
        await this.manager?.fadeCurtain(true);
        if (!this.threeScene) return;
        this.activeCutscene = null;
        this.isCutscenePlaying = false;
        this.startNight2Hunt({ skipMorningCutscene: false });
        await this.manager?.fadeCurtain(false);
      },
    });
    await this.manager?.fadeCurtain(false);
  }

  startNight2Hunt({ skipMorningCutscene = false } = {}) {
    const beginHunt = () => {
      this.isInside = true;
      this.currentNight = 2;
      this.midnightReached = true;
      this.mohanTriggered = true;
      this.night1Stage = 'sachinCalled';
      this.isHiding = false;
      this.activeHideSpot = null;
      this.relicsCollected = 0;
      this.poojaEscapeReady = false;
      if (this.rain) this.rain.mesh.visible = false;

      // Turn off overhead bulbs & unchain Nagavalli's door
      for (const h of this.houseLights) {
        h.light.intensity = 0;
        h.bulbMat.color.setHex(0x161618);
      }
      if (this.chainGroup) this.chainGroup.visible = false;
      playChainSnap();

      // Equip Mahaguru's Brass Oil Lamp (Deepa) & reveal 3 Bound Relics
      this.battery = 100;
      this.flashlightOn = true;
      this.setUseDeepa(true);
      for (const r of this.relicItems) {
        r.collected = false;
        r.group.visible = true;
      }
      for (const l of this.sacredLamps) {
        l.group.visible = false;
      }
      if (this.stairMistBarrier) this.stairMistBarrier.visible = false;
      if (this.danceRoomGroup) this.danceRoomGroup.visible = false;
      this.danceRoomObstructions?.forEach((m) => {
        m.visible = true;
      });

      // Spawn Nagavalli ghost patrolling 1st & 2nd floors with moving spatial gejje
      this.soundManager?.startLoop('ambience', SOUND_KEYS.INTERIOR_AMBIENCE, 0.34);
      this.ghost?.activate({ x: 6.2, y: 8.0, z: -2.8, baseSpeed: 2.35, chaseSpeed: 3.45 });
      if (this.ghost) {
        this.gejjeAudio?.setSourceObject(this.ghost.group);
      }
      this.gejjeAudio?.start({ gejjeOnly: true });

      this.hud?.setClock('12:00 AM • NIGHT 2', true);
      this.hud?.setControlsHint('WASD: Walk • F: Light/Dark • E: Hide / Collect • P/ESC: Pause');
      this.updateObjectiveHud();
      this.hud?.setBanner('Kill your light [F] and hide in cupboards or under cots if you hear gejje!');
    };

    if (skipMorningCutscene) {
      beginHunt();
      return;
    }

    this.isCutscenePlaying = true;
    this.activeCutscene = new VideoCutscene();
    this.activeCutscene.play({
      parent: this.uiRoot,
      src: '/videos/cutscene_04_night2_morning.mp4',
      title: 'NIGHT 2 — THE STORM & MAHAGURU’S DEEPA',
      subtitle:
        'Monsoon floods block the dirt road. Mahaguru hands you a Brass Deepa: "Listen to the gejje—kill your light [F] and hide in cupboards or under cots while gathering her 3 relics!"',
      durationMs: 5500,
      onComplete: () => {
        this.activeCutscene = null;
        this.isCutscenePlaying = false;
        beginHunt();
      },
    });
  }

  enterHiding(spot) {
    this.isHiding = true;
    this.activeHideSpot = spot;
    this.mobileControls?.setHidingState(true);
    this.keys.clear();
    this.camera.position.copy(spot.hidePos);
    this.yaw = spot.peekYaw;
    this.pitch = 0;
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.soundManager?.playOneShot(SOUND_KEYS.FLASHLIGHT_TAP, 0.5);
    this.hud?.setPrompt('[E] Exit Hiding');
    this.hud?.setBanner(
      this.flashlightOn ? 'Press [F] to kill your light so Nagavalli passes by!' : 'Hidden in the dark — wait until the bells fade...'
    );
  }

  exitHiding() {
    if (!this.isHiding || !this.activeHideSpot) return;
    const spot = this.activeHideSpot;
    this.isHiding = false;
    this.activeHideSpot = null;
    this.mobileControls?.setHidingState(false);
    this.groundY = spot.exitPos.y;
    this.camera.position.set(spot.exitPos.x, this.groundY + EYE_HEIGHT, spot.exitPos.z);
    this.soundManager?.playOneShot(SOUND_KEYS.FLASHLIGHT_TAP, 0.5);
    this.hud?.setPrompt('');
  }

  collectRelic(relic) {
    if (relic.collected) return;
    relic.collected = true;
    relic.group.visible = false;
    this.relicsCollected += 1;
    playRelicPickup();
    this.updateObjectiveHud();

    if (this.relicsCollected < 3) {
      this.hud?.setBanner(`Relic Found: ${relic.name} (${this.relicsCollected}/3 Collected)`);
    } else {
      this.poojaEscapeReady = true;
      if (this.ghost) this.ghost.forcedHunt = true;
      playMohanSting();
      this.hud?.setBanner('All 3 Relics collected! Sprint to the Ground SE Pooja Room before she catches you!');
    }
  }

  triggerNight2Escape() {
    if (!this.poojaEscapeReady || this.currentNight !== 2) return;
    this.poojaEscapeReady = false;
    this.ghost?.deactivate();
    this.gejjeAudio?.stop();
    playRelicPickup();
    this.hud?.setClock('03:00 AM', false);
    this.startNight3Ritual({ skipCutscene: false });
  }

  handleCaughtByGhost() {
    if (this.isCutscenePlaying || this.jumpscareActive) return;
    this.jumpscareActive = true;
    this.isCutscenePlaying = true;
    this.keys.clear();
    this.soundManager?.stopLoop('footsteps');
    this.gejjeAudio?.stop();
    this.soundManager?.playOneShot(SOUND_KEYS.NAGAVALLI_JUMPSCARE, 0.95);

    if (this.jumpscareFlashEl) {
      this.jumpscareFlashEl.style.opacity = '1';
    }
    this.hud?.setPrompt('');
    this.hud?.showWhisper('RA RA...');

    if (this.ghost) {
      this.ghost.startJumpscare(this.lastElapsed, this.camera);
      // Lock player view directly onto Nagavalli's face during the lunge
      this.camera.lookAt(
        this.ghost.group.position.x,
        this.ghost.group.position.y + 1.5,
        this.ghost.group.position.z
      );
      this.yaw = this.camera.rotation.y;
      this.pitch = this.camera.rotation.x;
    }

    const baseCamX = this.camera.position.x;
    const baseCamY = this.camera.position.y;
    this.jumpscareBasePos = { x: baseCamX, y: baseCamY };

    clearTimeout(this.jumpscareTimer);
    this.jumpscareTimer = setTimeout(() => {
      if (this.jumpscareFlashEl) {
        this.jumpscareFlashEl.style.opacity = '0';
      }
      this.hud?.hideWhisper();
      this.jumpscareActive = false;
      this.isCutscenePlaying = false;
      this.ghost?.deactivate();

      if (this.currentNight === 2) {
        this.groundY = 0;
        this.camera.position.set(6.5, EYE_HEIGHT, -2.4); // Pooja safe respawn
        this.ghost?.activate({ x: 6.2, y: 8.0, z: -2.8, baseSpeed: 2.35, chaseSpeed: 3.45 });
        if (this.ghost) this.ghost.forcedHunt = this.relicsCollected >= 3;
        this.gejjeAudio?.start({ gejjeOnly: true });
        this.updateObjectiveHud();
        this.hud?.setBanner('Kill your light [F] and hide when the gejje grows loud!');
      } else if (this.currentNight === 3) {
        this.groundY = 0;
        this.camera.position.set(0, EYE_HEIGHT, -2.5);
        this.ghost?.activate({ x: 0, y: 4.0, z: -14.2, baseSpeed: 2.8, chaseSpeed: 3.85 });
        this.gejjeAudio?.start({ gejjeOnly: true });
        this.updateObjectiveHud();
        this.hud?.setBanner('Light the 3 Sacred Lamps to weaken her!');
      } else {
        this.camera.position.set(baseCamX, baseCamY, this.camera.position.z);
      }
    }, 2400);
  }

  startNight3Ritual({ skipCutscene = false } = {}) {
    const beginNight3 = () => {
      this.isInside = true;
      this.currentNight = 3;
      this.midnightReached = true;
      this.isHiding = false;
      this.activeHideSpot = null;
      this.lampsLit = 0;
      this.night3DoorUnlocked = false;
      this.ritualCompleted = false;
      if (this.rain) this.rain.mesh.visible = false;
      if (this.threeScene) this.threeScene.fog.density = 0.064;

      for (const h of this.houseLights) {
        h.light.intensity = 0;
        h.bulbMat.color.setHex(0x161618);
      }
      if (this.chainGroup) this.chainGroup.visible = false;
      for (const r of this.relicItems) {
        r.collected = true;
        r.group.visible = false;
      }

      // Reveal 3 Sacred Brass Lamps & Dark Mist blocking 2nd-floor stairs
      for (const lamp of this.sacredLamps) {
        lamp.lit = false;
        lamp.group.visible = true;
        lamp.flame.visible = false;
        lamp.light.intensity = 0;
      }
      if (this.stairMistBarrier) {
        this.stairMistBarrier.visible = true;
        this.stairMistCollider = {
          minX: -8.6,
          maxX: -4.9,
          minY: 4.0,
          maxY: 9.0,
          minZ: -8.0,
          maxZ: -6.2,
        };
        this.colliders.push(this.stairMistCollider);
      }
      if (this.danceRoomGroup) this.danceRoomGroup.visible = true;
      this.danceRoomObstructions?.forEach((m) => {
        m.visible = false;
      });

      this.groundY = 0;
      this.yaw = 0;
      this.pitch = 0;
      this.camera.position.set(0, EYE_HEIGHT, -2.5);
      this.camera.rotation.set(0, 0, 0, 'YXZ');
      this.setUseDeepa(true);
      this.flashlightOn = true;

      this.ghost?.activate({ x: 0, y: 4.0, z: -14.2, baseSpeed: 2.8, chaseSpeed: 3.9 });
      if (this.ghost) this.gejjeAudio?.setSourceObject(this.ghost.group);
      this.soundManager?.startLoop('ambience', SOUND_KEYS.INTERIOR_AMBIENCE, 0.34);
      this.gejjeAudio?.start({ gejjeOnly: true });

      this.hud?.setClock('12:00 AM • AMAVASYA', true);
      this.hud?.setControlsHint('WASD: Walk • F: Light/Dark • E: Light Lamp / Hide • P/ESC: Pause');
      this.updateObjectiveHud();
      this.hud?.setBanner('Night 3: Light 3 Sacred Brass Lamps (0/3) to clear the 2nd-Floor stairs!');
    };

    if (skipCutscene) {
      beginNight3();
      return;
    }

    this.isCutscenePlaying = true;
    this.soundManager?.stopLoop('footsteps');
    this.soundManager?.stopLoop('ambience');
    this.soundManager?.stopOneShots();
    this.hud?.setPrompt('');
    this.hud?.setBanner('');
    this.hud?.setObjective('');
    this.hud?.setCrosshairVisible(false);
    this.activeCutscene = new VideoCutscene();
    this.activeCutscene.play({
      parent: this.uiRoot,
      src: '/videos/cutscene_05_night3_evening.mp4',
      title: 'NIGHT 3 — THE AMAVASYA RITUAL',
      subtitle:
        'Amavasya (New Moon). Mahaguru warns: "Light the 3 Sacred Brass Lamps to clear the dark mist, enter her 2nd-Floor dance room, place the relics, and light the Karpoora!"',
      durationMs: 5500,
      onComplete: () => {
        this.activeCutscene = null;
        this.isCutscenePlaying = false;
        beginNight3();
      },
    });
  }

  lightSacredLamp(lamp) {
    if (lamp.lit) return;
    lamp.lit = true;
    lamp.flame.visible = true;
    lamp.light.intensity = 4.2;
    this.lampsLit += 1;
    playRelicPickup();

    if (this.lampsLit < 3) {
      this.updateObjectiveHud();
      this.hud?.setBanner(`Sacred Lamps Lit (${this.lampsLit}/3) — Light the remaining lamps!`);
    } else {
      // Clear stair mist & unlock Nagavalli's 2nd-Floor Classical Dance Room!
      this.night3DoorUnlocked = true;
      if (this.stairMistBarrier) this.stairMistBarrier.visible = false;
      if (this.stairMistCollider) {
        this.colliders = this.colliders.filter((c) => c !== this.stairMistCollider);
        this.stairMistCollider = null;
      }
      if (this.lockedDoorCollider) {
        this.colliders = this.colliders.filter((c) => c !== this.lockedDoorCollider);
        this.lockedDoorCollider = null;
      }
      this.floorZones.push({ minX: 7.8, maxX: 13.1, minZ: -4.6, maxZ: -0.8, y: 8 });
      if (this.ghost) {
        this.ghost.baseSpeed = 1.85;
        this.ghost.chaseSpeed = 2.6;
      }
      playDoorUnlock();
      this.updateObjectiveHud();
      this.hud?.setBanner('All 3 Lamps Lit! Go up to Nagavalli’s open 2nd-Floor Room and perform the Ritual!');
    }
  }

  performAmavasyaRitual() {
    if (this.ritualCompleted || this.isCutscenePlaying) return;
    this.ritualCompleted = true;
    this.isCutscenePlaying = true;
    this.ghost?.deactivate();
    this.gejjeAudio?.stop();
    this.soundManager?.stopLoop('footsteps');
    this.soundManager?.stopLoop('ambience');
    this.soundManager?.stopOneShots();
    playRelicPickup();
    this.hud?.setPrompt('');
    this.hud?.setBanner('');
    this.hud?.setObjective('');
    this.hud?.setCrosshairVisible(false);

    this.activeCutscene = new VideoCutscene();
    this.activeCutscene.play({
      parent: this.uiRoot,
      src: '/videos/cutscene_06_ending.mp4',
      title: '12:00 AM: NAGAVALLI — PEACE AT DAWN',
      subtitle:
        'Golden Karpoora light fills the room. Nagavalli’s spirit bows peacefully as the gejje chimes a gentle farewell. Dawn breaks over the mansion—the curse is finally lifted.',
      durationMs: 7000,
      onComplete: () => {
        this.activeCutscene = null;
        this.isCutscenePlaying = false;
        this.manager.transitionTo('credits');
      },
    });
  }

  update(dt, elapsed) {
    if (!this.camera) return;
    this.lastElapsed = elapsed;

    if (this.jumpscareActive && this.ghost) {
      const intensity = this.ghost.updateJumpscare(dt, elapsed, this.camera);
      if (this.jumpscareBasePos) {
        this.camera.position.x = this.jumpscareBasePos.x + Math.sin(elapsed * 37) * 0.065 * intensity;
        this.camera.position.y = this.jumpscareBasePos.y + Math.cos(elapsed * 53) * 0.04 * intensity;
      }
      if (this.jumpscareFlashEl) {
        this.jumpscareFlashEl.style.opacity = String(0.45 * intensity);
      }
      return;
    }

    // Flicker candles gently and bob uncollected batteries
    for (const c of this.candles) {
      const flicker = Math.sin(elapsed * 11 + c.phase) * 0.28 + Math.sin(elapsed * 23 + c.phase) * 0.14;
      c.light.intensity = Math.max(1.2, c.baseIntensity + flicker);
      c.flame.scale.setScalar(0.92 + flicker * 0.18);
    }
    for (const p of this.batteryPickups) {
      if (p.collected) continue;
      p.mesh.rotation.y = elapsed * 1.8;
      p.mesh.position.y = p.baseY + Math.sin(elapsed * 2.6) * 0.04;
    }

    if (this.rain && !this.isInside) {
      this.rain.update(dt, this.camera.position);
    }
    this.moon?.update(this.camera.position, !this.isInside);

    this.updateBats(dt, elapsed);

    if (this.diaryPageMesh?.visible && this.diaryPageMesh.position.x > 7.38) {
      this.diaryPageMesh.position.x = Math.max(7.38, this.diaryPageMesh.position.x - 1.2 * dt);
    }
    if (this.phoneLedMat) {
      const calling = this.night1Stage === 'escapeToBedroom';
      this.phoneLedMat.emissiveIntensity = calling
        ? 1.5 + Math.sin(elapsed * 9) * 0.9
        : 0.35;
    }

    if (this.lockedDoorPivot && this.night3DoorUnlocked) {
      this.lockedDoorPivot.rotation.y = THREE.MathUtils.lerp(
        this.lockedDoorPivot.rotation.y,
        -Math.PI * 0.45,
        1 - Math.exp(-3.5 * dt)
      );
    }
    if (this.deepaFlame?.visible) {
      this.deepaFlame.scale.setScalar(0.9 + Math.sin(elapsed * 16) * 0.14);
    }
    for (const r of this.relicItems) {
      if (!r.collected && r.group.visible) {
        r.group.rotation.y = elapsed * 1.4;
      }
    }

    if (this.isCutscenePlaying || this.isPaused) {
      this.mobileControls?.setVisible(false);
      return;
    }
    this.mobileControls?.setVisible(true);

    this.lightning?.update(dt, {
      anchorPos: this.camera.position,
      outdoor: !this.isInside,
      muted: this.mohanTriggered && this.currentNight === 1,
    });

    if (this.currentNight >= 2 && this.ghost?.active) {
      const p = this.camera.position;
      const inSafe =
        this.currentNight === 2 &&
        this.poojaZone &&
        this.groundY < 1.5 &&
        p.x >= this.poojaZone.minX &&
        p.x <= this.poojaZone.maxX &&
        p.z >= this.poojaZone.minZ &&
        p.z <= this.poojaZone.maxZ;

      if (inSafe && this.poojaEscapeReady) {
        this.triggerNight2Escape();
        return;
      }

      this.ghost.update(dt, elapsed, {
        playerPos: p,
        playerGroundY: this.groundY,
        isLightOn: this.flashlightOn,
        isHidden: this.isHiding && !this.flashlightOn,
        inSafeZone: inSafe,
        onAlert: () => {
          this.soundManager?.playOneShot(SOUND_KEYS.NAGAVALLI_RARA, 0.85);
          this.showTempBanner('Nagavalli spotted you! Run or kill the light [F]!');
        },
        onCatch: () => this.handleCaughtByGhost(),
      });
    }

    this.updateMovement(dt);
    this.updateFlashlightBattery(dt);
    if (this.currentNight === 1) {
      this.updateMidnightClock(dt);
    }
    this.updateContextPrompts();
  }

  updateBats(dt, elapsed) {
    if (this.bats.length === 0) return;
    this.batElapsed += dt;

    // Wait for SceneManager's 550ms fade-in curtain to clear before bats burst upward
    const isFlying = this.batElapsed > 0.55;
    if (isFlying && !this.batSoundPlayed) {
      this.batSoundPlayed = true;
      this.soundManager?.playOneShot(SOUND_KEYS.BAT_SWARM, 0.85);
    }

    for (const bat of this.bats) {
      if (isFlying) {
        bat.group.position.x += bat.vx * dt;
        bat.group.position.y += bat.vy * dt;
        bat.group.position.z += bat.vz * dt;
      }

      const flap = Math.sin(elapsed * 24 + bat.phase) * 0.85;
      bat.leftWing.rotation.y = flap;
      bat.rightWing.rotation.y = -flap;
    }

    if (this.batElapsed > 5.0) {
      for (const bat of this.bats) {
        bat.group.removeFromParent();
      }
      this.bats = [];
    }
  }

  updateMovement(dt) {
    if (this.isHiding) return;
    const direction = new THREE.Vector3();

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) direction.z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) direction.z += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) direction.x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) direction.x += 1;

    const touchMove = this.mobileControls?.getMoveInput() || { x: 0, y: 0 };
    direction.x += touchMove.x;
    direction.z += touchMove.y;
    const inputMag = Math.min(1, direction.length());

    const isMoving = inputMag > 0.05;
    let moved = false;

    if (isMoving) {
      direction.normalize();
      direction.applyQuaternion(this.camera.quaternion);
      direction.y = 0;
      direction.normalize();
      direction.multiplyScalar(MOVE_SPEED * inputMag * dt);

      const curX = this.camera.position.x;
      const curZ = this.camera.position.z;

      // Resolve X axis then Z axis for smooth wall sliding
      const tryX = curX + direction.x;
      const yAfterX = this.resolveValidGroundY(tryX, curZ, this.groundY);
      if (yAfterX !== null && !this.hitsCollider(tryX, curZ, yAfterX)) {
        this.camera.position.x = tryX;
        this.groundY = yAfterX;
        moved = true;
      }

      const tryZ = curZ + direction.z;
      const yAfterZ = this.resolveValidGroundY(this.camera.position.x, tryZ, this.groundY);
      if (yAfterZ !== null && !this.hitsCollider(this.camera.position.x, tryZ, yAfterZ)) {
        this.camera.position.z = tryZ;
        this.groundY = yAfterZ;
        moved = true;
      }
    }

    // Smooth Math.sin() walking bob + stride-synced procedural footsteps
    if (isMoving) {
      this.walkBobPhase += dt * 9.5;
      const stepCycle = Math.floor((this.walkBobPhase + Math.PI * 0.5) / Math.PI);
      if (moved && stepCycle !== this.lastStepCycle) {
        this.lastStepCycle = stepCycle;
        playFootstep(this.getCurrentSurface(), stepCycle);
      } else if (!moved) {
        this.lastStepCycle = stepCycle;
      }
    } else {
      this.walkBobPhase += dt * 1.5;
      this.lastStepCycle = Math.floor((this.walkBobPhase + Math.PI * 0.5) / Math.PI);
    }

    const bobAmp = isMoving ? 0.045 : 0.008;
    const camBob = Math.sin(this.walkBobPhase) * bobAmp;
    this.camera.position.y = this.groundY + EYE_HEIGHT + camBob;

    if (this.flashlightGroup) {
      const swayX = Math.cos(this.walkBobPhase * 0.5) * (isMoving ? 0.018 : 0.004);
      const swayY = Math.sin(this.walkBobPhase) * (isMoving ? 0.022 : 0.005);
      this.flashlightGroup.position.set(0.26 + swayX, -0.22 + swayY, -0.44);
    }
  }

  getCurrentSurface() {
    if (!this.isInside) return 'exterior';
    if (this.groundY < -2.0) return 'basement';
    if (this.groundY < 2.0) return 'ground';
    if (this.groundY < 6.0) return 'firstFloor';
    return 'secondFloor';
  }

  resolveValidGroundY(x, z, currentY) {
    let bestY = null;
    let bestDiff = Infinity;

    // Check sloped ramps first
    for (const r of this.ramps) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const t = THREE.MathUtils.clamp((z - r.startZ) / (r.endZ - r.startZ), 0, 1);
        const y = THREE.MathUtils.lerp(r.startY, r.endY, t);
        const diff = Math.abs(y - currentY);
        if (diff < 1.35 && diff < bestDiff) {
          bestDiff = diff;
          bestY = y;
        }
      }
    }

    // Check flat floor rooms/corridors
    for (const f of this.floorZones) {
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        const diff = Math.abs(f.y - currentY);
        if (diff < 1.25 && diff < bestDiff) {
          bestDiff = diff;
          bestY = f.y;
        }
      }
    }

    return bestY;
  }

  hitsCollider(x, z, groundY) {
    const playerBottom = groundY + 0.2;
    const playerTop = groundY + EYE_HEIGHT;

    for (const c of this.colliders) {
      if (c.maxY <= playerBottom || c.minY >= playerTop) continue;
      if (
        x + PLAYER_RADIUS > c.minX &&
        x - PLAYER_RADIUS < c.maxX &&
        z + PLAYER_RADIUS > c.minZ &&
        z - PLAYER_RADIUS < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  updateFlashlightBattery(dt) {
    if (this.useDeepa) {
      this.hud.setBattery(100, this.flashlightOn);
      return;
    }
    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - 0.45 * dt);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        this.flashlightSpot.intensity = 0;
        this.flashlightLensMat.color.setHex(0x222222);
      }
    } else if (this.battery < 100) {
      // Slow passive battery recharge while flashlight is OFF
      this.battery = Math.min(100, this.battery + 2.4 * dt);
    }
    this.hud.setBattery(this.battery, this.flashlightOn);
  }

  updateMidnightClock(dt) {
    if (!this.isInside || this.midnightReached) return;

    // 1 in-game minute every 3 real seconds (11:53 PM -> 12:00 AM)
    this.insideElapsed += dt;
    const step = Math.min(7, Math.floor(this.insideElapsed / 3));
    if (step !== this.clockMinuteStep) {
      this.clockMinuteStep = step;
      if (step < 7) {
        const minute = 53 + step;
        this.hud?.setClock(`11:${minute} PM`, false);
        if (minute === 55) {
          this.triggerPowerCut();
        }
      } else {
        this.midnightReached = true;
        this.hud?.setClock('12:00 AM', true);
        this.soundManager?.playOneShot(SOUND_KEYS.CLOCK_CHIME, 0.78, { repeat: 3, intervalSec: 2.35 });
        this.gejjeAudio?.start();
        this.updateObjectiveHud();
        this.hud?.setBanner('12:00 AM! Check the 2nd Floor Locked Door.');
      }
    }
  }

  updateContextPrompts() {
    const pos = this.camera.position;
    let prompt = '';
    let action = null;
    this.nearbyPickup = null;

    if (!this.isInside) {
      if (pos.distanceTo(this.frontDoorPos) < 3.4) {
        prompt = "Press [E] to unlock door with broker's key";
        action = 'unlockFrontDoor';
      }
    } else if (this.isHiding) {
      prompt = this.flashlightOn
        ? '[F] Extinguish Light • [E] Exit Hiding'
        : '[E] Exit Hiding';
      action = 'exitHide';
    } else {
      const distToLockedDoor = pos.distanceTo(this.lockedDoorPos);
      if (this.currentNight === 1 && this.midnightReached && !this.mohanTriggered && distToLockedDoor <= 3.0) {
        this.triggerMohanEvent();
      }

      if (this.currentNight === 2) {
        for (const relic of this.relicItems) {
          if (!relic.collected && relic.group.visible && pos.distanceTo(relic.pos) < 2.5) {
            this.nearbyRelic = relic;
            prompt = `[E] Collect ${relic.name}`;
            action = 'pickupRelic';
            break;
          }
        }
      }

      if (!action && this.currentNight === 3) {
        for (const lamp of this.sacredLamps) {
          if (!lamp.lit && lamp.group.visible && pos.distanceTo(lamp.pos) < 2.6) {
            this.nearbyLamp = lamp;
            prompt = `[E] Light ${lamp.label}`;
            action = 'lightLamp';
            break;
          }
        }
        if (
          !action &&
          this.night3DoorUnlocked &&
          !this.ritualCompleted &&
          this.ritualAltarPos &&
          pos.distanceTo(this.ritualAltarPos) < 2.8
        ) {
          prompt = '[E] Place 3 Relics & Light Sacred Camphor (Karpoora)';
          action = 'performRitual';
        }
      }

      if (!action) {
        for (const pickup of this.batteryPickups) {
          if (!pickup.collected && pos.distanceTo(pickup.pos) < 2.4) {
            this.nearbyPickup = pickup;
            prompt = '[E] Pick up Battery (+45%)';
            action = 'pickupBattery';
            break;
          }
        }
      }

      if (!action && this.currentNight >= 2) {
        for (const spot of this.hideSpots) {
          if (pos.distanceTo(spot.triggerPos) < 2.2) {
            this.nearbyHideSpot = spot;
            prompt = `[E] ${spot.label}`;
            action = 'hideSpot';
            break;
          }
        }
      }

      if (!action) {
        if (
          this.currentNight === 1 &&
          this.night1Stage === 'escapeToBedroom' &&
          this.groundY > 2.5 &&
          this.groundY < 5.5 &&
          pos.distanceTo(this.bedroomPhonePos) < 3.0
        ) {
          prompt = '[E] Lock Bedroom & Call Sachin';
          action = 'callSachin';
        } else if (
          ((this.currentNight === 1 && !this.mohanTriggered) || (this.currentNight === 3 && !this.night3DoorUnlocked)) &&
          this.groundY > 6.5 &&
          distToLockedDoor < 6.8
        ) {
          prompt = '[E] Investigate Locked Door';
          action = 'investigateLockedDoor';
        } else if (this.groundY < -2.5 && pos.distanceTo(this.breakerPos) < 2.8) {
          prompt = this.breakerFlipped ? '[E] Main Breaker (Dead)' : '[E] Flip Main Breaker';
          action = 'inspectBreaker';
        }
      }
    }

    if (action !== this.activePromptAction || prompt !== this.activePromptText) {
      this.activePromptAction = action;
      this.activePromptText = prompt;
      this.hud?.setPrompt(prompt);
      this.mobileControls?.setActionLabel(prompt);
    }
  }

  onResize(width, height) {
    if (!this.camera) return;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = computeResponsiveFov(75, aspect);
    this.camera.updateProjectionMatrix();
  }

  exit() {
    clearTimeout(this.statusMessageTimer);
    clearTimeout(this.whisperTimer);
    clearTimeout(this.jumpscareTimer);
    this.jumpscareFlashEl?.remove();
    this.jumpscareFlashEl = null;
    this.ghost = null;
    this.activeCutscene?.cleanup();
    this.activeCutscene = null;

    if (document.pointerLockElement === this.canvas) {
      document.exitPointerLock();
    }

    this.canvas?.removeEventListener('click', this.onCanvasClick);
    this.canvas?.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);

    this.lightning?.dispose();
    this.lightning = null;

    this.pauseMenu?.destroy();
    this.pauseMenu = null;

    this.mobileControls?.destroy();
    this.mobileControls = null;

    this.gejjeAudio?.dispose();
    this.gejjeAudio = null;

    this.soundManager?.dispose();
    this.soundManager = null;

    this.hud?.destroy();
    this.hud = null;

    this.threeScene?.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          m.map?.dispose();
          m.bumpMap?.dispose();
          m.roughnessMap?.dispose();
          m.dispose();
        });
      }
    });

    this.threeScene = null;
    this.camera = null;
    this.bats = [];
    this.candles = [];
    this.batteryPickups = [];
    this.rain = null;
    this.moon = null;
    this.manager = null;
  }
}
