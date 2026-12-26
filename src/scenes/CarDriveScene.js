import * as THREE from 'three';
import { GameHud } from '../components/GameHud.js';
import { PauseMenu } from '../components/PauseMenu.js';
import { MobileControls, isMobileTouchDevice } from '../components/MobileControls.js';
import { SOUND_KEYS, SoundManager, THUNDER_KEYS } from '../audio/SoundManager.js';
import {
  CarEngineAudio,
  playFootstep,
  playGpsChime,
  playRadioStaticCutoff,
} from '../audio/ProceduralAudio.js';
import { computeResponsiveFov, gameSettings, getQualityProfile } from '../utils/gameSettings.js';
import {
  configureSoftShadow,
  createConcreteTexture,
  createCountryRoadTextures,
  createLightningSystem,
  createMoonSystem,
  createProceduralGrassField,
  createProceduralTrees,
  createRainSystem,
  createRustTexture,
  createWoodTexture,
} from '../utils/proceduralTextures.js';
import { createDetailedCar } from '../utils/createCarModel.js';
import { createAncestralMansion } from '../utils/createAncestralMansion.js';

const ROAD_LENGTH = 200;
const GATE_Z = -194;
const AUTO_SLOW_Z = -160;
const STOP_Z = -186.5;
const PROMPT_Z = -177;
const ROAD_HALF_BOUND = 2.6;
const EYE_HEIGHT = 1.7;
const MAX_FORWARD = 17.5;
const MAX_REVERSE = -4.5;
const WALK_SPEED = 6.0;

const GEAR_BANDS = [
  { gear: 1, minV: 0, downshiftAt: -1, upshiftAt: 3.5, maxV: 3.8, accel: 2.9 },
  { gear: 2, minV: 2.4, downshiftAt: 2.5, upshiftAt: 7.1, maxV: 7.4, accel: 2.4 },
  { gear: 3, minV: 5.8, downshiftAt: 5.9, upshiftAt: 10.8, maxV: 11.1, accel: 1.95 },
  { gear: 4, minV: 9.2, downshiftAt: 9.3, upshiftAt: 14.3, maxV: 14.6, accel: 1.55 },
  { gear: 5, minV: 12.6, downshiftAt: 12.7, upshiftAt: 99, maxV: MAX_FORWARD, accel: 1.25 },
];

/**
 * Act 1: Playable farmland night drive from first-person driver seat.
 */
export class CarDriveScene {
  constructor() {
    this.threeScene = null;
    this.camera = null;
    this.hud = null;
    this.manager = null;

    this.carGroup = null;
    this.carModel = null;
    this.leftGatePivot = null;
    this.rightGatePivot = null;
    this.flashlightGroup = null;
    this.flashlightSpot = null;
    this.rain = null;
    this.lightning = null;
    this.moon = null;
    this.grassField = null;
    this.pauseMenu = null;
    this.mobileControls = null;
    this.soundManager = null;
    this.engineAudio = null;

    this.keys = new Set();
    this.mode = 'driving';
    this.velocity = 0;
    this.currentGear = 0;
    this.shiftTimer = 0;
    this.rpmRatio = 0.14;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.atGate = false;
    this.canOpenGate = false;
    this.gateOpened = false;
    this.gateAngle = 0;
    this.dogBarked = false;
    this.radioStaticDone = false;
    this.shadowCrossStarted = false;
    this.shadowCrossDone = false;
    this.shadowFigure = null;
    this.gpsArrivedDone = false;
    this.scareBannerTimer = null;
    this.isExiting = false;
    this.isPaused = false;

    this.yaw = 0;
    this.pitch = -0.04;
    this.isDraggingLook = false;
    this.hasLockedOnce = false;
    this.flashlightOn = true;
    this.walkBobPhase = 0;
    this.footstepTimer = 0;
    this.footstepIndex = 0;

    this.canvas = null;
    this.onCanvasClick = null;
    this.onMouseDown = null;
    this.onMouseUp = null;
    this.onPointerLockChange = null;
    this.onMouseMove = null;
    this.onWindowBlur = null;
    this.onKeyDown = null;
    this.onKeyUp = null;
  }

  enter({ manager, canvas, uiRoot }, payload = {}) {
    this.manager = manager;
    this.canvas = canvas;
    this.keys.clear();
    this.mode = 'driving';
    this.sandboxInspect = false;
    this.inspectAngle = 0.55;
    this.inspectLight = null;
    this.velocity = 0;
    this.currentGear = 0;
    this.shiftTimer = 0;
    this.rpmRatio = 0.14;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.atGate = false;
    this.canOpenGate = false;
    this.gateOpened = false;
    this.gateAngle = 0;
    this.dogBarked = false;
    this.radioStaticDone = false;
    this.shadowCrossStarted = false;
    this.shadowCrossDone = false;
    this.shadowFigure = null;
    this.gpsArrivedDone = false;
    this.scareBannerTimer = null;
    this.isExiting = false;
    this.isPaused = false;
    this.yaw = 0;
    this.pitch = -0.04;
    this.isDraggingLook = false;
    this.hasLockedOnce = false;
    this.flashlightOn = true;
    this.walkBobPhase = 0;
    this.footstepTimer = 0;
    this.footstepIndex = 0;

    canvas.style.visibility = 'visible';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070a);
    scene.fog = new THREE.FogExp2(0x05070a, 0.045);

    const aspect = window.innerWidth / window.innerHeight;
    const camera = new THREE.PerspectiveCamera(
      computeResponsiveFov(72, aspect),
      aspect,
      0.1,
      240
    );

