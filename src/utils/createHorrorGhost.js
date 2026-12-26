import * as THREE from 'three';
import { getQualityProfile } from './gameSettings.js';

/**
 * Procedural frayed sari texture with a deep colored body, gold borders,
 * repeated motifs, and a jagged alpha-cutout hem.
 */
function createSariTexture({
  baseColor = '#74152d',
  stainColor = '#1b1d22',
  accentColor = '#c79a46',
  includeBorderAccent = true,
  tattered = true,
} = {}) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // Deep sari body that darkens toward the stained hem
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, baseColor);
  grad.addColorStop(0.58, '#631129');
  grad.addColorStop(0.84, '#2d0b16');
  grad.addColorStop(1, stainColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle woven fabric streaks & vertical damp stains
  for (let i = 0; i < 160; i++) {
    const x = (i * 37) % w;
    const width = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(10, 12, 16, 0.14)' : 'rgba(240, 245, 250, 0.06)';
    ctx.fillRect(x, 0, width, h);
  }

  // Sari borders: the two long woven edges and the broad decorated hem
  if (includeBorderAccent) {
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(0, 0, 11, h);
    ctx.fillRect(w - 11, 0, 11, h);
    ctx.fillRect(0, h * 0.72, w, 24);
    ctx.fillRect(0, h * 0.78, w, 7);

    ctx.fillStyle = '#4a0715';
    ctx.globalAlpha = 0.7;
    ctx.fillRect(12, 0, 4, h);
    ctx.fillRect(w - 16, 0, 4, h);
    ctx.fillRect(0, h * 0.755, w, 4);
    ctx.globalAlpha = 1;

    // Repeated tiny woven diamonds across the gold hem
    ctx.strokeStyle = '#f1d69b';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.72;
    for (let x = 8; x < w; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.735);
      ctx.lineTo(x + 7, h * 0.75);
      ctx.lineTo(x, h * 0.765);
      ctx.lineTo(x - 7, h * 0.75);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Small paisley-like sari motifs on the upper fabric
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.3;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      const mx = 34 + col * 48 + (row % 2) * 20;
      const my = 52 + row * 49;
      ctx.beginPath();
      ctx.moveTo(mx, my - 8);
      ctx.bezierCurveTo(mx + 13, my - 6, mx + 11, my + 9, mx, my + 11);
      ctx.bezierCurveTo(mx - 9, my + 7, mx - 8, my - 5, mx, my - 8);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Mottled grime blotches along the lower half
  for (let i = 0; i < 48; i++) {
    const bx = (i * 59) % w;
    const by = h * 0.45 + ((i * 43) % (h * 0.52));
    const br = 8 + (i % 18);
    const blotch = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    blotch.addColorStop(0, 'rgba(12, 10, 14, 0.42)');
    blotch.addColorStop(1, 'rgba(12, 10, 14, 0)');
    ctx.fillStyle = blotch;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  if (tattered) {
    // Carve jagged tattered slits along the bottom edge using destination-out
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(0, h);
    const teeth = 22;
    for (let i = 0; i <= teeth; i++) {
      const tx = (i / teeth) * w;
      const tearDepth =
        i % 2 === 0
          ? h * (0.76 + 0.1 * Math.sin(i * 1.9))
          : h * (0.93 + 0.05 * Math.cos(i * 2.7));
      ctx.lineTo(tx, tearDepth);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Small worn holes near the lower cloth
    for (let i = 0; i < 14; i++) {
      const hx = (i * 47 + 19) % w;
      const hy = h * 0.58 + ((i * 31) % (h * 0.24));
      ctx.beginPath();
      ctx.ellipse(hx, hy, 2 + (i % 4), 5 + (i % 9), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural pale, hollow-eyed horror face texture mapped to the front of the head sphere.
 */
function createSariFaceTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Warm, natural skin base
  ctx.fillStyle = '#c58a68';
  ctx.fillRect(0, 0, w, h);

  // Soft cheek and temple shading
  const faceShade = ctx.createRadialGradient(128, 122, 18, 128, 128, 118);
  faceShade.addColorStop(0, 'rgba(255, 211, 181, 0.32)');
  faceShade.addColorStop(0.65, 'rgba(111, 57, 42, 0.16)');
  faceShade.addColorStop(1, 'rgba(57, 25, 22, 0.46)');
  ctx.fillStyle = faceShade;
  ctx.fillRect(0, 0, w, h);

  // Natural brows and eye shadows
  for (const ex of [104, 152]) {
    const socket = ctx.createRadialGradient(ex, 118, 2, ex, 120, 19);
    socket.addColorStop(0, 'rgba(45, 25, 22, 0.78)');
    socket.addColorStop(0.55, 'rgba(72, 43, 36, 0.34)');
    socket.addColorStop(1, 'rgba(20, 22, 28, 0)');
    ctx.fillStyle = socket;
    ctx.beginPath();
    ctx.ellipse(ex, 120, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle cheek color
  for (const cx of [94, 162]) {
    const cheek = ctx.createRadialGradient(cx, 148, 2, cx, 148, 18);
    cheek.addColorStop(0, 'rgba(151, 57, 49, 0.22)');
    cheek.addColorStop(1, 'rgba(151, 57, 49, 0)');
    ctx.fillStyle = cheek;
    ctx.beginPath();
    ctx.arc(cx, 148, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm lips
  const mouth = ctx.createRadialGradient(128, 166, 2, 128, 166, 20);
  mouth.addColorStop(0, 'rgba(91, 31, 35, 0.82)');
  mouth.addColorStop(0.55, 'rgba(137, 55, 52, 0.42)');
  mouth.addColorStop(1, 'rgba(137, 55, 52, 0)');
  ctx.fillStyle = mouth;
  ctx.beginPath();
  ctx.ellipse(128, 166, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial glow sprite texture so eyes bloom naturally without post-processing.
 */
function createEyeGlowTexture(hexColor) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const c = new THREE.Color(hexColor);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);

  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.25, `rgba(${r}, ${g}, ${b}, 0.9)`);
  grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, 0.25)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a procedural Three.js horror ghost character (~1.78m tall, facing +Z so
 * ghost.group.lookAt(playerPos) works naturally) with vertex-animated flowing sari cloth,
 * glowing bloom eyes, long swaying hair, articulated claw hands, Ra Ra pose, and jumpscare.
 */
export function createHorrorGhost({
  clothColor = '#74152d',
  borderAccentColor = '#c79a46',
  includeBorderAccent = true,
  eyeColor = 0x24100b,
  auraIntensity = 0.75,
  enableFootGlow = false,
} = {}) {
  const ghost = new THREE.Group();
  const fadeMaterials = [];
  const clothLayers = [];

  const registerFadeMat = (mat) => {
    fadeMaterials.push({ mat, baseOpacity: mat.opacity });
    return mat;
  };

  const addPart = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, shadow = false) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    if (shadow) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    parent.add(mesh);
    return mesh;
  };

  // 1. Materials & Procedural Textures
  const clothTex = createSariTexture({
    baseColor: clothColor,
    accentColor: borderAccentColor,
    includeBorderAccent,
  });

  const innerShroudMat = registerFadeMat(
    new THREE.MeshStandardMaterial({
      map: clothTex,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.18,
      opacity: 0.96,
    })
  );

  const skinMat = registerFadeMat(
    new THREE.MeshStandardMaterial({
      color: 0xc58a68,
      roughness: 0.78,
      metalness: 0.05,
      transparent: true,
      opacity: 0.98,
    })
  );

  const faceMat = registerFadeMat(
    new THREE.MeshStandardMaterial({
      map: createSariFaceTexture(),
      roughness: 0.76,
      metalness: 0.05,
      transparent: true,
      opacity: 0.98,
    })
  );

  const hairMat = registerFadeMat(
    new THREE.MeshStandardMaterial({
      color: 0x120c08,
      roughness: 0.88,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
    })
  );

  const eyeCoreMat = registerFadeMat(
    new THREE.MeshBasicMaterial({
      color: eyeColor,
      transparent: true,
      opacity: 0.72,
    })
  );

  const eyeGlowMat = registerFadeMat(
    new THREE.SpriteMaterial({
      map: createEyeGlowTexture(eyeColor),
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const blouseMat = registerFadeMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f1227,
      roughness: 0.72,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.98,
    })
  );

  const goldMat = registerFadeMat(
    new THREE.MeshStandardMaterial({
      color: 0xc79a46,
      roughness: 0.55,
      metalness: 0.12,
      transparent: true,
      opacity: 0.96,
    })
  );

  // 2. Floating Body Root, Spine & Flowing Vertex-Animated Cloth
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.18;
  ghost.add(bodyRoot);

  const spinePivot = new THREE.Group();
  spinePivot.position.y = 0.92;
  bodyRoot.add(spinePivot);

  addPart(spinePivot, new THREE.CapsuleGeometry(0.15, 0.16, 6, 12), blouseMat, 0, 0.28, 0, 0, 0, 0, true);
  addPart(spinePivot, new THREE.TorusGeometry(0.169, 0.012, 8, 24), goldMat, 0, 0.13, 0, Math.PI / 2, 0, 0, true);
  addPart(
    spinePivot,
    new THREE.CapsuleGeometry(0.12, 0.34, 6, 12),
    registerFadeMat(
      new THREE.MeshStandardMaterial({
        color: 0x101218,
        roughness: 0.95,
        transparent: true,
        opacity: 0.92,
      })
    ),
    0,
    0.22,
    0,
    0,
    0,
    0,
    true
  );

  const createAnimatedClothLayer = ({
    topRadius,
    bottomRadius,
    height,
    radialSegs,
    heightSegs,
    mat,
    yPos,
    amp = 0.065,
    phaseOffset = 0,
    dragScale = 0.24,
    shadow = false,
  }) => {
    const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, radialSegs, heightSegs, true);
    const basePositions = new Float32Array(geo.attributes.position.array);
    const mesh = addPart(spinePivot, geo, mat, 0, yPos, 0, 0, 0, 0, shadow);
    clothLayers.push({ mesh, geo, basePositions, height, amp, phaseOffset, dragScale });
    return mesh;
  };

  createAnimatedClothLayer({
    topRadius: 0.16,
    bottomRadius: 0.31,
    height: 1.36,
    radialSegs: 22,
    heightSegs: 16,
    mat: innerShroudMat,
    yPos: -0.44,
    amp: 0.055,
    phaseOffset: 0,
    dragScale: 0.26,
    shadow: true,
  });

  // 3. Head, Sunken Face, Glowing Eyes & Long Swaying Hair Curtain
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.5, 0.01);
  spinePivot.add(headPivot);

  addPart(headPivot, new THREE.CylinderGeometry(0.046, 0.055, 0.11, 10), skinMat, 0, 0.03, 0);
  addPart(headPivot, new THREE.SphereGeometry(0.115, 20, 16), faceMat, 0, 0.15, 0, 0, -Math.PI / 2, 0, true);

  // Red bindi accent on forehead
  addPart(
    headPivot,
    new THREE.SphereGeometry(0.01, 6, 6),
    registerFadeMat(new THREE.MeshBasicMaterial({ color: 0xb81018, transparent: true, opacity: 0.95 })),
    0,
    0.185,
    0.11
  );

  const eyeGlowSprites = [];
  for (const side of [-1, 1]) {
    addPart(headPivot, new THREE.SphereGeometry(0.013, 10, 8), eyeCoreMat, side * 0.038, 0.158, 0.104);
    const halo = new THREE.Sprite(eyeGlowMat);
    halo.position.set(side * 0.038, 0.158, 0.118);
    halo.scale.set(0.085, 0.085, 1);
    headPivot.add(halo);
    eyeGlowSprites.push(halo);
  }

  addPart(
    headPivot,
    new THREE.SphereGeometry(0.124, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
    0,
    0.16,
    -0.012,
    -0.22
  );
  addPart(headPivot, new THREE.SphereGeometry(0.07, 16, 12), hairMat, 0, 0.21, -0.115, 0, 0, 0, true);

  const hairCurtainPivot = new THREE.Group();
  hairCurtainPivot.position.set(0, 0.16, -0.01);
  headPivot.add(hairCurtainPivot);

  const hairStrands = [];
  const strandAngles = [-2.5, -2.0, -1.45, -1.05, 1.05, 1.45, 2.0, 2.5, Math.PI];
  strandAngles.forEach((ang, idx) => {
    const isFrontFraming = Math.abs(ang) < 1.6;
    const len = isFrontFraming ? 0.52 + (idx % 2) * 0.1 : 0.68 + (idx % 3) * 0.1;
    const width = isFrontFraming ? 0.055 : 0.09;
    const strandPivot = new THREE.Group();
    strandPivot.position.set(Math.sin(ang) * 0.112, 0.02, Math.cos(ang) * 0.105);
    strandPivot.rotation.y = ang;

    const strip = addPart(
      strandPivot,
      new THREE.PlaneGeometry(width, len, 1, 4),
      hairMat,
      0,
      -len * 0.5,
      0,
      isFrontFraming ? 0.08 : -0.06
    );
    hairCurtainPivot.add(strandPivot);
    hairStrands.push({ pivot: strandPivot, mesh: strip, phase: idx * 0.9, isFrontFraming });
  });

  // 4. Articulated Arms, Draped Sleeves & Elongated Claw Hands
  const makeGhostArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.2, 0.41, 0);
    spinePivot.add(shoulder);

    addPart(shoulder, new THREE.ConeGeometry(0.085, 0.18, 10, 1, true), blouseMat, 0, -0.09, 0, Math.PI, 0, 0, true);
    addPart(shoulder, new THREE.CapsuleGeometry(0.032, 0.2, 6, 8), skinMat, 0, -0.14, 0, 0, 0, 0, true);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    addPart(elbow, new THREE.CapsuleGeometry(0.025, 0.22, 6, 8), skinMat, 0, -0.13, 0, 0, 0, 0, true);

    const hand = new THREE.Group();
    hand.position.y = -0.27;
    elbow.add(hand);
    addPart(hand, new THREE.BoxGeometry(0.052, 0.068, 0.02), skinMat, 0, -0.03, 0);

    const fingers = [];
    for (let f = 0; f < 4; f++) {
      const fx = -0.021 + f * 0.014;
      const flen = 0.065 + (f === 1 || f === 2 ? 0.016 : 0);
      const finger = addPart(
        hand,
        new THREE.CylinderGeometry(0.004, 0.006, flen, 6),
        skinMat,
        fx,
        -0.065 - flen * 0.4,
        0.012,
        -0.38
      );
      fingers.push(finger);
    }

    return { shoulder, elbow, hand, fingers };
  };

  const leftArm = makeGhostArm(-1);
  const rightArm = makeGhostArm(1);

  const createFootGeometry = () => {
    const geo = new THREE.SphereGeometry(1, 24, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const forward = (z + 1) * 0.5;
      const toeTaper = 0.62 + forward * 0.38;
      const ballWidth = 1 + Math.sin(forward * Math.PI) * 0.16;
      const width = toeTaper * ballWidth;
      pos.setXYZ(i, x * 0.072 * width, y * (y > 0 ? 0.052 : 0.038) + Math.sin(forward * Math.PI) * 0.012, z * 0.16);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };

  const makeSariLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.09, 0.28, 0);
    bodyRoot.add(hip);

    addPart(hip, new THREE.CylinderGeometry(0.052, 0.065, 0.24, 12, 3), skinMat, 0, -0.13, 0, 0, 0, 0, true);
    const thighJoint = addPart(hip, new THREE.SphereGeometry(0.064, 14, 10), skinMat, 0, -0.245, 0, 0, 0, 0, true);
    thighJoint.scale.set(1, 0.82, 1);

    const knee = new THREE.Group();
    knee.position.y = -0.245;
    hip.add(knee);

    const kneeCap = addPart(knee, new THREE.SphereGeometry(0.055, 14, 10), skinMat, 0, 0, 0.012, 0, 0, 0, true);
    kneeCap.scale.set(1, 0.78, 1.12);
    addPart(knee, new THREE.CylinderGeometry(0.042, 0.032, 0.23, 12, 3), skinMat, 0, -0.13, 0, 0, 0, 0, true);
    const ankle = addPart(knee, new THREE.SphereGeometry(0.038, 12, 8), skinMat, 0, -0.245, 0, 0, 0, 0, true);
    ankle.scale.set(0.84, 1.15, 0.84);

    // Brass salangai anklet cuffs
    addPart(knee, new THREE.TorusGeometry(0.045, 0.01, 6, 12), goldMat, 0, -0.22, 0, Math.PI / 2, 0, 0);

    const footPivot = new THREE.Group();
    footPivot.position.set(0, -0.195, 0.025);
    knee.add(footPivot);
    addPart(footPivot, createFootGeometry(), skinMat, 0, 0.025, 0.055, 0, 0, 0, true);

    for (let toe = 0; toe < 5; toe++) {
      const toeMesh = addPart(
        footPivot,
        new THREE.SphereGeometry(1, 10, 8),
        skinMat,
        -0.032 + toe * 0.016,
        0.028,
        0.176 - Math.abs(toe - 2) * 0.006,
        0,
        0,
        0,
        true
      );
      toeMesh.scale.set(toe === 0 || toe === 4 ? 0.009 : 0.011, 0.008, toe === 2 ? 0.018 : 0.015);
    }

    return { hip, knee, footPivot };
  };

  const leftLeg = makeSariLeg(-1);
  const rightLeg = makeSariLeg(1);

  // 5. Eerie Aura Light
  const auraLight = new THREE.PointLight(eyeColor, auraIntensity, 4.5, 1.7);
  auraLight.position.set(0, 0.56, 0.22);
  spinePivot.add(auraLight);

  let footGlowLight = null;
  if (enableFootGlow) {
    footGlowLight = new THREE.PointLight(0x88b4d8, 0.35, 2.2, 2.0);
    footGlowLight.position.set(0, 0.08, 0);
    bodyRoot.add(footGlowLight);
  }

  const tmpLocalTarget = new THREE.Vector3();
  let currentVisibility = 1;
  let clothFrameCounter = 0;
  let twitchTimer = 0;
  let twitchRoll = 0;
  let twitchYaw = 0;
  let raRaStartedAt = null;
  let jumpscareStartedAt = null;

  const playRaRa = (elapsed) => {
    raRaStartedAt = elapsed;
  };

  const playJumpscare = (elapsed) => {
    jumpscareStartedAt = elapsed;
  };

  const getJumpscareIntensity = (elapsed) => {
    if (jumpscareStartedAt === null) return 0;
    const duration = 2.4;
    const progress = THREE.MathUtils.clamp((elapsed - jumpscareStartedAt) / duration, 0, 1);
    if (progress >= 1) return 0;
    if (progress < 0.16) return progress / 0.16;
    if (progress < 0.75) return 1;
    return 1 - (progress - 0.75) / 0.25;
  };

  function update(
    dt,
    elapsed,
    {
      mode = 'float',
      moveSpeed = 0,
      lookTarget = null,
      agitation = 0,
      flicker = 0,
    } = {}
  ) {
    const smooth = 1 - Math.exp(-8 * dt);
    const fastSmooth = 1 - Math.exp(-16 * dt);

    const isStalking = mode === 'stalk';
    const isLunging = mode === 'lunge';
    const isVanishing = mode === 'vanish';
    const isWalking = mode === 'walk';
    const isRunning = mode === 'run';
    const isMoving = isWalking || isRunning;

    const raRaElapsed = raRaStartedAt === null ? -1 : elapsed - raRaStartedAt;
    const raRaDuration = 2.8;
    const raRaProgress = THREE.MathUtils.clamp(raRaElapsed / raRaDuration, 0, 1);
    const raRaPose =
      raRaElapsed >= 0 && raRaElapsed <= raRaDuration ? Math.sin(raRaProgress * Math.PI) : 0;

    const jumpscareIntensity = getJumpscareIntensity(elapsed);
    const jumpscareActive = jumpscareIntensity > 0;

    const tension = THREE.MathUtils.clamp(
      agitation + (isLunging ? 0.85 : isStalking || isRunning ? 0.45 : 0),
      0,
      1
    );

    // 1. Visibility & horror flicker
    const targetVis = isVanishing ? 0 : 1;
    currentVisibility = THREE.MathUtils.lerp(currentVisibility, targetVis, 1 - Math.exp(-3.5 * dt));

    let flickerFactor = 1;
    if (flicker > 0.01) {
      const glitchWave = Math.sin(elapsed * 43) * Math.sin(elapsed * 19.3);
      flickerFactor = glitchWave > 1 - flicker * 0.9 ? 0.12 : 1;
    }

    const effectiveVis = currentVisibility * flickerFactor;
    ghost.visible = effectiveVis > 0.02;
    if (!ghost.visible) return;

    for (const entry of fadeMaterials) {
      entry.mat.opacity = entry.baseOpacity * effectiveVis;
    }

    // 2. Hover bob & torso lean
    const bobSpeed = isRunning ? 9.2 : isWalking ? 5.4 : isLunging ? 4.8 : isStalking ? 2.6 : 1.7;
    const bobAmp = isRunning ? 0.075 : isWalking ? 0.045 : isLunging ? 0.035 : isStalking ? 0.055 : 0.085;
    const baseHover = isVanishing ? 0.42 : isLunging ? 0.12 : 0.2;
    bodyRoot.position.y = THREE.MathUtils.lerp(
      bodyRoot.position.y,
      baseHover + Math.sin(elapsed * bobSpeed) * bobAmp,
      smooth
    );
    bodyRoot.position.x = Math.sin(elapsed * 1.15) * (isStalking ? 0.05 : 0.025);
    bodyRoot.position.z = THREE.MathUtils.lerp(
      bodyRoot.position.z,
      jumpscareActive ? 0.64 * jumpscareIntensity : 0,
      smooth
    );

    const targetLeanX = isRunning ? 0.26 : isWalking ? 0.12 : isLunging ? 0.34 : isStalking ? 0.16 : 0.04;
    const targetSwayZ = Math.sin(elapsed * 1.4) * (isStalking ? 0.07 : 0.035);
    spinePivot.rotation.x = THREE.MathUtils.lerp(spinePivot.rotation.x, targetLeanX, smooth);
    spinePivot.rotation.z = THREE.MathUtils.lerp(spinePivot.rotation.z, targetSwayZ, smooth);

    // 3. Unnatural head micro-twitches & eye-lock
    twitchTimer -= dt;
    if (twitchTimer <= 0) {
      twitchTimer = THREE.MathUtils.lerp(1.8, 0.14, tension) + Math.random() * 0.45;
      if (Math.random() < 0.35 + tension * 0.55) {
        twitchRoll = (Math.random() - 0.5) * (0.35 + tension * 0.55);
        twitchYaw = (Math.random() - 0.5) * (0.2 + tension * 0.3);
      } else {
        twitchRoll = Math.sin(elapsed * 0.9) * 0.12;
        twitchYaw = 0;
      }
    }

    let targetHeadYaw = twitchYaw;
    let targetHeadPitch = isStalking ? -0.1 : 0.06;
    if (lookTarget && raRaPose <= 0 && !jumpscareActive) {
      tmpLocalTarget.copy(lookTarget);
      ghost.worldToLocal(tmpLocalTarget);
      const dx = tmpLocalTarget.x;
      const dy = tmpLocalTarget.y - (bodyRoot.position.y + spinePivot.position.y + headPivot.position.y + 0.15);
      const dz = tmpLocalTarget.z;
      targetHeadYaw = THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.95, 0.95) + twitchYaw * 0.35;
      targetHeadPitch = THREE.MathUtils.clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.45, 0.45);
    }
    if (raRaPose > 0) {
      targetHeadYaw = Math.sin(elapsed * 5.2) * 0.12 * raRaPose;
      targetHeadPitch = -0.12 * raRaPose;
    }
    if (jumpscareActive) {
      targetHeadYaw = Math.sin(elapsed * 18) * 0.24 * jumpscareIntensity;
      targetHeadPitch = -0.18;
    }

    headPivot.rotation.y = THREE.MathUtils.lerp(headPivot.rotation.y, targetHeadYaw, fastSmooth);
    headPivot.rotation.x = THREE.MathUtils.lerp(headPivot.rotation.x, targetHeadPitch, fastSmooth);
    headPivot.rotation.z = THREE.MathUtils.lerp(headPivot.rotation.z, twitchRoll, fastSmooth);

    // 4. Arm poses (swinging for walk/run, raised clap for Ra Ra, claw lunge for jumpscare)
    const driftWave = Math.sin(elapsed * (isLunging ? 6.5 : 2.2));
    let targetShoulderX = isLunging
      ? -1.42 + driftWave * 0.12
      : isStalking
        ? -0.88 + driftWave * 0.09
        : -0.18 + driftWave * 0.07;
    let targetElbowX = isLunging ? -0.25 : isStalking ? -0.58 : -0.32;
    let targetArmSpread = isLunging ? 0.24 : isStalking ? 0.14 : 0.12;
    let elbowSwing = 0;

    let leftTargetShoulderX = targetShoulderX;
    let rightTargetShoulderX = targetShoulderX - driftWave * 0.08;
    let leftTargetArmSpread = targetArmSpread;
    let rightTargetArmSpread = targetArmSpread;
    let leftTargetElbowX = targetElbowX;
    let rightTargetElbowX = targetElbowX;

    if (isMoving) {
      const gaitSpeed = isRunning ? 9.2 : 5.4;
      const gait = Math.sin(elapsed * gaitSpeed);
      const armSwing = gait * (isRunning ? 0.78 : 0.42);
      leftTargetShoulderX = targetShoulderX + armSwing;
      rightTargetShoulderX = targetShoulderX - armSwing;
      leftTargetElbowX = targetElbowX - (isRunning ? 0.22 : 0.12);
      rightTargetElbowX = targetElbowX - (isRunning ? 0.22 : 0.12);
      leftTargetArmSpread = targetArmSpread + (isRunning ? 0.08 : 0.04);
      rightTargetArmSpread = targetArmSpread + (isRunning ? 0.08 : 0.04);
    }

    if (raRaPose > 0) {
      const rShoulderX = THREE.MathUtils.lerp(targetShoulderX, -1.28, raRaPose);
      const rElbowX = THREE.MathUtils.lerp(targetElbowX, -0.62, raRaPose);
      const rSpread = THREE.MathUtils.lerp(targetArmSpread, 0.22, raRaPose);
      leftTargetShoulderX = rShoulderX;
      rightTargetShoulderX = rShoulderX;
      leftTargetElbowX = rElbowX;
      rightTargetElbowX = rElbowX;
      leftTargetArmSpread = rSpread;
      rightTargetArmSpread = rSpread;
      elbowSwing = Math.sin(elapsed * 8.5) * 0.24 * raRaPose;
    }

    if (jumpscareActive) {
      leftTargetShoulderX = THREE.MathUtils.lerp(leftTargetShoulderX, -1.55, jumpscareIntensity);
      rightTargetShoulderX = THREE.MathUtils.lerp(rightTargetShoulderX, -1.82, jumpscareIntensity);
      rightTargetElbowX = THREE.MathUtils.lerp(rightTargetElbowX, -0.48, jumpscareIntensity);
      rightTargetArmSpread = THREE.MathUtils.lerp(rightTargetArmSpread, -0.35, jumpscareIntensity);
    }

    leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, leftTargetShoulderX, smooth);
    rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, rightTargetShoulderX, smooth);
    leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -leftTargetArmSpread, smooth);
    rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, rightTargetArmSpread, smooth);

    leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, leftTargetElbowX + elbowSwing, smooth);
    rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, rightTargetElbowX - elbowSwing, smooth);

    if (jumpscareActive) {
      rightArm.hand.rotation.z = THREE.MathUtils.lerp(rightArm.hand.rotation.z, -0.78, smooth);
      rightArm.hand.rotation.x = THREE.MathUtils.lerp(rightArm.hand.rotation.x, 0.34, smooth);
    } else {
      rightArm.hand.rotation.z = THREE.MathUtils.lerp(rightArm.hand.rotation.z, 0, smooth);
      rightArm.hand.rotation.x = THREE.MathUtils.lerp(rightArm.hand.rotation.x, 0, smooth);
    }

    const fingerFlex = raRaPose > 0 ? Math.sin(elapsed * 8.5) * 0.32 * raRaPose : 0;
    for (const arm of [leftArm, rightArm]) {
      arm.fingers.forEach((finger, index) => {
        const individualFlex = fingerFlex + Math.sin(elapsed * 8.5 + index * 0.7) * 0.08 * raRaPose;
        finger.rotation.x = THREE.MathUtils.lerp(finger.rotation.x, -0.38 + individualFlex, smooth);
      });
    }

    // Leg stance & walk/run gait
    const gait = Math.sin(elapsed * (isRunning ? 9.2 : 5.4));
    const gaitAmp = isRunning ? 0.72 : isWalking ? 0.42 : 0;
    const leftHipPose = isMoving ? gait * gaitAmp : isLunging ? 0.62 : isStalking ? 0.48 : 0.36;
    const rightHipPose = isMoving ? -gait * gaitAmp : isLunging ? -0.48 : isStalking ? -0.34 : -0.24;
    const leftKneePose = isMoving ? -0.16 - Math.max(0, -gait) * (isRunning ? 0.72 : 0.42) : -0.52;
    const rightKneePose = isMoving ? -0.16 - Math.max(0, gait) * (isRunning ? 0.72 : 0.42) : -0.18;

    leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, leftHipPose, smooth);
    rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, rightHipPose, smooth);
    leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, leftKneePose, smooth);
    rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, rightKneePose, smooth);

    // 5. Eye pulse & aura light
    const eyePulse = 0.88 + Math.sin(elapsed * (3.2 + tension * 5)) * 0.18 + tension * 0.35;
    const haloSize = (0.075 + tension * 0.045) * eyePulse;
    for (const halo of eyeGlowSprites) {
      halo.scale.set(haloSize, haloSize, 1);
    }
    auraLight.intensity = auraIntensity * eyePulse * effectiveVis;
    if (footGlowLight) {
      footGlowLight.intensity = 0.32 * eyePulse * effectiveVis;
    }

    // 6. Hair sway
    const hairDrag = Math.min(0.45, moveSpeed * 0.08);
    for (const s of hairStrands) {
      const sway = Math.sin(elapsed * (2.1 + tension * 2.5) + s.phase) * (0.06 + tension * 0.06);
      s.pivot.rotation.z = sway;
      s.pivot.rotation.x = (s.isFrontFraming ? 0.04 : -0.08) - hairDrag;
    }

    // 7. Flowing vertex-animated sari cloth ripples (throttled per hardware quality tier)
    const profile = getQualityProfile();
    clothFrameCounter++;
    const skipFrames = Math.max(1, profile.clothNormalsSkipFrames || 1);
    if (clothFrameCounter % skipFrames === 0 || isLunging) {
      const waveSpeed = 2.6 + tension * 3.8 + moveSpeed * 0.7;
      const dragAmount = Math.min(0.48, moveSpeed * 0.11 + (isLunging ? 0.24 : isStalking ? 0.1 : 0));
      const closeEnoughForNormals =
        !lookTarget ||
        ghost.position.distanceToSquared(lookTarget) <=
          profile.clothNormalsMaxDist * profile.clothNormalsMaxDist;

      for (const layer of clothLayers) {
        const pos = layer.geo.attributes.position;
        const base = layer.basePositions;
        const halfH = layer.height * 0.5;
        const amp = layer.amp * (1 + tension * 0.75);

        for (let i = 0; i < pos.count; i++) {
          const ix = i * 3;
          const bx = base[ix];
          const by = base[ix + 1];
          const bz = base[ix + 2];

          const normalizedDrop = THREE.MathUtils.clamp((halfH - by) / layer.height, 0, 1);
          const weight = normalizedDrop * normalizedDrop;

          const angle = Math.atan2(bz, bx);
          const radialWave =
            Math.sin(angle * 3 + by * 4.5 + elapsed * waveSpeed + layer.phaseOffset) * amp +
            Math.cos(angle * 5 - by * 3.0 + elapsed * (waveSpeed * 0.65)) * (amp * 0.42);

          const scale = 1 + radialWave * weight * 1.9;
          const x = bx * scale + Math.sin(elapsed * 1.8 + by * 2.5) * 0.03 * weight;
          const z = bz * scale - dragAmount * layer.dragScale * weight;
          pos.setXYZ(i, x, by, z);
        }

        pos.needsUpdate = true;
        if (closeEnoughForNormals) {
          layer.geo.computeVertexNormals();
        }
      }
    }
  }

  return {
    group: ghost,
    update,
    playRaRa,
    playJumpscare,
    getJumpscareIntensity,
    parts: { bodyRoot, spinePivot, headPivot, leftArm, rightArm, leftLeg, rightLeg, auraLight },
  };
}
