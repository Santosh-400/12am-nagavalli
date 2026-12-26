import * as THREE from 'three';
import { getQualityProfile } from './gameSettings.js';
import { configureSoftShadow } from './proceduralTextures.js';

/**
 * Swift-inspired twin-pod backlit instrument cluster (RPM left, Speed right, central MID).
 */
function createGaugeClusterTexture() {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep matte black pod backing
  ctx.fillStyle = '#07080b';
  ctx.fillRect(0, 0, w, h);

  const drawDial = (cx, cy, r, maxLabel, unit, redlineFrom = 0.8) => {
    ctx.save();

    // Subtle metallic outer ring & dark inner dial plate
    ctx.fillStyle = '#0c0e13';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Sporty red outer accent arc (Swift signature)
    ctx.strokeStyle = 'rgba(220, 46, 56, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    // Tick marks & crisp white numbers
    const ticks = 10;
    for (let i = 0; i <= ticks; i++) {
      const frac = i / ticks;
      const ang = Math.PI * 0.75 + frac * Math.PI * 1.5;
      const isMajor = i % 2 === 0;
      const inner = isMajor ? r - 13 : r - 8;
      ctx.strokeStyle = frac >= redlineFrom ? '#ef3b42' : '#eef3f8';
      ctx.lineWidth = isMajor ? 2.5 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
      ctx.lineTo(cx + Math.cos(ang) * (r - 4), cy + Math.sin(ang) * (r - 4));
      ctx.stroke();

      if (isMajor) {
        const tx = cx + Math.cos(ang) * (r - 24);
        const ty = cy + Math.sin(ang) * (r - 24);
        ctx.fillStyle = frac >= redlineFrom ? '#ff646b' : '#f4f7fa';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.round(frac * maxLabel)), tx, ty);
      }
    }

    ctx.fillStyle = 'rgba(210, 220, 232, 0.75)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(unit, cx, cy + r * 0.48);
    ctx.restore();
  };

  // Left: Tachometer (x1000 RPM) | Right: Speedometer (km/h)
  drawDial(135, 96, 66, 8, 'RPM x1000', 0.75);
  drawDial(377, 96, 66, 220, 'KM/H', 0.9);

  // Center Multi-Information Display (MID)
  ctx.fillStyle = '#0e131c';
  ctx.fillRect(216, 48, 80, 96);
  ctx.strokeStyle = 'rgba(180, 195, 215, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(216, 48, 80, 96);

  ctx.fillStyle = '#e8f0fa';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('07:45 PM', 256, 67);

  ctx.fillStyle = '#8fa6c2';
  ctx.font = '10px monospace';
  ctx.fillText('27°C  AVG', 256, 84);
  ctx.fillStyle = '#5ee0a0';
  ctx.fillText('21.4 KM/L', 256, 98);

  // Digital fuel gauge bar
  ctx.fillStyle = '#242c38';
  ctx.fillRect(226, 110, 60, 6);
  ctx.fillStyle = '#e6eef8';
  ctx.fillRect(226, 110, 42, 6);

  // Warning telltales
  const dots = [
    [234, '#e53935'],
    [256, '#f2a93b'],
    [278, '#4eb8ff'],
  ];
  for (const [dx, color] of dots) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(dx, 131, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * SmartPlay-style touchscreen infotainment UI texture.
 */
function createInfotainmentTexture() {
  const w = 320;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Gloss dark screen background
  ctx.fillStyle = '#0c0f16';
  ctx.fillRect(0, 0, w, h);

  // Top status bar
  ctx.fillStyle = '#151a24';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillStyle = '#d8e3f2';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('07:45 PM', 12, 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7bb8ff';
  ctx.fillText('BT  4G  24°C', w - 12, 16);

  // Left touch sidebar dock
  ctx.fillStyle = '#121620';
  ctx.fillRect(0, 24, 42, h - 24);
  const dockColors = ['#4ea8ff', '#52d694', '#f28b3c', '#c87cff'];
  dockColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(21, 50 + i * 38, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  // Navigation mini-map tile
  ctx.fillStyle = '#131d29';
  ctx.fillRect(52, 34, 132, 146);
  ctx.strokeStyle = '#25384d';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 34, 132, 146);

  // Stylized road & route line
  ctx.strokeStyle = '#294059';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 174);
  ctx.lineTo(108, 118);
  ctx.lineTo(158, 62);
  ctx.stroke();

  ctx.strokeStyle = '#3ca4ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(118, 174);
  ctx.lineTo(118, 108);
  ctx.lineTo(148, 66);
  ctx.stroke();

  ctx.fillStyle = '#eef5ff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('NH 48 • 14 km', 60, 52);

  // Media / Radio card
  ctx.fillStyle = '#1a151b';
  ctx.fillRect(194, 34, 116, 84);
  ctx.strokeStyle = '#402832';
  ctx.strokeRect(194, 34, 116, 84);
  ctx.fillStyle = '#ff6b4a';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('FM RADIO', 204, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('98.3 MHz', 204, 74);
  ctx.fillStyle = '#b4b9c8';
  ctx.font = '10px monospace';
  ctx.fillText('STATIC / LIVE', 204, 94);

  // Climate / Phone quick card
  ctx.fillStyle = '#141a24';
  ctx.fillRect(194, 126, 116, 54);
  ctx.strokeStyle = '#283345';
  ctx.strokeRect(194, 126, 116, 54);
  ctx.fillStyle = '#73e0b0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('A/C AUTO 22°', 204, 148);
  ctx.fillStyle = '#8e9db2';
  ctx.font = '10px sans-serif';
  ctx.fillText('SmartPlay Studio', 204, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sporty Swift-style black honeycomb front grille texture.
 */
function createHoneycombGrilleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#090a0d';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = '#252830';
  ctx.lineWidth = 2.5;
  const r = 9;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  for (let col = -1; col < 20; col++) {
    for (let row = -1; row < 10; row++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 ? dy / 2 : 0);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Helper to extrude a 2D side-view profile (localX = forward -Z, localY = height +Y)
 * symmetrically across the vehicle width (world X).
 */
function createCenteredSideExtrusion(points, width, bevelSize = 0.04) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (p.length === 4) {
      shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    } else {
      shape.lineTo(p[0], p[1]);
    }
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.05, width - bevelSize * 2),
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geo.translate(0, 0, -(width - bevelSize * 2) / 2);
  return geo;
}

/**
 * Builds a realistic multi-part wheel with rounded tire shoulders, brake rotor/caliper,
 * and 5-twin-spoke Swift-style machined alloy rim.
 */
function createAlloyWheel(tireMat, alloyMat, darkMetalMat, caliperMat, side) {
  const wheel = new THREE.Group();

  // Rubber tire tread + rounded outer/inner shoulder chamfers
  const tread = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 28), tireMat);
  tread.rotation.z = Math.PI / 2;
  tread.castShadow = true;
  tread.receiveShadow = true;
  wheel.add(tread);

  for (const sx of [-0.078, 0.078]) {
    const shoulder = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.036, 10, 28), tireMat);
    shoulder.rotation.y = Math.PI / 2;
    shoulder.position.x = sx;
    wheel.add(shoulder);
  }

  // Dark inner alloy barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.175, 24), darkMetalMat);
  barrel.rotation.z = Math.PI / 2;
  wheel.add(barrel);

  // Brake disc & caliper visible behind spokes
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.018, 20), alloyMat);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = side * 0.025;
  wheel.add(disc);

  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.055), caliperMat);
  caliper.position.set(side * 0.03, 0.04, -0.105);
  wheel.add(caliper);

  // Outer machined alloy rim lip
  const rimLip = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.013, 10, 28), alloyMat);
  rimLip.rotation.y = Math.PI / 2;
  rimLip.position.x = side * 0.092;
  wheel.add(rimLip);

  // 5 twin-spoke alloy star pattern
  const spokeCount = 5;
  for (let i = 0; i < spokeCount; i++) {
    const baseAngle = (i / spokeCount) * Math.PI * 2;
    for (const spread of [-0.14, 0.14]) {
      const a = baseAngle + spread;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.165, 0.018), alloyMat);
      spoke.position.set(
        side * 0.088,
        Math.cos(a) * 0.1,
        Math.sin(a) * 0.1
      );
      spoke.rotation.x = -a;
      wheel.add(spoke);
    }
  }

  // Center hub cap + lug nut ring
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.03, 16), darkMetalMat);
  hub.rotation.z = Math.PI / 2;
  hub.position.x = side * 0.088;
  wheel.add(hub);

  const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.034, 16), alloyMat);
  centerCap.rotation.z = Math.PI / 2;
  centerCap.position.x = side * 0.092;
  wheel.add(centerCap);

  return wheel;
}