    // Subtle moonlight so silhouettes register beyond headlight reach
    const ambient = new THREE.HemisphereLight(0x182235, 0x050608, 0.16);
    scene.add(ambient);

    this.buildFarmlandRoad(scene);
    this.buildGateAndMansionSilhouette(scene);

    this.carModel = createDetailedCar(camera);
    this.carGroup = this.carModel.group;
    if (payload?.nearGate) {
      this.carGroup.position.z = -177.5;
      this.dogBarked = true;
      this.radioStaticDone = true;
      this.shadowCrossStarted = true;
      this.shadowCrossDone = true;
      this.gpsArrivedDone = true;
    } else {
      // Dark human/dancer shadow silhouette for mid-drive headlight edge micro-scare
      const shadowGrp = new THREE.Group();
      const sMat = new THREE.MeshBasicMaterial({ color: 0x030305, side: THREE.DoubleSide });
      const robe = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 7), sMat);
      robe.position.y = 0.72;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), sMat);
      head.position.y = 1.54;
      shadowGrp.add(robe, head);
      shadowGrp.position.set(-4.6, 0, -142);
      shadowGrp.visible = false;
      scene.add(shadowGrp);
      this.shadowFigure = shadowGrp;
    }
    scene.add(this.carGroup);

    const profile = getQualityProfile();
    this.rain = createRainSystem({
      count: Math.round(220 * profile.rainScale),
      area: { x: 24, y: 14, z: 34 },
      speed: 10.5,
      slantX: -0.1,
      streakLength: 0.25,
      opacity: 0.17,
    });
    scene.add(this.rain.mesh);

    this.lightning = createLightningSystem(scene, {
      initialDelay: 2.2,
      minInterval: 6.5,
      maxInterval: 12.5,
      onThunder: (vol) => this.soundManager?.playRandomThunder(vol),
    });

    this.moon = createMoonSystem(scene, {
      offset: { x: -18, y: 17, z: -72 },
      radius: 2.8,
      intensity: 1.15,
    });
    this.moon.update(this.carGroup.position, true);

    this.hud = new GameHud(uiRoot);
    this.hud.setClock('07:45 PM');
    this.hud.setObjective('Drive down the farmland road to the estate gate (W/S)');
    this.hud.setControlsHint(
      isMobileTouchDevice()
        ? 'Steer: ◀ ▶ • Drive: GAS / BRAKE'
        : 'W/S: Drive & Brake • A/D: Steer • P/ESC: Pause'
    );
    this.hud.setBattery(100, false);

    this.pauseMenu = new PauseMenu(uiRoot, {
      onResume: () => this.togglePause(),
      onRestart: () => manager.transitionTo('carDrive'),
      onMainMenu: () => manager.transitionTo('menu'),
    });

    this.mobileControls = new MobileControls(uiRoot, {
      mode: 'driving',
      onLook: (dx, dy) => {
        if (this.mode !== 'onFoot' || this.isPaused || this.isExiting) return;
        const sens = (gameSettings.mouseSensitivity ?? 0.0022) * 1.45;
        this.yaw -= dx * sens;
        this.pitch = THREE.MathUtils.clamp(
          this.pitch - dy * sens,
          -Math.PI / 2 + 0.02,
          Math.PI / 2 - 0.02
        );
        camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      },
      onFlashlight: () => {
        if (this.mode !== 'onFoot' || this.isPaused || this.isExiting) return;
        this.flashlightOn = !this.flashlightOn;
        if (this.flashlightSpot) this.flashlightSpot.visible = this.flashlightOn;
        this.hud?.setBattery(100, this.flashlightOn);
        this.soundManager?.playOneShot(SOUND_KEYS.FLASHLIGHT_TAP, 0.4);
      },
      onInteract: () => {
        if (this.isPaused || this.isExiting) return;
        this.soundManager?.ensureContext();
        if (this.mode === 'driving' && this.atGate) {
          this.exitCarToRoad();
        } else if (this.mode === 'onFoot' && this.canOpenGate && !this.gateOpened) {
          this.openRustedGate();
        }
      },
      onPause: () => this.togglePause(),
      onGesture: () => this.soundManager?.ensureContext(),
    });

    this.soundManager = new SoundManager();
    this.soundManager.preload([
      SOUND_KEYS.EXTERIOR_AMBIENCE,
      SOUND_KEYS.DOG_BARK,
      SOUND_KEYS.FLASHLIGHT_TAP,
      SOUND_KEYS.GATE_OPEN,
      ...THUNDER_KEYS,
    ]);
    this.soundManager.startLoop('ambience', SOUND_KEYS.EXTERIOR_AMBIENCE, 0.35);

    this.engineAudio = new CarEngineAudio();
    this.engineAudio.start();

    this.onCanvasClick = () => {
      this.soundManager?.ensureContext();
      if (
        !isMobileTouchDevice() &&
        this.mode === 'onFoot' &&
        !this.isPaused &&
        !this.isExiting &&
        document.pointerLockElement !== canvas
      ) {
        try {
          const res = canvas.requestPointerLock();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // Click-and-drag & smooth unlocked look remain active
        }
      }
    };

    this.onMouseDown = (event) => {
      if (isMobileTouchDevice()) return;
      if (event.button === 0 && this.mode === 'onFoot' && !this.isPaused && !this.isExiting) {
        this.isDraggingLook = true;
      }
    };

    this.onMouseUp = () => {
      if (isMobileTouchDevice()) return;
      this.isDraggingLook = false;
    };

    this.onPointerLockChange = () => {
      if (this.mode !== 'onFoot') return;
      const locked = document.pointerLockElement === canvas;
      if (locked) {
        this.hasLockedOnce = true;
        this.isDraggingLook = false;
        this.hud?.setBanner('');
      } else {
        this.keys.clear();
        if (!this.isPaused && !this.isExiting) {
          if (this.hasLockedOnce) {
            this.togglePause();
          } else {
            this.hud?.setBanner('Click canvas to lock mouse • Walk up to the rusted gate');
          }
        }
      }
    };

    this.onMouseMove = (event) => {
      if (isMobileTouchDevice() || this.mode !== 'onFoot' || this.isPaused || this.isExiting) return;
      const locked = document.pointerLockElement === canvas;
      // Support immediate mouse look after exiting car, drag look, and full 360° pointer lock
      let dx = event.movementX || 0;
      let dy = event.movementY || 0;
      if (!locked && !this.isDraggingLook) {
        if (Math.abs(dx) > 65 || Math.abs(dy) > 65) return;
      }

      const sens = gameSettings.mouseSensitivity ?? 0.0022;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * sens,
        -Math.PI / 2 + 0.02,
        Math.PI / 2 - 0.02
      );
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    };

    this.onWindowBlur = () => {
      this.keys.clear();
      this.isDraggingLook = false;
    };

    this.onKeyDown = (event) => {
      this.soundManager?.ensureContext();

      if (event.code === 'KeyP' || event.code === 'Escape') {
        event.preventDefault();
        this.togglePause();
        return;
      }

      if (this.isPaused || this.isExiting) return;
      this.keys.add(event.code);

      if (event.code === 'KeyF' && this.mode === 'onFoot') {
        this.flashlightOn = !this.flashlightOn;
        if (this.flashlightSpot) this.flashlightSpot.visible = this.flashlightOn;
        this.hud?.setBattery(100, this.flashlightOn);
        this.soundManager?.playOneShot(SOUND_KEYS.FLASHLIGHT_TAP, 0.4);
      } else if (event.code === 'KeyE') {
        if (this.mode === 'driving' && this.atGate) {
          this.exitCarToRoad();
        } else if (this.mode === 'onFoot' && this.canOpenGate && !this.gateOpened) {
          this.openRustedGate();
        }
      }
    };

    this.onKeyUp = (event) => {
      this.keys.delete(event.code);
    };

    canvas.addEventListener('click', this.onCanvasClick);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.threeScene = scene;
    this.camera = camera;
  }

  buildFarmlandRoad(scene) {
    // Surrounding dark soil / field plane
    const fieldMat = new THREE.MeshStandardMaterial({
      color: 0x0c100a,
      roughness: 0.98,
    });
    const field = new THREE.Mesh(new THREE.PlaneGeometry(140, ROAD_LENGTH + 80), fieldMat);
    field.rotation.x = -Math.PI / 2;
    field.position.set(0, 0, -ROAD_LENGTH / 2 - 10);
    field.receiveShadow = true;
    scene.add(field);

    // 200-unit crowned country road with PBR asphalt, muddy shoulders, cracks & rain puddles
    const roadWidth = 8.8;
    const roadLength = ROAD_LENGTH + 16;
    const roadTextures = createCountryRoadTextures({ repeatY: 26 });
    const roadGeo = new THREE.PlaneGeometry(roadWidth, roadLength, 16, 1);
    const pos = roadGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const uNorm = Math.min(1, Math.abs(vx) / (roadWidth * 0.5));
      const crown = (1 - uNorm * uNorm) * 0.042;
      pos.setZ(i, crown);
    }
    roadGeo.computeVertexNormals();

    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roadTextures.map,
      bumpMap: roadTextures.bumpMap,
      bumpScale: 0.042,
      roughnessMap: roadTextures.roughnessMap,
      roughness: 0.92,
      metalness: 0.08,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.015, -ROAD_LENGTH / 2);
    road.receiveShadow = true;
    scene.add(road);

    // Scattered gravel stones along muddy road verges
    const pebbleGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const pebbleMat = new THREE.MeshStandardMaterial({
      color: 0x3a342d,
      roughness: 0.92,
      flatShading: true,
    });
    const profile = getQualityProfile();
    const pebbleCount = 220;
    const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
    pebbles.castShadow = false;
    pebbles.receiveShadow = profile.shadowsEnabled;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < pebbleCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const px = side * (3.25 + ((i * 29) % 100) * 0.011);
      const pz = -2 - ((i * 79) % 192);
      const sx = 0.55 + ((i * 13) % 9) * 0.14;
      const sy = 0.3 + ((i * 7) % 5) * 0.08;
      dummy.position.set(px, 0.025, pz);
      dummy.rotation.set(i * 0.5, i * 1.1, i * 0.3);
      dummy.scale.set(sx, sy, sx * 1.15);
      dummy.updateMatrix();
      pebbles.setMatrixAt(i, dummy.matrix);
    }
    pebbles.instanceMatrix.needsUpdate = true;
    scene.add(pebbles);

    // Weathered rural concrete milestone / edge posts every ~22m
    const markerGeo = new THREE.BoxGeometry(0.16, 0.62, 0.16);
    const markerMat = new THREE.MeshStandardMaterial({
      color: 0xa49e92,
      map: createConcreteTexture(1, 1),
      roughness: 0.9,
    });
    const markerReflGeo = new THREE.BoxGeometry(0.08, 0.12, 0.175);
    const markerReflMat = new THREE.MeshStandardMaterial({
      color: 0xb8291e,
      roughness: 0.4,
      metalness: 0.25,
    });
    const markerCount = 16;
    const markers = new THREE.InstancedMesh(markerGeo, markerMat, markerCount);
    const reflectors = new THREE.InstancedMesh(markerReflGeo, markerReflMat, markerCount);
    markers.castShadow = profile.treeBranchShadows;
    markers.receiveShadow = profile.shadowsEnabled;
    let mIdx = 0;
    for (let i = 0; i < 8; i++) {
      const z = -18 - i * 22;
      for (const side of [-4.05, 4.05]) {
        dummy.position.set(side, 0.31, z);
        dummy.rotation.set(0, 0, side * 0.012);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        markers.setMatrixAt(mIdx, dummy.matrix);

        dummy.position.set(side, 0.48, z);
        dummy.updateMatrix();
        reflectors.setMatrixAt(mIdx, dummy.matrix);
        mIdx++;
      }
    }
    markers.instanceMatrix.needsUpdate = true;
    reflectors.instanceMatrix.needsUpdate = true;
    scene.add(markers, reflectors);

    // Farmland crop rows (tall dark cylinders + boxes via InstancedMesh)
    const stalkGeo = new THREE.CylinderGeometry(0.08, 0.14, 2.35, 6);
    const stalkMat = new THREE.MeshStandardMaterial({
      color: 0x131910,
      roughness: 0.94,
    });
    const rowOffsets = [-5.2, -7.4, -9.6, 5.2, 7.4, 9.6];
    const zSteps = Math.floor((ROAD_LENGTH - 12) / 2.2);
    const totalStalks = rowOffsets.length * zSteps;
    const crops = new THREE.InstancedMesh(stalkGeo, stalkMat, totalStalks);
    crops.castShadow = profile.treeBranchShadows;
    crops.receiveShadow = profile.shadowsEnabled;

    let idx = 0;
    for (const rx of rowOffsets) {
      for (let i = 0; i < zSteps; i++) {
        const z = -4 - i * 2.2 + ((i * 37) % 5) * 0.12;
        const xJitter = (((idx * 17) % 7) - 3) * 0.08;
        const heightScale = 0.8 + ((idx * 13) % 5) * 0.12;
        dummy.position.set(rx + xJitter, (2.35 * heightScale) / 2, z);
        dummy.scale.set(1, heightScale, 1);
        dummy.rotation.z = (((idx * 11) % 5) - 2) * 0.03;
        dummy.updateMatrix();
        crops.setMatrixAt(idx++, dummy.matrix);
      }
    }
    crops.instanceMatrix.needsUpdate = true;
    scene.add(crops);

    // Occasional dark wooden fence / crop posts bordering the road
    const postGeo = new THREE.BoxGeometry(0.22, 1.35, 0.22);
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xd8c8b6,
      map: createWoodTexture(1, 2, '#35251a'),
      roughness: 0.92,
    });
    const postCount = 24;
    const posts = new THREE.InstancedMesh(postGeo, postMat, postCount);
    posts.castShadow = profile.treeBranchShadows;
    posts.receiveShadow = profile.shadowsEnabled;
    let pIdx = 0;
    for (let i = 0; i < 12; i++) {
      const z = -10 - i * 16;
      for (const side of [-4.2, 4.2]) {
        dummy.position.set(side, 0.675, z);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        posts.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
    posts.instanceMatrix.needsUpdate = true;
    scene.add(posts);

    // Procedural wind-swaying grass scaled automatically by quality tier
    this.grassField = createProceduralGrassField({
      grassWidth: 0.09,
      grassHeight: 1.45,
      roadHalfWidth: 4.15,
      fieldHalfWidth: 17.5,
      zStart: 4,
      zEnd: -192,
      windStrength: 2.2,
      windSpeed: 1.35,
      swayAmount: 0.85,
    });
    scene.add(this.grassField.mesh);

    // Multi-style procedural trees (pine, gnarled broadleaf, dead skeletal, cypress)
    const styles = ['pine', 'gnarled', 'dead', 'cypress'];
    const treePlacements = [];
    for (let i = 0; i < 46; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -6 - i * 4.05 + ((i * 19) % 5 - 2) * 0.65;
      const x = side * (7.2 + ((i * 29) % 11) * 1.15);
      treePlacements.push({
        x,
        z,
        style: styles[(i + ((i * 3) % 4)) % styles.length],
        heightScale: 0.62 + ((i * 17) % 11) * 0.086,
        widthScale: 0.82 + ((i * 13) % 7) * 0.075,
      });
    }
    createProceduralTrees(scene, treePlacements);
  }

  buildGateAndMansionSilhouette(scene) {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xd0d4de,
      map: createConcreteTexture(1, 2),
      roughness: 0.92,
    });
    const rustMat = new THREE.MeshStandardMaterial({
      color: 0xe0bfb2,
      map: createRustTexture(2, 1),
      roughness: 0.8,
      metalness: 0.45,
    });

    // Gate pillars
    for (const px of [-4.2, 4.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 1.1), stoneMat);
      pillar.position.set(px, 1.9, GATE_Z);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      scene.add(pillar);
    }

    // Rusted iron double gate panels hinged at each stone pillar
    const leafWidth = 3.65;
    this.leftGatePivot = new THREE.Group();
    this.leftGatePivot.position.set(-3.65, 0, GATE_Z);
    this.rightGatePivot = new THREE.Group();
    this.rightGatePivot.position.set(3.65, 0, GATE_Z);
    scene.add(this.leftGatePivot, this.rightGatePivot);

    const buildGateLeaf = (pivot, dirSign) => {
      const railGeo = new THREE.BoxGeometry(leafWidth, 0.12, 0.12);
      for (const ry of [0.6, 2.3]) {
        const rail = new THREE.Mesh(railGeo, rustMat);
        rail.position.set(dirSign * (leafWidth / 2), ry, 0);
        rail.castShadow = true;
        rail.receiveShadow = true;
        pivot.add(rail);
      }
      const barGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.7, 6);
      for (let bx = 0.25; bx <= leafWidth - 0.15; bx += 0.52) {
        const bar = new THREE.Mesh(barGeo, rustMat);
        bar.position.set(dirSign * bx, 1.45, 0);
        bar.castShadow = true;
        bar.receiveShadow = true;
        pivot.add(bar);
      }
    };
    buildGateLeaf(this.leftGatePivot, 1);
    buildGateLeaf(this.rightGatePivot, -1);

    // Detailed 3-tier ancestral mansion looming behind the rusted iron gate
    const vistaMansion = createAncestralMansion({ includeInteriorShell: false });
    vistaMansion.group.position.set(0, 0, -216);
    scene.add(vistaMansion.group);

    // Subtle upper-floor crimson window glint + warm porch lantern on the distant mansion
    const windowMat = new THREE.MeshBasicMaterial({ color: 0x5c1118 });
    const upperWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.15), windowMat);
    upperWindow.position.set(0, 10.1, -206.9);
    scene.add(upperWindow);

    const porchGlow = new THREE.PointLight(0xff9c44, 2.2, 12, 1.8);
    porchGlow.position.set(0, 3.1, -205.2);
    scene.add(porchGlow);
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

    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.038, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0c2 })
    );
    lens.position.z = -0.162;
    lens.rotation.y = Math.PI;

    const spot = new THREE.SpotLight(0xfff1cf, 58, 36, Math.PI / 5.6, 0.58, 1.4);
    spot.position.set(0, 0, -0.16);
    configureSoftShadow(spot, {
      mapSize: 1024,
      radius: 2.5,
      bias: -0.0005,
      normalBias: 0.02,
      near: 0.25,
      far: 36,
    });

    const target = new THREE.Object3D();
    target.position.set(-0.18, 0.14, -14);
    group.add(target);
    spot.target = target;

    group.add(barrel, head, lens, spot);
    camera.add(group);
    this.flashlightGroup = group;
    this.flashlightSpot = spot;
  }

  exitCarToRoad() {
    if (this.mode !== 'driving' || this.isExiting) return;
    this.mode = 'onFoot';
    this.keys.delete('KeyE');
    this.velocity = 0;
    this.currentGear = 0;
    this.atGate = false;
    this.hasLockedOnce = false;

    this.engineAudio?.playExitCar();
    this.engineAudio?.update(0, MAX_FORWARD, false, false, 0.016, 0.12);

    // Spawn cleanly clear of whichever side of the RHD car has road space (+X is driver side)
    const carPos = this.carGroup.position;
    const exitSide = carPos.x < 1.3 ? 1 : -1;
    const spawnX = THREE.MathUtils.clamp(carPos.x + exitSide * 1.75, -3.7, 3.7);
    const spawnZ = THREE.MathUtils.clamp(carPos.z - 0.25, GATE_Z + 1.2, -166);

    this.threeScene.attach(this.camera);
    this.camera.position.set(spawnX, EYE_HEIGHT, spawnZ);
    this.yaw = 0;
    this.pitch = -0.02;
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.updateMatrixWorld(true);

    this.buildFlashlightHand(this.camera);
    this.flashlightOn = true;
    this.hud?.setBattery(100, true);
    this.hud?.setCrosshairVisible(true);
    this.hud?.setPrompt('');
    this.hud?.setObjective('Walk to the rusted iron gate and press [E] to open it');
    this.hud?.setControlsHint(
      isMobileTouchDevice()
        ? 'Left Stick: Walk • Drag Right: Look • LIGHT / USE'
        : 'Click to lock mouse • WASD: Walk • F: Light • E: Open Gate • P/ESC: Pause'
    );
    this.hud?.setBanner(
      isMobileTouchDevice()
        ? 'Walk up to the rusted gate and tap USE'
        : 'Move mouse or click canvas to look • Walk up to the rusted gate'
    );
    this.mobileControls?.setMode('onFoot');
    this.mobileControls?.setActionLabel('');
  }

  setSandboxInspect(enabled) {
    if (!this.camera || !this.carGroup || !this.threeScene) return;
    if (this.mode !== 'driving') return;
    this.sandboxInspect = Boolean(enabled);
    if (this.sandboxInspect) {
      this.threeScene.attach(this.camera);
      if (!this.inspectLight) {
        this.inspectLight = new THREE.PointLight(0xdce6f5, 3.6, 14, 1.4);
        this.threeScene.add(this.inspectLight);
      }
      this.inspectLight.visible = true;
      this.hud?.setBanner('Sandbox Exterior Showcase Orbit • Toggle back to RHD Cockpit anytime');
    } else {
      if (this.inspectLight) this.inspectLight.visible = false;
      this.carGroup.add(this.camera);
      this.camera.rotation.order = 'XYZ';
      this.camera.position.set(0.34, 1.29, 0.3);
      this.camera.lookAt(0.34, 0.97, -14);
      this.hud?.setBanner('');
    }
  }

  openRustedGate() {
    if (this.gateOpened || this.isExiting) return;
    this.gateOpened = true;
    this.canOpenGate = false;
    this.soundManager?.playOneShot(SOUND_KEYS.GATE_OPEN, 0.88);
    this.hud?.setPrompt('');
    this.hud?.setObjective('Walk through the open gate toward Nagavalli Manor');
    this.hud?.setBanner('Walk through the open gate');
  }

  togglePause() {
    if (this.isExiting) return;
    if (this.isPaused) {
      this.isPaused = false;
      this.pauseMenu?.close();
      this.mobileControls?.setVisible(true);
      this.soundManager?.startLoop('ambience', SOUND_KEYS.EXTERIOR_AMBIENCE, 0.35);
      if (
        !isMobileTouchDevice() &&
        this.mode === 'onFoot' &&
        this.canvas &&
        document.pointerLockElement !== this.canvas
      ) {
        try {
          const res = this.canvas.requestPointerLock();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // Fallback mouse look remains active
        }
      }
    } else {
      this.isPaused = true;
      this.keys.clear();
      this.isDraggingLook = false;
      this.mobileControls?.setVisible(false);
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
      this.soundManager?.stopLoop('ambience');
      this.engineAudio?.update(0, MAX_FORWARD, false, false, 0.016, 0.12);
      this.pauseMenu?.open();
    }
  }

  update(dt, elapsed) {
    if (!this.carGroup || !this.carModel || this.isPaused) return;

    if (this.mode === 'driving') {
      this.updateDriving(dt, elapsed);
      if (this.sandboxInspect) {
        this.inspectAngle += dt * 0.48;
        const cx = this.carGroup.position.x;
        const cz = this.carGroup.position.z - 0.25;
        const dist = 4.35;
        const camX = cx + Math.sin(this.inspectAngle) * dist;
        const camZ = cz + Math.cos(this.inspectAngle) * dist;
        this.camera.position.set(camX, 1.42, camZ);
        this.camera.lookAt(cx, 0.8, cz);
        if (this.inspectLight) {
          this.inspectLight.position.set(camX * 0.6 + cx * 0.4, 2.5, camZ - 0.4);
        }
      }
    } else {
      this.updateOnFoot(dt, elapsed);
    }

    // Animate rusted double gates swinging inward once unlocked/pushed open
    if (this.gateOpened && this.leftGatePivot && this.rightGatePivot) {
      const targetAngle = Math.PI * 0.42;
      this.gateAngle = THREE.MathUtils.lerp(
        this.gateAngle,
        targetAngle,
        1 - Math.exp(-3.2 * dt)
      );
      this.leftGatePivot.rotation.y = this.gateAngle;
      this.rightGatePivot.rotation.y = -this.gateAngle;
    }

    const focusPos = this.mode === 'driving' ? this.carGroup.position : this.camera.position;
    this.rain?.update(dt, focusPos);
    this.grassField?.update(elapsed);
    this.moon?.update(focusPos, true);
    this.lightning?.update(dt, {
      anchorPos: focusPos,
      outdoor: true,
      muted: this.isExiting,
    });
  }

  updateDriving(dt, elapsed) {
    const touchDrive = this.mobileControls?.getDriveInput() || { accel: 0, steer: 0 };
    const keyAccel =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const keySteer =
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const accelInput = THREE.MathUtils.clamp(keyAccel + touchDrive.accel, -1, 1);
    const steerInput = THREE.MathUtils.clamp(keySteer + touchDrive.steer, -1, 1);

    if (this.shiftTimer > 0) {
      this.shiftTimer = Math.max(0, this.shiftTimer - dt);
    }

    // Automatic 4-speed gearbox with hysteresis so gears shift cleanly G1 -> G2 -> G3 -> G4
    if (this.velocity < -0.05) {
      this.currentGear = -1;
    } else if (this.velocity <= 0.05 && accelInput <= 0) {
      this.currentGear = 0;
    } else if (this.shiftTimer <= 0) {
      if (this.currentGear < 1) {
        this.currentGear = 1;
      } else {
        const curBand = GEAR_BANDS[this.currentGear - 1];
        if (this.velocity >= curBand.upshiftAt && this.currentGear < 5 && accelInput > 0) {
          this.currentGear += 1;
          this.shiftTimer = 0.22;
        } else if (this.velocity < curBand.downshiftAt && this.currentGear > 1) {
          this.currentGear -= 1;
        }
      }
    }

    const band = GEAR_BANDS[Math.max(0, this.currentGear - 1)] || GEAR_BANDS[0];

    if (accelInput > 0) {
      if (this.velocity < 0) {
        // Braking cleanly out of reverse before pulling forward
        this.velocity = Math.min(0, this.velocity + 9.0 * dt);
      } else if (this.shiftTimer <= 0) {
        this.velocity = Math.min(MAX_FORWARD, this.velocity + band.accel * dt);
      } else {
        // Carry smooth momentum across the brief clutch shift
        this.velocity *= Math.exp(-0.12 * dt);
      }
    } else if (accelInput < 0) {
      if (this.velocity > 0.15) {
        // Progressive service brake instead of instant stop
        this.velocity = Math.max(0, this.velocity - 7.2 * dt);
      } else {
        // Gentle reverse once stopped
        this.velocity = Math.max(MAX_REVERSE, this.velocity - 2.6 * dt);
      }
    } else {
      // Natural rolling resistance / gentle coasting
      this.velocity *= Math.exp(-0.95 * dt);
      if (Math.abs(this.velocity) < 0.08) this.velocity = 0;
    }

    // Automatic gradual deceleration as the car approaches the closed mansion gate
    const curZ = this.carGroup.position.z;
    if (curZ <= AUTO_SLOW_Z && this.velocity > 0) {
      const distFrac = THREE.MathUtils.clamp(
        (curZ - STOP_Z) / (AUTO_SLOW_Z - STOP_Z),
        0,
        1
      );
      const gateSpeedCap = 0.35 + Math.pow(distFrac, 0.72) * (MAX_FORWARD - 0.35);
      if (this.velocity > gateSpeedCap) {
        const bleedRate = Math.max(4.4, (this.velocity - gateSpeedCap) * 3.6);
        this.velocity = Math.max(gateSpeedCap, this.velocity - bleedRate * dt);
      }
      if (curZ <= STOP_Z + 0.35) {
        this.velocity *= Math.exp(-6.5 * dt);
        if (this.velocity < 0.08) this.velocity = 0;
      }
    }

    let nextZ = curZ - this.velocity * dt;
    if (nextZ < STOP_Z) {
      nextZ = STOP_Z;
      this.velocity = Math.min(0, this.velocity);
    } else if (nextZ > 0) {
      nextZ = 0;
      this.velocity = Math.max(0, this.velocity);
    }
    this.carGroup.position.z = nextZ;

    // Steer laterally within road bounds
    const speedFactor = THREE.MathUtils.clamp(Math.abs(this.velocity) / 7.5, 0.25, 1);
    if (Math.abs(this.velocity) > 0.15 && steerInput !== 0) {
      this.carGroup.position.x = THREE.MathUtils.clamp(
        this.carGroup.position.x - steerInput * 3.1 * speedFactor * dt,
        -ROAD_HALF_BOUND,
        ROAD_HALF_BOUND
      );
    }

    // Per-gear RPM calculation (drops noticeably during upshifts)
    let targetRpm = 0.14;
    if (this.currentGear > 0) {
      const span = Math.max(0.5, band.maxV - band.minV);
      const inGear = THREE.MathUtils.clamp((this.velocity - band.minV) / span, 0, 1);
      targetRpm = this.shiftTimer > 0
        ? 0.36
        : 0.28 + inGear * 0.62 + (accelInput > 0 ? 0.09 : -0.05);
    } else if (this.currentGear === -1) {
      targetRpm = 0.24 + (Math.abs(this.velocity) / Math.abs(MAX_REVERSE)) * 0.45;
    }
    this.rpmRatio = THREE.MathUtils.lerp(
      this.rpmRatio,
      THREE.MathUtils.clamp(targetRpm, 0.1, 1),
      1 - Math.exp(-9.0 * dt)
    );

    this.carModel.update(dt, elapsed, {
      velocity: this.velocity,
      maxForward: MAX_FORWARD,
      steerInput,
      isAccelerating: accelInput > 0 && this.shiftTimer <= 0,
      gear: this.currentGear,
      rpmRatio: this.rpmRatio,
    });

    const speedRatio = Math.abs(this.velocity) / MAX_FORWARD;
    this.carGroup.position.y = speedRatio * Math.sin(elapsed * 26) * 0.004;

    this.soundManager?.startLoop(
      'ambience',
      SOUND_KEYS.EXTERIOR_AMBIENCE,
      0.32 + speedRatio * 0.36
    );

    if (!this.isExiting) {
      this.engineAudio?.update(
        this.velocity,
        MAX_FORWARD,
        accelInput > 0 && this.shiftTimer <= 0,
        accelInput < 0 && this.velocity > 0.15,
        dt,
        this.rpmRatio
      );
    }

    if (!this.radioStaticDone && nextZ <= -68) {
      this.radioStaticDone = true;
      playRadioStaticCutoff();
      this.flashDriveBanner('FM 98.3 cut out into static...');
    }

    if (!this.dogBarked && nextZ <= -95) {
      this.dogBarked = true;
      this.soundManager?.playOneShot(SOUND_KEYS.DOG_BARK, 0.55);
    }

    if (!this.shadowCrossStarted && nextZ <= -114 && this.shadowFigure) {
      this.shadowCrossStarted = true;
      this.shadowFigure.visible = true;
    }
    if (this.shadowCrossStarted && !this.shadowCrossDone && this.shadowFigure) {
      this.shadowFigure.position.x += 7.2 * dt;
      if (this.shadowFigure.position.x > 4.8) {
        this.shadowCrossDone = true;
        this.shadowFigure.visible = false;
      }
    }

    if (!this.gpsArrivedDone && nextZ <= -146) {
      this.gpsArrivedDone = true;
      playGpsChime();
      this.flashDriveBanner('GPS: "You have arrived at your destination."');
    }

    const gearLabel =
      this.currentGear === -1 ? 'R' : this.currentGear === 0 ? 'N' : `G${this.currentGear}`;
    const kmh = Math.round(Math.abs(this.velocity) * 3.6);
    this.hud.setControlsHint(
      isMobileTouchDevice()
        ? `${gearLabel} • ${kmh} km/h • Touch Pedals`
        : `${gearLabel} • ${kmh} km/h • W/S: Drive & Brake • A/D: Steer • P/ESC: Pause`
    );

    const nearGateStopped = nextZ <= PROMPT_Z && Math.abs(this.velocity) <= 2.2;
    if (nearGateStopped !== this.atGate) {
      this.atGate = nearGateStopped;
      const promptMsg = nearGateStopped ? 'Press [E] to exit car' : '';
      this.hud.setPrompt(promptMsg);
      this.mobileControls?.setActionLabel(promptMsg);
      this.hud.setObjective(
        nearGateStopped
          ? 'Car stopped at gate — step out to open it'
          : 'Drive down the farmland road to the estate gate (W/S)'
      );
    }
  }

  updateOnFoot(dt, elapsed) {
    // Keep gentle engine idle hum while headlights stay lit behind player
    this.carModel.update(dt, elapsed, {
      velocity: 0,
      maxForward: MAX_FORWARD,
      steerInput: 0,
      isAccelerating: false,
      gear: 0,
      rpmRatio: 0.12,
    });
    if (!this.isExiting) {
      this.engineAudio?.update(0, MAX_FORWARD, false, false, dt, 0.12);
    }

    // Exact MansionScene-style camera-relative FPS WASD + mobile stick movement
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
      if (direction.lengthSq() > 0.0001) {
        direction.normalize();
      }
      direction.multiplyScalar(WALK_SPEED * inputMag * dt);

      const curX = this.camera.position.x;
      const curZ = this.camera.position.z;
      const cx = this.carGroup.position.x;
      const cz = this.carGroup.position.z;
      const hitsCar = (px, pz) =>
        px >= cx - 1.05 && px <= cx + 1.05 && pz >= cz - 2.2 && pz <= cz + 1.75;
      const distSqToCar = (px, pz) => (px - cx) * (px - cx) + (pz - (cz - 0.5)) * (pz - (cz - 0.5));

      const minZAllowed = this.gateOpened ? GATE_Z - 4.0 : GATE_Z + 0.58;
      const xLimit = curZ <= GATE_Z + 1.2 ? 3.1 : 4.1;

      const tryX = THREE.MathUtils.clamp(curX + direction.x, -xLimit, xLimit);
      const canMoveX =
        !hitsCar(tryX, curZ) ||
        (hitsCar(curX, curZ) && distSqToCar(tryX, curZ) > distSqToCar(curX, curZ));
      if (canMoveX && tryX !== curX) {
        this.camera.position.x = tryX;
        moved = true;
      }

      const tryZ = THREE.MathUtils.clamp(curZ + direction.z, minZAllowed, -165);
      const canMoveZ =
        !hitsCar(this.camera.position.x, tryZ) ||
        (hitsCar(this.camera.position.x, curZ) &&
          distSqToCar(this.camera.position.x, tryZ) > distSqToCar(this.camera.position.x, curZ));
      if (canMoveZ && tryZ !== curZ) {
        this.camera.position.z = tryZ;
        moved = true;
      }
    }

    // Smooth Math.sin() camera + flashlight walk bob and exterior footsteps
    if (isMoving && moved) {
      this.walkBobPhase += dt * 9.5;
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = 0.44;
        playFootstep('exterior', this.footstepIndex++);
      }
    } else {
      this.walkBobPhase += dt * 1.5;
      this.footstepTimer = 0;
    }

    const bobAmp = isMoving && moved ? 0.045 : 0.008;
    const camBob = Math.sin(this.walkBobPhase) * bobAmp;
    this.camera.position.y = EYE_HEIGHT + camBob;

    if (this.flashlightGroup) {
      const swayX = Math.cos(this.walkBobPhase * 0.5) * (isMoving && moved ? 0.018 : 0.004);
      const swayY = Math.sin(this.walkBobPhase) * (isMoving && moved ? 0.022 : 0.005);
      this.flashlightGroup.position.set(0.26 + swayX, -0.22 + swayY, -0.44);
    }

    // Check gate interaction prompt and walk-through transition
    const distToGate = Math.abs(this.camera.position.z - GATE_Z);
    const inGateWay = distToGate <= 3.6 && Math.abs(this.camera.position.x) <= 3.5;
    if (!this.gateOpened) {
      if (inGateWay !== this.canOpenGate) {
        this.canOpenGate = inGateWay;
        const promptMsg = inGateWay ? 'Press [E] to open gate' : '';
        this.hud.setPrompt(promptMsg);
        this.mobileControls?.setActionLabel(promptMsg);
      }
    } else if (this.camera.position.z <= GATE_Z - 1.9 && !this.isExiting) {
      this.isExiting = true;
      this.hud.setPrompt('');
      this.hud.setBanner('');
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
      this.manager.transitionTo('mansion');
    }
  }

  flashDriveBanner(msg, durationMs = 3200) {
    clearTimeout(this.scareBannerTimer);
    this.hud?.setBanner(msg);
    this.scareBannerTimer = setTimeout(() => {
      if (this.mode === 'driving' && !this.sandboxInspect) {
        this.hud?.setBanner('');
      }
    }, durationMs);
  }

  onResize(width, height) {
    if (!this.camera) return;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = computeResponsiveFov(72, aspect);
    this.camera.updateProjectionMatrix();
  }

  exit() {
    clearTimeout(this.scareBannerTimer);
    this.scareBannerTimer = null;
    this.shadowFigure = null;
    this.inspectLight = null;
    if (this.canvas) {
      this.canvas.removeEventListener('click', this.onCanvasClick);
      this.canvas.removeEventListener('mousedown', this.onMouseDown);
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
      }
    }
    window.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.onCanvasClick = null;
    this.onMouseDown = null;
    this.onMouseUp = null;
    this.onPointerLockChange = null;
    this.onMouseMove = null;
    this.onWindowBlur = null;
    this.onKeyDown = null;
    this.onKeyUp = null;
    this.canvas = null;

    this.lightning?.dispose();
    this.lightning = null;

    this.pauseMenu?.destroy();
    this.pauseMenu = null;
    this.mobileControls?.destroy();
    this.mobileControls = null;

    this.soundManager?.dispose();
    this.soundManager = null;

    this.engineAudio?.dispose();
    this.engineAudio = null;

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
    this.carGroup = null;
    this.carModel = null;
    this.leftGatePivot = null;
    this.rightGatePivot = null;
    this.flashlightGroup = null;
    this.flashlightSpot = null;
    this.rain = null;
    this.moon = null;
    this.grassField = null;
    this.manager = null;
  }
}