/**
 * Builds an Indian Right-Hand-Drive (RHD) Maruti Suzuki Swift-inspired compact hatchback
 * with live twin-pod gauges, D-cut steering wheel, circular AC vents, SmartPlay touchscreen,
 * manual center gear shifter, rounded bonnet, sporty grille, LED headlights, alloy wheels,
 * and sloping hatchback rear.
 */
export function createDetailedCar(camera) {
  const car = new THREE.Group();

  // Swift paint color — swap easily:
  // Solid Fire Red: 0x9c1b22 | Pearl Arctic White: 0xd8dde4 | Magma Grey: 0x2c323d | Midnight Blue: 0x1a2c4a
  const paintMat = new THREE.MeshStandardMaterial({
    color: 0x9c1b22,
    roughness: 0.3,
    metalness: 0.55,
  });

  const dashBlackMat = new THREE.MeshStandardMaterial({
    color: 0x13151a,
    roughness: 0.78,
    metalness: 0.1,
  });
  const pianoBlackMat = new THREE.MeshStandardMaterial({
    color: 0x090a0e,
    roughness: 0.18,
    metalness: 0.25,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x101116,
    roughness: 0.85,
    metalness: 0.08,
  });
  const silverAccentMat = new THREE.MeshStandardMaterial({
    color: 0xb4bcc8,
    roughness: 0.28,
    metalness: 0.82,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdce2ea,
    roughness: 0.14,
    metalness: 0.94,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x222630,
    roughness: 0.45,
    metalness: 0.72,
  });
  const seatFabricMat = new THREE.MeshStandardMaterial({
    color: 0x1a1b20,
    roughness: 0.92,
  });
  const seatBolsterMat = new THREE.MeshStandardMaterial({
    color: 0x121318,
    roughness: 0.86,
  });
  const ventDarkMat = new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    roughness: 0.7,
  });
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xb81f27,
    roughness: 0.45,
    metalness: 0.35,
  });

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

  // =========================================================
  // 1. Indian Swift RHD Dashboard (Black + Satin Silver Accents)
  // =========================================================
  const DRIVER_X = 0.34;    // Right-hand side driver
  const PASSENGER_X = -0.34; // Left-hand side passenger

  // Upper sculpted matte-black dashboard & lower knee bolster
  addPart(car, new THREE.BoxGeometry(1.72, 0.11, 0.56), dashBlackMat, 0, 0.87, -0.58, 0.04, 0, 0, true);
  addPart(car, new THREE.BoxGeometry(1.7, 0.24, 0.48), leatherMat, 0, 0.71, -0.54);

  // Signature Swift horizontal satin-silver dashboard accent strip
  addPart(car, new THREE.BoxGeometry(1.66, 0.022, 0.024), silverAccentMat, 0, 0.83, -0.31);

  // Passenger-side glovebox (LEFT side for RHD)
  addPart(car, new THREE.BoxGeometry(0.48, 0.18, 0.04), dashBlackMat, -0.49, 0.72, -0.31);
  addPart(car, new THREE.BoxGeometry(0.085, 0.022, 0.048), silverAccentMat, -0.49, 0.785, -0.295);

  // Right-side open-front twin-pod instrument binnacle cowl (behind RHD steering wheel)
  addPart(car, new THREE.BoxGeometry(0.5, 0.032, 0.23), dashBlackMat, DRIVER_X, 1.07, -0.45, 0.08);
  addPart(car, new THREE.BoxGeometry(0.032, 0.175, 0.23), dashBlackMat, DRIVER_X - 0.235, 0.985, -0.45);
  addPart(car, new THREE.BoxGeometry(0.032, 0.175, 0.23), dashBlackMat, DRIVER_X + 0.235, 0.985, -0.45);
  addPart(car, new THREE.BoxGeometry(0.49, 0.175, 0.028), leatherMat, DRIVER_X, 0.985, -0.53);

  // Instrument cluster face (1:1 aspect ratio matching 512x192 texture)
  const gaugeScreen = addPart(
    car,
    new THREE.PlaneGeometry(0.44, 0.165),
    new THREE.MeshBasicMaterial({ map: createGaugeClusterTexture() }),
    DRIVER_X,
    0.985,
    -0.4,
    -0.14
  );

  // Sporty satin-silver twin-pod rings framing the tachometer & speedometer
  for (const dx of [-0.104, 0.104]) {
    addPart(
      car,
      new THREE.TorusGeometry(0.0565, 0.0045, 8, 28),
      silverAccentMat,
      DRIVER_X + dx,
      0.985,
      -0.396,
      -0.14
    );
  }

  // Live animated red needles (left pod = RPM, right pod = Speed)
  const makeNeedle = (xOffset) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.985, -0.391);
    pivot.rotation.x = -0.14;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.046, 0.004),
      new THREE.MeshBasicMaterial({ color: 0xff3038 })
    );
    blade.position.y = 0.02;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 12), silverAccentMat);
    cap.rotation.x = Math.PI / 2;
    pivot.add(blade, cap);
    car.add(pivot);
    return pivot;
  };
  const rpmNeedle = makeNeedle(DRIVER_X - 0.104);
  const speedNeedle = makeNeedle(DRIVER_X + 0.104);

  // Helper for iconic Swift circular turbine AC vents with silver outer rings
  const addCircularVent = (parent, x, y, z, rx = 0, ry = 0, radius = 0.036) => {
    const vent = new THREE.Group();
    vent.position.set(x, y, z);
    vent.rotation.set(rx, ry, 0);

    addPart(vent, new THREE.CylinderGeometry(radius, radius * 1.04, 0.035, 20), ventDarkMat, 0, 0, 0, Math.PI / 2);
    addPart(vent, new THREE.TorusGeometry(radius, 0.0055, 10, 24), silverAccentMat, 0, 0, 0.017);
    // Horizontal louver fins + center tab
    for (const ly of [-0.014, 0, 0.014]) {
      addPart(vent, new THREE.BoxGeometry(radius * 1.6, 0.004, 0.018), darkMetalMat, 0, ly, 0.01);
    }
    addPart(vent, new THREE.BoxGeometry(0.012, 0.012, 0.022), silverAccentMat, 0, 0, 0.014);
    parent.add(vent);
  };

  // Outer left & right circular AC vents
  addCircularVent(car, -0.71, 0.89, -0.33, 0, 0.14, 0.037);
  addCircularVent(car, 0.71, 0.89, -0.33, 0, -0.14, 0.037);

  // =========================================================
  // 2. Driver-Tilted Center Stack (Circular Vents, Touchscreen, Auto-AC Dials)
  // =========================================================
  const centerStack = new THREE.Group();
  centerStack.position.set(-0.02, 0.84, -0.35);
  centerStack.rotation.y = 0.08; // Angled slightly toward the RHD driver (+X)
  car.add(centerStack);

  // Piano-black center fascia + silver side trim borders
  addPart(centerStack, new THREE.BoxGeometry(0.32, 0.42, 0.22), pianoBlackMat, 0, 0, -0.06, -0.12);
  for (const sx of [-0.16, 0.16]) {
    addPart(centerStack, new THREE.BoxGeometry(0.012, 0.4, 0.02), silverAccentMat, sx, 0, 0.045, -0.12);
  }

  // Twin iconic Swift circular center AC vents at the top of the stack
  addCircularVent(centerStack, -0.062, 0.155, 0.036, -0.12, 0, 0.035);
  addCircularVent(centerStack, 0.062, 0.155, 0.036, -0.12, 0, 0.035);

  // Hazard switch triangle button between the circular vents
  addPart(centerStack, new THREE.BoxGeometry(0.026, 0.018, 0.012), redAccentMat, 0, 0.155, 0.044, -0.12);

  // SmartPlay Touchscreen Infotainment Display
  addPart(centerStack, new THREE.BoxGeometry(0.275, 0.165, 0.02), pianoBlackMat, 0, 0.025, 0.052, -0.12);
  const infotainmentScreen = addPart(
    centerStack,
    new THREE.PlaneGeometry(0.25, 0.148),
    new THREE.MeshBasicMaterial({ map: createInfotainmentTexture() }),
    0,
    0.025,
    0.063,
    -0.12
  );

  // Three circular Swift automatic climate control dials below touchscreen
  for (const kx of [-0.085, 0, 0.085]) {
    const r = kx === 0 ? 0.021 : 0.019;
    addPart(centerStack, new THREE.CylinderGeometry(r, r, 0.022, 18), darkMetalMat, kx, -0.105, 0.072, Math.PI / 2 - 0.12);
    addPart(centerStack, new THREE.TorusGeometry(r, 0.003, 8, 20), silverAccentMat, kx, -0.105, 0.082, -0.12);
  }

  // Center transmission tunnel, manual 5-speed gear shifter & handbrake
  addPart(car, new THREE.BoxGeometry(0.24, 0.22, 1.05), leatherMat, 0, 0.51, 0.08);
  addPart(car, new THREE.BoxGeometry(0.22, 0.018, 0.44), pianoBlackMat, 0, 0.625, -0.14);
  // Dual cupholders ahead of shifter
  for (const cx of [-0.048, 0.048]) {
    addPart(car, new THREE.TorusGeometry(0.032, 0.004, 8, 18), silverAccentMat, cx, 0.635, -0.28, Math.PI / 2);
  }

  // Stitched leather gear boot + chrome surround ring
  addPart(car, new THREE.TorusGeometry(0.058, 0.006, 8, 20), silverAccentMat, 0, 0.638, -0.11, Math.PI / 2);
  addPart(car, new THREE.ConeGeometry(0.055, 0.1, 14), leatherMat, 0, 0.685, -0.11);

  const shifterPivot = new THREE.Group();
  shifterPivot.position.set(0, 0.685, -0.11);
  car.add(shifterPivot);
  addPart(shifterPivot, new THREE.CylinderGeometry(0.009, 0.011, 0.155, 10), chromeMat, 0, 0.08, 0, 0.08);
  addPart(shifterPivot, new THREE.SphereGeometry(0.027, 14, 12), leatherMat, 0, 0.158, 0.01);
  addPart(shifterPivot, new THREE.CylinderGeometry(0.019, 0.021, 0.008, 14), silverAccentMat, 0, 0.18, 0.012);

  // Manual handbrake lever (slightly offset toward the RHD driver)
  addPart(car, new THREE.CylinderGeometry(0.013, 0.015, 0.23, 10), leatherMat, 0.06, 0.66, 0.12, 1.15);
  addPart(car, new THREE.CylinderGeometry(0.007, 0.007, 0.018, 8), chromeMat, 0.06, 0.708, 0.015, 1.15);

  // =========================================================
  // 3. RHD Steering Column, Indian Stalks & Maruti Flat-Bottom Wheel
  // =========================================================
  addPart(car, new THREE.CylinderGeometry(0.05, 0.06, 0.25, 14), leatherMat, DRIVER_X, 0.84, -0.31, Math.PI / 2 - 0.36);
  // Indian RHD stalks: Indicator/headlight stalk on RIGHT, wiper stalk on LEFT
  addPart(car, new THREE.CylinderGeometry(0.008, 0.01, 0.145, 8), darkMetalMat, DRIVER_X + 0.105, 0.86, -0.26, 0, 0, -1.32);
  addPart(car, new THREE.CylinderGeometry(0.008, 0.01, 0.145, 8), darkMetalMat, DRIVER_X - 0.105, 0.86, -0.26, 0, 0, 1.32);

  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(DRIVER_X, 0.86, -0.2);
  wheelGroup.rotation.x = -0.36;

  // Flat-bottom (D-cut) Swift sporty leather steering rim
  const rimPts = [];
  const rimSamples = 40;
  const rimR = 0.158;
  for (let i = 0; i < rimSamples; i++) {
    const a = (i / rimSamples) * Math.PI * 2;
    const rx = Math.cos(a) * rimR;
    let ry = Math.sin(a) * rimR;
    if (ry < -0.112) {
      ry = -0.112 + (ry + 0.112) * 0.26;
    }
    rimPts.push(new THREE.Vector3(rx, ry, 0));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
  addPart(wheelGroup, new THREE.TubeGeometry(rimCurve, 64, 0.0185, 12, true), leatherMat, 0, 0, 0);

  // Side spokes + steering-mounted audio/Bluetooth control pods
  addPart(wheelGroup, new THREE.BoxGeometry(0.285, 0.036, 0.018), dashBlackMat, 0, -0.008, -0.004);
  for (const sx of [-0.088, 0.088]) {
    addPart(wheelGroup, new THREE.BoxGeometry(0.044, 0.028, 0.022), pianoBlackMat, sx, -0.006, 0.002);
    addPart(wheelGroup, new THREE.BoxGeometry(0.034, 0.008, 0.024), silverAccentMat, sx, -0.006, 0.004);
  }

  // Sporty satin-silver V-shaped bottom spoke (Swift signature)
  addPart(wheelGroup, new THREE.BoxGeometry(0.022, 0.108, 0.016), silverAccentMat, -0.022, -0.068, -0.002, 0, 0, -0.16);
  addPart(wheelGroup, new THREE.BoxGeometry(0.022, 0.108, 0.016), silverAccentMat, 0.022, -0.068, -0.002, 0, 0, 0.16);
  addPart(wheelGroup, new THREE.BoxGeometry(0.056, 0.022, 0.018), silverAccentMat, 0, -0.115, -0.001);

  // Round Maruti-style airbag horn boss + stylized silver 'S' emblem
  addPart(wheelGroup, new THREE.CylinderGeometry(0.055, 0.06, 0.036, 20), leatherMat, 0, 0, 0.006, Math.PI / 2);
  addPart(wheelGroup, new THREE.TorusGeometry(0.048, 0.003, 8, 24), silverAccentMat, 0, 0, 0.024);
  // Stylized geometric S-bar badge
  addPart(wheelGroup, new THREE.BoxGeometry(0.024, 0.0055, 0.005), chromeMat, 0, 0.011, 0.026, 0, 0, -0.25);
  addPart(wheelGroup, new THREE.BoxGeometry(0.026, 0.0055, 0.005), chromeMat, 0, 0, 0.026, 0, 0, 0.35);
  addPart(wheelGroup, new THREE.BoxGeometry(0.024, 0.0055, 0.005), chromeMat, 0, -0.011, 0.026, 0, 0, -0.25);
  car.add(wheelGroup);

  // =========================================================
  // 4. Cabin Doors, Bolstered Seats, Rear Bench, Pillars & Mirrors
  // =========================================================
  // Compact hatchback floor pan
  addPart(car, new THREE.BoxGeometry(1.74, 0.1, 2.38), leatherMat, 0, 0.24, 0.25);

  // Left & Right doors, sculpted door cards, chrome inner handles, wing mirrors, pillars
  for (const side of [-1, 1]) {
    // Exterior door body panel + lower black sill skirt
    addPart(car, new THREE.BoxGeometry(0.11, 0.62, 1.88), paintMat, side * 0.86, 0.66, 0.22, 0, 0, 0, true);
    addPart(car, new THREE.BoxGeometry(0.12, 0.11, 1.72), pianoBlackMat, side * 0.86, 0.31, 0.18);

    // Interior door card trim, armrest, silver accent & chrome door handle
    addPart(car, new THREE.BoxGeometry(0.045, 0.56, 1.24), dashBlackMat, side * 0.79, 0.67, 0.08);
    addPart(car, new THREE.BoxGeometry(0.085, 0.075, 0.6), leatherMat, side * 0.76, 0.68, 0.08);
    addPart(car, new THREE.BoxGeometry(0.02, 0.02, 0.52), silverAccentMat, side * 0.75, 0.75, 0.02);
    addPart(car, new THREE.BoxGeometry(0.022, 0.026, 0.095), chromeMat, side * 0.75, 0.84, -0.07);
    // Exterior body-colored front door handle
    addPart(car, new THREE.BoxGeometry(0.03, 0.032, 0.12), paintMat, side * 0.92, 0.86, 0.22);

    // Body-colored exterior wing mirror + LED turn signal strip + reflective glass
    addPart(car, new THREE.BoxGeometry(0.09, 0.03, 0.05), pianoBlackMat, side * 0.86, 0.98, -0.53);
    addPart(car, new THREE.BoxGeometry(0.16, 0.1, 0.095), paintMat, side * 0.93, 1.03, -0.54, 0, side * -0.18, 0, true);
    addPart(
      car,
      new THREE.BoxGeometry(0.11, 0.012, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xfff3d1 }),
      side * 0.94,
      1.03,
      -0.59,
      0,
      side * -0.18
    );
    addPart(
      car,
      new THREE.PlaneGeometry(0.13, 0.074),
      new THREE.MeshStandardMaterial({ color: 0x3b4859, roughness: 0.08, metalness: 0.92 }),
      side * 0.93,
      1.03,
      -0.49,
      0,
      side * -0.18
    );

    // Floating-roof blacked-out A-pillars, B-pillars & rear C-pillars (with hidden rear door handle)
    addPart(car, new THREE.BoxGeometry(0.075, 0.78, 0.1), pianoBlackMat, side * 0.81, 1.29, -0.58, 0.48, 0, 0, true);
    addPart(car, new THREE.BoxGeometry(0.085, 0.82, 0.13), pianoBlackMat, side * 0.82, 1.23, 0.42, 0, 0, 0, true);
    addPart(car, new THREE.BoxGeometry(0.1, 0.74, 0.22), pianoBlackMat, side * 0.81, 1.2, 1.15, -0.34, 0, 0, true);
    // Iconic Swift C-pillar mounted rear door handle
    addPart(car, new THREE.BoxGeometry(0.025, 0.09, 0.045), darkMetalMat, side * 0.865, 1.18, 1.08, -0.34);

    // Rear quarter fenders
    addPart(car, new THREE.BoxGeometry(0.14, 0.62, 0.64), paintMat, side * 0.85, 0.68, 1.18, 0, 0, 0, true);
  }

  // Sun visors & interior day/night rearview mirror
  addPart(car, new THREE.BoxGeometry(0.34, 0.1, 0.02), dashBlackMat, DRIVER_X, 1.54, -0.32, 0.4);
  addPart(car, new THREE.BoxGeometry(0.34, 0.1, 0.02), dashBlackMat, PASSENGER_X, 1.54, -0.32, 0.4);
  addPart(car, new THREE.CylinderGeometry(0.009, 0.009, 0.1, 8), darkMetalMat, 0, 1.54, -0.43, 0.25);
  addPart(car, new THREE.BoxGeometry(0.21, 0.056, 0.028), dashBlackMat, 0, 1.48, -0.41);
  addPart(
    car,
    new THREE.PlaneGeometry(0.19, 0.044),
    new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.08, metalness: 0.95 }),
    0,
    1.48,
    -0.394
  );

  // Sporty bolstered front seats (Driver on RIGHT, Passenger on LEFT)
  for (const sx of [PASSENGER_X, DRIVER_X]) {
    // Base cushion + side thigh bolsters
    addPart(car, new THREE.BoxGeometry(0.46, 0.13, 0.52), seatFabricMat, sx, 0.45, 0.24);
    addPart(car, new THREE.BoxGeometry(0.08, 0.16, 0.5), seatBolsterMat, sx - 0.23, 0.48, 0.24, 0, 0, 0.18);
    addPart(car, new THREE.BoxGeometry(0.08, 0.16, 0.5), seatBolsterMat, sx + 0.23, 0.48, 0.24, 0, 0, -0.18);

    // Contoured backrest + side shoulder bolsters
    addPart(car, new THREE.BoxGeometry(0.44, 0.64, 0.12), seatFabricMat, sx, 0.81, 0.49, -0.16);
    addPart(car, new THREE.BoxGeometry(0.075, 0.58, 0.15), seatBolsterMat, sx - 0.22, 0.81, 0.47, -0.16, 0.22, 0);
    addPart(car, new THREE.BoxGeometry(0.075, 0.58, 0.15), seatBolsterMat, sx + 0.22, 0.81, 0.47, -0.16, -0.22, 0);

    // Chrome headrest posts + sculpted headrest
    for (const px of [-0.06, 0.06]) {
      addPart(car, new THREE.CylinderGeometry(0.007, 0.007, 0.09, 8), chromeMat, sx + px, 1.14, 0.53, -0.1);
    }
    addPart(car, new THREE.BoxGeometry(0.22, 0.18, 0.1), seatFabricMat, sx, 1.24, 0.53, -0.08);
  }

  // Rear hatchback bench seat (visible in rearview mirror / looking back)
  addPart(car, new THREE.BoxGeometry(1.38, 0.14, 0.46), seatFabricMat, 0, 0.48, 0.96);
  addPart(car, new THREE.BoxGeometry(1.38, 0.56, 0.13), seatFabricMat, 0, 0.82, 1.18, -0.18);
  for (const rx of [-0.42, 0.42]) {
    addPart(car, new THREE.BoxGeometry(0.22, 0.15, 0.09), seatFabricMat, rx, 1.15, 1.21, -0.12);
  }

  // Subtle instrument & touchscreen glow so Indian cabin details read clearly at night
  const dashGlow = new THREE.PointLight(0xffecee, 0.45, 1.6, 1.7);
  dashGlow.position.set(DRIVER_X, 1.03, -0.22);
  car.add(dashGlow);

  const screenGlow = new THREE.PointLight(0x66aaff, 0.38, 1.5, 1.6);
  screenGlow.position.set(0, 0.9, -0.12);
  car.add(screenGlow);

  // =========================================================
  // 5. Windshield Glass & RHD Animated Wipers
  // =========================================================
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1b2533,
    transparent: true,
    opacity: 0.15,
    roughness: 0.1,
    metalness: 0.18,
    depthWrite: false,
  });

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.76), glassMat);
  windshield.position.set(0, 1.29, -0.58);
  windshield.rotation.x = -0.48;
  car.add(windshield);

  // RHD wipers (parked toward left, sweeping across right-hand driver side)
  const wipers = [];
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.55 });
  for (const wx of [-0.1, 0.44]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.98, -0.74);
    pivot.rotation.x = -0.48;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.45, 0.015), wiperMat);
    arm.position.y = 0.225;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.33, 0.02), wiperMat);
    blade.position.set(-0.02, 0.34, -0.01);
    pivot.add(arm, blade);
    car.add(pivot);
    wipers.push(pivot);
  }

  // =========================================================
  // 6. Swift Compact Hatchback Exterior (Rounded Bonnet, Grille, LEDs, Sloping Rear)
  // =========================================================
  // Rounded clamshell bonnet (extruded smooth curve along car length)
  const bonnetProfile = [
    [0.72, 0.74],
    [0.74, 0.89],
    [1.35, 0.92, 1.84, 0.76], // smooth rounded Swift hood curve
    [1.92, 0.72, 1.93, 0.65], // rounded front nose lip
    [1.82, 0.64],
  ];
  const bonnetGeo = createCenteredSideExtrusion(bonnetProfile, 1.66, 0.045);
  addPart(car, bonnetGeo, paintMat, 0, 0, 0, 0, Math.PI / 2, 0, true);

  // Sculpted front fenders framing the wheel arches
  for (const side of [-1, 1]) {
    addPart(car, new THREE.BoxGeometry(0.16, 0.44, 1.06), paintMat, side * 0.82, 0.64, -1.28, 0.04, 0, 0, true);
  }

  // Body-colored front bumper (compact, rounded sporty stance)
  const frontBumperProfile = [
    [1.68, 0.31],
    [1.94, 0.32],
    [2.02, 0.46, 1.98, 0.64],
    [1.74, 0.66],
  ];
  const frontBumperGeo = createCenteredSideExtrusion(frontBumperProfile, 1.72, 0.035);
  addPart(car, frontBumperGeo, paintMat, 0, 0, 0, 0, Math.PI / 2, 0, true);

  // Subtle black lower front splitter lip
  addPart(car, new THREE.BoxGeometry(1.56, 0.055, 0.14), pianoBlackMat, 0, 0.28, -1.94);

  // Sporty Swift-inspired hexagonal honeycomb front grille + chrome accent bar
  const grilleShape = new THREE.Shape();
  grilleShape.moveTo(-0.38, 0.11);
  grilleShape.lineTo(0.38, 0.11);
  grilleShape.lineTo(0.45, -0.02);
  grilleShape.lineTo(0.35, -0.12);
  grilleShape.lineTo(-0.35, -0.12);
  grilleShape.lineTo(-0.45, -0.02);
  grilleShape.closePath();

  const grilleFrame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(grilleShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }),
    pianoBlackMat
  );
  grilleFrame.position.set(0, 0.5, -2.015);
  car.add(grilleFrame);

  addPart(
    car,
    new THREE.PlaneGeometry(0.76, 0.21),
    new THREE.MeshStandardMaterial({ map: createHoneycombGrilleTexture(), roughness: 0.6 }),
    0,
    0.5,
    -2.022,
    0,
    Math.PI
  );
  // Horizontal chrome grille slat + center badge
  addPart(car, new THREE.BoxGeometry(0.76, 0.018, 0.02), chromeMat, 0, 0.515, -2.025);
  addPart(car, new THREE.BoxGeometry(0.055, 0.055, 0.022), chromeMat, 0, 0.515, -2.028, 0, 0, Math.PI / 4);

  // Fog lamp housings on lower bumper corners
  for (const fx of [-0.66, 0.66]) {
    addPart(car, new THREE.BoxGeometry(0.18, 0.11, 0.05), pianoBlackMat, fx, 0.39, -1.98, 0, Math.sign(fx) * -0.16);
    addPart(
      car,
      new THREE.CylinderGeometry(0.032, 0.032, 0.02, 14),
      new THREE.MeshBasicMaterial({ color: 0xf4f7ff }),
      fx,
      0.39,
      -2.005,
      Math.PI / 2,
      0,
      Math.sign(fx) * 0.16
    );
  }

  // Sharp swept-back LED-style headlights with L-shaped DRL signature
  const ledWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf0f7ff });
  const drlMat = new THREE.MeshBasicMaterial({ color: 0xdcf0ff });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xe6821c });

  for (const side of [-1, 1]) {
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.63, 0.67, -1.86);
    hlGroup.rotation.y = side * -0.26;
    hlGroup.rotation.z = side * -0.1;

    // Smoked angular housing
    addPart(hlGroup, new THREE.BoxGeometry(0.32, 0.125, 0.18), pianoBlackMat, 0, 0, 0);
    // Sharp circular LED projector lens
    addPart(hlGroup, new THREE.CylinderGeometry(0.036, 0.036, 0.02, 16), ledWhiteMat, side * -0.02, 0.005, -0.092, Math.PI / 2);
    // Crisp L-shaped LED DRL strip along bottom & outer edge
    addPart(hlGroup, new THREE.BoxGeometry(0.28, 0.015, 0.014), drlMat, 0, -0.046, -0.094);
    addPart(hlGroup, new THREE.BoxGeometry(0.016, 0.095, 0.014), drlMat, side * 0.138, -0.005, -0.094);
    // Integrated amber indicator corner
    addPart(hlGroup, new THREE.BoxGeometry(0.045, 0.032, 0.015), amberMat, side * 0.11, 0.035, -0.093);

    car.add(hlGroup);
  }

  // Sloping hatchback roof & integrated rear roof spoiler
  const roofProfile = [
    [0.34, 1.56],
    [0.34, 1.63],
    [-0.3, 1.66, -1.05, 1.57],  // gentle sporty Swift roof slope
    [-1.24, 1.54],              // rear spoiler lip
    [-1.18, 1.49],
    [-0.35, 1.56],
  ];
  const roofGeo = createCenteredSideExtrusion(roofProfile, 1.64, 0.03);
  addPart(car, roofGeo, paintMat, 0, 0, 0, 0, Math.PI / 2, 0, true);
  // Subtle roof shark-fin / stubby antenna
  addPart(car, new THREE.BoxGeometry(0.022, 0.055, 0.095), pianoBlackMat, 0, 1.62, 0.88, -0.25);

  // Rear hatchback tailgate, angled rear windshield, C-shaped LED tail lights & rear bumper
  addPart(car, new THREE.BoxGeometry(1.62, 0.54, 0.16), paintMat, 0, 0.72, 1.46, 0.14, 0, 0, true);
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.56), glassMat);
  rearGlass.position.set(0, 1.24, 1.32);
  rearGlass.rotation.x = 0.46;
  rearGlass.rotation.y = Math.PI;
  car.add(rearGlass);
  // Rear hatch wiper
  addPart(car, new THREE.BoxGeometry(0.24, 0.014, 0.016), wiperMat, -0.06, 1.03, 1.44, 0, 0, 0.12);

  // Body-colored rear bumper + dark lower diffuser + reflectors
  addPart(car, new THREE.BoxGeometry(1.72, 0.28, 0.22), paintMat, 0, 0.42, 1.49, 0, 0, 0, true);
  addPart(car, new THREE.BoxGeometry(1.26, 0.08, 0.06), pianoBlackMat, 0, 0.31, 1.59);
  // Rear license plate recess
  addPart(car, new THREE.PlaneGeometry(0.36, 0.09), new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.4 }), 0, 0.46, 1.605);

  // Swift-style C-shaped LED tail lamps
  const tailRedMat = new THREE.MeshBasicMaterial({ color: 0xe61c24 });
  for (const side of [-1, 1]) {
    addPart(car, new THREE.BoxGeometry(0.28, 0.18, 0.08), pianoBlackMat, side * 0.66, 0.85, 1.46, 0, side * 0.16);
    addPart(car, new THREE.BoxGeometry(0.22, 0.025, 0.02), tailRedMat, side * 0.66, 0.91, 1.5, 0, side * 0.16);
    addPart(car, new THREE.BoxGeometry(0.22, 0.025, 0.02), tailRedMat, side * 0.66, 0.79, 1.5, 0, side * 0.16);
    addPart(car, new THREE.BoxGeometry(0.026, 0.14, 0.02), tailRedMat, side * 0.76, 0.85, 1.485, 0, side * 0.16);
  }

  // =========================================================
  // 7. Four Realistic Wheels with Machined Alloy Rims (Compact Wheelbase)
  // =========================================================
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.9 });
  const spinningWheels = [];
  const frontSteerPivots = [];
  const WHEEL_RADIUS = 0.3;

  for (const side of [-1, 1]) {
    // Front steerable wheels
    const steerPivot = new THREE.Group();
    steerPivot.position.set(side * 0.8, WHEEL_RADIUS, -1.28);
    const frontWheel = createAlloyWheel(tireMat, silverAccentMat, darkMetalMat, redAccentMat, side);
    steerPivot.add(frontWheel);
    car.add(steerPivot);
    frontSteerPivots.push(steerPivot);
    spinningWheels.push(frontWheel);

    // Rear wheels
    const rearWheel = createAlloyWheel(tireMat, silverAccentMat, darkMetalMat, redAccentMat, side);
    rearWheel.position.set(side * 0.8, WHEEL_RADIUS, 0.98);
    car.add(rearWheel);
    spinningWheels.push(rearWheel);
  }

  // =========================================================
  // 8. RHD Driver Camera & Sharp LED Soft-Shadow SpotLights
  // =========================================================
  camera.position.set(DRIVER_X, 1.29, 0.3);
  camera.lookAt(DRIVER_X, 0.97, -14);
  car.add(camera);

  const profile = getQualityProfile();
  for (const hx of [-0.63, 0.63]) {
    const headlight = new THREE.SpotLight(0xf2f7ff, 118, 68, Math.PI / 5.0, 0.52, 1.32);
    headlight.position.set(hx, 0.67, -2.02);
    // Only one primary beam casts shadows (halves headlight shadow passes per frame)
    if (profile.shadowsEnabled && (profile.carDualShadowLights || hx < 0)) {
      configureSoftShadow(headlight, {
        mapSize: 1024,
        radius: 2.5,
        bias: -0.0005,
        normalBias: 0.02,
        near: 0.5,
        far: 68,
      });
    }

    const target = new THREE.Object3D();
    target.position.set(hx * 1.1, 0.1, -28);
    car.add(target);
    headlight.target = target;
    car.add(headlight);
  }

  // Needle baseline angles (pointing down-left ~2.35 rad)
  const minNeedleAngle = 2.35;
  const maxNeedleSweep = 4.65;
  speedNeedle.rotation.z = minNeedleAngle;
  rpmNeedle.rotation.z = minNeedleAngle - 0.35;

  function update(
    dt,
    elapsed,
    { velocity, maxForward, steerInput, isAccelerating, gear = 0, rpmRatio: rpmRatioOverride = null }
  ) {
    // Rotate flat-bottom steering wheel smoothly
    const targetWheelZ = steerInput * 0.58;
    wheelGroup.rotation.z = THREE.MathUtils.lerp(
      wheelGroup.rotation.z,
      targetWheelZ,
      1 - Math.exp(-10 * dt)
    );

    // Subtle RHD driver lean/look into turns
    camera.rotation.y = THREE.MathUtils.lerp(
      camera.rotation.y,
      steerInput * 0.075,
      1 - Math.exp(-7 * dt)
    );

    // Spin all 4 alloy wheels & steer front wheels
    const wheelSpinDelta = (velocity * dt) / WHEEL_RADIUS;
    for (const w of spinningWheels) {
      w.rotation.x -= wheelSpinDelta;
    }
    const targetFrontSteerY = steerInput * 0.42;
    for (const pivot of frontSteerPivots) {
      pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, targetFrontSteerY, 1 - Math.exp(-10 * dt));
    }

    // Sweep RHD wipers smoothly across driver side
    const sweep = Math.sin(elapsed * 1.9) * 0.62 + 0.15;
    for (const wiper of wipers) {
      wiper.rotation.z = sweep;
    }

    // 5-speed + Reverse H-pattern manual gear lever throw
    const targetShiftX =
      gear === 0 ? 0 : gear < 0 ? 0.22 : gear % 2 === 1 ? -0.22 : 0.22;
    const targetShiftZ =
      gear === 0 ? 0 : gear < 0 || gear === 5 ? -0.18 : gear <= 2 ? 0.18 : 0;
    const shiftSmooth = 1 - Math.exp(-12 * dt);
    shifterPivot.rotation.x = THREE.MathUtils.lerp(shifterPivot.rotation.x, targetShiftX, shiftSmooth);
    shifterPivot.rotation.z = THREE.MathUtils.lerp(shifterPivot.rotation.z, targetShiftZ, shiftSmooth);

    // Live speedometer & tachometer needles
    const speedRatio = Math.min(1, Math.abs(velocity) / maxForward);
    const targetSpeedAngle = minNeedleAngle - speedRatio * maxNeedleSweep * 0.72;
    const rpmRatio =
      rpmRatioOverride !== null
        ? THREE.MathUtils.clamp(rpmRatioOverride, 0.08, 1)
        : Math.min(1, speedRatio * 0.78 + (isAccelerating ? 0.24 : 0.06));
    const targetRpmAngle = minNeedleAngle - rpmRatio * maxNeedleSweep * 0.8;

    const needleSmooth = 1 - Math.exp(-8 * dt);
    speedNeedle.rotation.z = THREE.MathUtils.lerp(speedNeedle.rotation.z, targetSpeedAngle, needleSmooth);
    rpmNeedle.rotation.z = THREE.MathUtils.lerp(rpmNeedle.rotation.z, targetRpmAngle, needleSmooth);
  }

  return { group: car, update, gaugeScreen, infotainmentScreen };
}
