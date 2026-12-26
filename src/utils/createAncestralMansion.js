import * as THREE from 'three';

/**
 * Scales BoxGeometry UVs proportionally to real-world meters so large walls and
 * small doorframe pieces share identical physical texture density without stretching.
 */
export function createScaledBoxGeometry(w, h, d, tileSize = 3.0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const faceDims = [
    [d, h], // +X
    [d, h], // -X
    [w, d], // +Y
    [w, d], // -Y
    [w, h], // +Z
    [w, h], // -Z
  ];

  for (let f = 0; f < 6; f++) {
    const [fw, fh] = faceDims[f];
    const su = fw / tileSize;
    const sv = fh / tileSize;
    for (let v = 0; v < 4; v++) {
      const idx = f * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Generates a seamless CanvasTexture (following Three.js RepeatWrapping + anisotropy=4)
 * from an extracted photo using toroidal edge feathering (no mirror-flip kaleidoscopes).
 */
function createSeamlessCanvasTexture(url, { size = 512, repeatX = 1, repeatY = 1, repeat = true, fallbackHex = '#2a241e' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = fallbackHex;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }

  const img = new Image();
  img.onload = () => {
    if (!repeat) {
      ctx.drawImage(img, 0, 0, size, size);
      tex.needsUpdate = true;
      return;
    }

    // Draw base image shifted by half-tile, then blend an oval-masked center patch
    // so all 4 wrap seams disappear completely without mirror symmetry.
    const half = size / 2;
    ctx.drawImage(img, -half, -half, size, size);
    ctx.drawImage(img, half, -half, size, size);
    ctx.drawImage(img, -half, half, size, size);
    ctx.drawImage(img, half, half, size, size);

    const patch = document.createElement('canvas');
    patch.width = size;
    patch.height = size;
    const pctx = patch.getContext('2d');
    pctx.drawImage(img, 0, 0, size, size);

    pctx.globalCompositeOperation = 'destination-in';
    const mask = pctx.createRadialGradient(half, half, size * 0.16, half, half, size * 0.5);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.65, 'rgba(0,0,0,0.85)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    pctx.fillStyle = mask;
    pctx.fillRect(0, 0, size, size);

    ctx.drawImage(patch, 0, 0);
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

/**
 * Generates a 512x512 staggered wood floorboard CanvasTexture from the extracted
 * mansion wood grain, with RepeatWrapping and anisotropy=4.
 */
function createStaggeredFloorCanvasTexture(woodUrl) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const drawPlanks = (img) => {
    ctx.fillStyle = '#2d1e15';
    ctx.fillRect(0, 0, size, size);

    const rows = 6;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offsetX = ((r * 137) % 300) + 40;
      if (img) {
        ctx.drawImage(img, 0, y, size, rowH);
      }
      // Subtle per-row warmth/darkness variation
      ctx.fillStyle = r % 2 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,215,175,0.04)';
      ctx.fillRect(0, y, size, rowH);

      // Horizontal seam + staggered vertical joint
      ctx.fillStyle = 'rgba(8, 5, 3, 0.78)';
      ctx.fillRect(0, y, size, 2.5);
      ctx.fillRect(offsetX, y, 2.5, rowH);
    }
  };

  drawPlanks(null);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  const img = new Image();
  img.onload = () => {
    drawPlanks(img);
    tex.needsUpdate = true;
  };
  img.src = woodUrl;
  return tex;
}

/**
 * Generates a subtle non-repetitive interior plaster CanvasTexture sampled from
 * the extracted mansion plaster tones so interior rooms look cohesive without harsh repeats.
 */
function createInteriorPlasterCanvasTexture(plasterUrl) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const drawMottled = (img) => {
    ctx.fillStyle = '#4e4842';
    ctx.fillRect(0, 0, size, size);

    if (img) {
      // Seamless toroidal blend (no hard horizontal/vertical edge seam)
      const half = size / 2;
      ctx.drawImage(img, -half, -half, size, size);
      ctx.drawImage(img, half, -half, size, size);
      ctx.drawImage(img, -half, half, size, size);
      ctx.drawImage(img, half, half, size, size);

      const patch = document.createElement('canvas');
      patch.width = size;
      patch.height = size;
      const pctx = patch.getContext('2d');
      pctx.drawImage(img, 0, 0, size, size);
      pctx.globalCompositeOperation = 'destination-in';
      const mask = pctx.createRadialGradient(half, half, size * 0.14, half, half, size * 0.5);
      mask.addColorStop(0, 'rgba(0,0,0,1)');
      mask.addColorStop(0.6, 'rgba(0,0,0,0.8)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
      pctx.fillStyle = mask;
      pctx.fillRect(0, 0, size, size);
      ctx.drawImage(patch, 0, 0);
    }

    // Subtle tile-wrapped damp grime so no stain clips at tile boundaries
    for (let i = 0; i < 18; i++) {
      const x = (i * 197) % size;
      const y = (i * 131) % size;
      const r = 36 + (i % 5) * 16;
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const cx = x + ox;
          const cy = y + oy;
          if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
          const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
          g.addColorStop(0, i % 2 === 0 ? 'rgba(18, 15, 13, 0.2)' : 'rgba(110, 102, 92, 0.12)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        }
      }
    }
  };

  drawMottled(null);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;

  const img = new Image();
  img.onload = () => {
    drawMottled(img);
    tex.needsUpdate = true;
  };
  img.src = plasterUrl;
  return tex;
}

/**
 * Builds a 4-sided sloped hip roof / skirt between outer (ox, oz, yLow)
 * and inner (ix, iz, yHigh) rectangles with upright tile UV mapping.
 */
function createHippedRoofGeometry(ox, oz, yLow, ix, iz, yHigh, tileScale = 0.25) {
  const positions = [];
  const uvs = [];

  const pushQuad = (a, b, c, d, widthSpan, slopeSpan) => {
    const uMax = widthSpan * tileScale;
    const vMax = slopeSpan * tileScale;
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uvs.push(0, 0, uMax, 0, uMax, vMax, 0, 0, uMax, vMax, 0, vMax);
  };

  const FL = [-ox, yLow, oz];
  const FR = [ox, yLow, oz];
  const BR = [ox, yLow, -oz];
  const BL = [-ox, yLow, -oz];

  const fl = [-ix, yHigh, iz];
  const fr = [ix, yHigh, iz];
  const br = [ix, yHigh, -iz];
  const bl = [-ix, yHigh, -iz];

  const slopeFrontBack = Math.hypot(oz - iz, yHigh - yLow);
  const slopeSides = Math.hypot(ox - ix, yHigh - yLow);

  pushQuad(FL, FR, fr, fl, ox * 2, slopeFrontBack);
  pushQuad(FR, BR, br, fr, oz * 2, slopeSides);
  pushQuad(BR, BL, bl, br, ox * 2, slopeFrontBack);
  pushQuad(BL, FL, fl, bl, oz * 2, slopeSides);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the 3-tier ancestral mansion exterior matching the reference images
 * using ONLY the textures extracted from the uploaded mansion photographs.
 * Centered at (0, 0, -9) so front wall sits at z = 0 and back wall at z = -18.
 */
export function createAncestralMansion({ includeInteriorShell = true } = {}) {
  const root = new THREE.Group();
  root.position.set(0, 0, -9);

  // Seamless CanvasTextures (RepeatWrapping + anisotropy=4) built from the 6 extracted images
  const roofTex = createSeamlessCanvasTexture('/textures/mansion_roof_tiles.jpg', { size: 512, fallbackHex: '#5c3124' });
  const wallTex = createSeamlessCanvasTexture('/textures/mansion_wall_plaster.jpg', { size: 512, fallbackHex: '#595148' });
  const interiorWallTex = createInteriorPlasterCanvasTexture('/textures/mansion_wall_plaster.jpg');
  const floorTex = createStaggeredFloorCanvasTexture('/textures/mansion_wood.jpg');
  const plinthTex = createSeamlessCanvasTexture('/textures/mansion_stone_plinth.jpg', { size: 512, fallbackHex: '#48433c' });
  const woodTex = createSeamlessCanvasTexture('/textures/mansion_wood.jpg', { size: 256, fallbackHex: '#2f2017' });
  const windowTex = createSeamlessCanvasTexture('/textures/mansion_window.jpg', { size: 256, repeat: false, fallbackHex: '#1d1612' });
  const doorTex = createSeamlessCanvasTexture('/textures/mansion_door.jpg', { size: 512, repeat: false, fallbackHex: '#281d16' });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: roofTex,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wallTex,
    roughness: 0.92,
  });
  const interiorWallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: interiorWallTex,
    roughness: 0.92,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorTex,
    roughness: 0.86,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plinthTex,
    roughness: 0.94,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodTex,
    roughness: 0.8,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: windowTex,
    roughness: 0.72,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: doorTex,
    roughness: 0.76,
  });

  const addBox = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
    const tileScale = mat === plinthMat ? 4.0 : mat === woodMat ? 1.8 : 3.2;
    const mesh = new THREE.Mesh(createScaledBoxGeometry(w, h, d, tileScale), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  const addWindow = (x, y, z, rotY = 0, w = 1.45, h = 1.55) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.12), woodMat);
    frame.castShadow = true;
    frame.receiveShadow = true;

    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), windowMat);
    pane.position.z = 0.065;
    pane.receiveShadow = true;

    group.add(frame, pane);
    root.add(group);
    return group;
  };

  const addRoofMesh = (ox, oz, yLow, ix, iz, yHigh, tileScale = 0.22) => {
    const mesh = new THREE.Mesh(
      createHippedRoofGeometry(ox, oz, yLow, ix, iz, yHigh, tileScale),
      roofMat
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  // =========================================================
  // 1. Stone Plinth Base & Front Stone Steps (Front at z = +11.6 local -> +2.6 world)
  // =========================================================
  // Raised plinth deck around the footprint (when interior is playable, keep the interior footprint open down to y = 0)
  if (!includeInteriorShell) {
    addBox(22.8, 0.7, 23.2, 0, 0.35, 0, plinthMat);
  } else {
    addBox(22.8, 0.7, 2.55, 0, 0.35, 10.325, plinthMat);  // Front porch plinth (world z: +0.05..+2.6)
    addBox(22.8, 0.7, 2.8, 0, 0.35, -10.2, plinthMat);   // Back veranda plinth (world z: -20.6..-17.8)
    addBox(2.8, 0.7, 17.85, -10.0, 0.35, 0.125, plinthMat); // West veranda plinth (world x: -11.4..-8.6)
    addBox(2.8, 0.7, 17.85, 10.0, 0.35, 0.125, plinthMat);  // East veranda plinth (world x: +8.6..+11.4)
  }

  // 4 stepped stone porch stairs centered at front entrance (local z = 11.6..13.5)
  for (let s = 0; s < 4; s++) {
    const stepH = 0.175;
    const stepY = stepH * (3.5 - s) - stepH * 0.5 + 0.087;
    const stepZ = 11.8 + s * 0.45;
    addBox(3.8, stepH, 0.5, 0, stepY, stepZ, plinthMat);
  }
  // Cheek walls flanking the stone steps
  addBox(0.32, 0.58, 1.85, -2.05, 0.29, 12.55, plinthMat);
  addBox(0.32, 0.58, 1.85, 2.05, 0.29, 12.55, plinthMat);

  // =========================================================
  // 2. Wrap-Around Veranda Columns & Wooden Balustrades
  // =========================================================
  const addVerandaPillar = (x, z) => {
    // Stone plinth foot + tapered turned wood column + wooden capital
    addBox(0.34, 0.24, 0.34, x, 0.82, z, plinthMat);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 2.38, 10), woodMat);
    col.position.set(x, 2.12, z);
    col.castShadow = true;
    col.receiveShadow = true;
    root.add(col);
    addBox(0.36, 0.14, 0.36, x, 3.35, z, woodMat);
  };

  const addBalustrade = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;

    const railGroup = new THREE.Group();
    railGroup.position.set(mx, 0.7, mz);
    railGroup.rotation.y = angle;

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, len), woodMat);
    topRail.position.y = 0.82;
    topRail.castShadow = true;
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, len), woodMat);
    botRail.position.y = 0.12;
    botRail.castShadow = true;
    railGroup.add(topRail, botRail);

    const balusterCount = Math.max(2, Math.floor(len / 0.28));
    const balGeo = new THREE.BoxGeometry(0.045, 0.64, 0.045);
    for (let i = 1; i < balusterCount; i++) {
      const bz = -len / 2 + (i / balusterCount) * len;
      const bal = new THREE.Mesh(balGeo, woodMat);
      bal.position.set(0, 0.47, bz);
      bal.castShadow = true;
      railGroup.add(bal);
    }
    root.add(railGroup);
  };

  // Front columns (leaving central entrance x: -2.0..2.0 open)
  const frontColsX = [-11.0, -7.8, -4.8, -2.1, 2.1, 4.8, 7.8, 11.0];
  for (const px of frontColsX) {
    addVerandaPillar(px, 11.2);
  }
  addBalustrade(-11.0, 11.2, -2.1, 11.2);
  addBalustrade(2.1, 11.2, 11.0, 11.2);

  // Back columns & balustrade
  for (const px of [-11.0, -7.4, -3.7, 0, 3.7, 7.4, 11.0]) {
    addVerandaPillar(px, -11.2);
  }
  addBalustrade(-11.0, -11.2, 11.0, -11.2);

  // Side columns & balustrades
  for (const pz of [-7.5, -3.8, 0, 3.8, 7.5]) {
    addVerandaPillar(-11.0, pz);
    addVerandaPillar(11.0, pz);
  }
  addBalustrade(-11.0, -11.2, -11.0, 11.2);
  addBalustrade(11.0, -11.2, 11.0, 11.2);

  // Ground Floor Veranda Hipped Clay Tile Roof (overhangs to +-12.3, +-12.3)
  addRoofMesh(12.3, 12.3, 3.35, 9.0, 9.0, 4.45, 0.24);
  // Decorative wooden fascia beams along veranda eaves
  addBox(24.4, 0.16, 0.12, 0, 3.32, 11.35, woodMat);
  addBox(24.4, 0.16, 0.12, 0, 3.32, -11.35, woodMat);
  addBox(0.12, 0.16, 22.8, -11.15, 3.32, 0, woodMat);
  addBox(0.12, 0.16, 22.8, 11.15, 3.32, 0, woodMat);

  // Front Entrance Projecting Gable Canopy (over stone steps)
  addBox(4.6, 0.16, 0.14, 0, 3.45, 12.45, woodMat);
  addBox(2.8, 0.14, 1.8, -1.25, 3.82, 11.8, roofMat, 0, 0, 0.34);
  addBox(2.8, 0.14, 1.8, 1.25, 3.82, 11.8, roofMat, 0, 0, -0.34);

  // =========================================================
  // 3. Ground Floor Walls, Windows & Carved Front Door (local z = +9 -> world z = 0)
  // =========================================================
  if (!includeInteriorShell) {
    // Solid exterior shell when used as distant vista in CarDriveScene
    addBox(18.1, 4.0, 18.5, 0, 2.35, 0.1, wallMat);
  }
  // Carved front door mesh (flush on outer face of front wall)
  const frontDoorMesh = addBox(2.75, 3.0, 0.28, 0, 2.15, 9.24, doorMat);

  // Ground Floor barred windows (placed flush outside the 0.5m perimeter walls)
  for (const wx of [-5.2, 5.2]) {
    addWindow(wx, 2.35, 9.31, 0, 1.7, 1.6);
    addWindow(wx, 2.35, -9.11, Math.PI, 1.7, 1.6);
  }
  for (const wz of [-5.2, 0, 5.2]) {
    addWindow(-9.11, 2.35, wz, -Math.PI / 2, 1.65, 1.55);
    addWindow(9.11, 2.35, wz, Math.PI / 2, 1.65, 1.55);
  }

  // =========================================================
  // 4. 1st Floor (Middle Tier) + Eave Corbels + Sloped Roof Skirt
  // =========================================================
  if (!includeInteriorShell) {
    addBox(18.1, 4.0, 18.5, 0, 6.2, 0.1, wallMat);
  }
  // 1st floor exterior decorative windows (3 on front, 3 on sides)
  for (const wx of [-5.2, 0, 5.2]) {
    addWindow(wx, 6.05, 9.31, 0, wx === 0 ? 2.1 : 1.5, 1.65);
    addWindow(wx, 6.05, -9.11, Math.PI, 1.5, 1.65);
  }
  for (const wz of [-5.2, 0, 5.2]) {
    addWindow(-9.11, 6.05, wz, -Math.PI / 2, 1.55, 1.55);
    addWindow(9.11, 6.05, wz, Math.PI / 2, 1.55, 1.55);
  }

  // Wooden corbel brackets supporting 1st-floor roof overhang
  for (const cx of [-7.5, -3.5, 0, 3.5, 7.5]) {
    addBox(0.18, 0.52, 0.65, cx, 7.45, 9.5, woodMat, 0.28);
    addBox(0.18, 0.52, 0.65, cx, 7.45, -9.3, woodMat, -0.28);
  }
  for (const cz of [-6.0, 0, 6.0]) {
    addBox(0.65, 0.52, 0.18, -9.3, 7.45, cz, woodMat, 0, 0, -0.28);
    addBox(0.65, 0.52, 0.18, 9.3, 7.45, cz, woodMat, 0, 0, 0.28);
  }

  // 1st-floor middle hipped roof skirt + small central gable over middle window
  const midRoofMesh = addRoofMesh(10.5, 10.5, 7.55, 8.7, 8.7, 8.65, 0.25);
  addBox(2.5, 0.12, 1.6, -1.0, 8.35, 9.7, roofMat, 0, 0, 0.36);
  addBox(2.5, 0.12, 1.6, 1.0, 8.35, 9.7, roofMat, 0, 0, -0.36);

  // =========================================================
  // 5. 2nd Floor (Top Tier) + Crowning Hipped Clay Tile Roof
  // =========================================================
  if (!includeInteriorShell) {
    addBox(18.1, 3.5, 18.5, 0, 9.8, 0.1, wallMat);
  }
  // Top-floor smaller barred windows
  for (const wx of [-4.6, 4.6]) {
    addWindow(wx, 10.1, 9.31, 0, 1.45, 1.15);
    addWindow(wx, 10.1, -9.11, Math.PI, 1.45, 1.15);
  }
  let eastTopDoorWindow = null;
  for (const wz of [-4.8, 4.8]) {
    addWindow(-9.11, 10.1, wz, -Math.PI / 2, 1.45, 1.15);
    const ew = addWindow(9.11, 10.1, wz, Math.PI / 2, 1.45, 1.15);
    if (wz > 0) eastTopDoorWindow = ew;
  }

  // Top crowning hipped clay-tile roof (with horizontal wooden ridge beam)
  addRoofMesh(9.9, 9.9, 11.4, 4.2, 0.05, 14.9, 0.24);
  addBox(8.6, 0.18, 0.22, 0, 14.94, 0, woodMat);

  return {
    group: root,
    frontDoorMesh,
    danceRoomObstructions: [midRoofMesh, eastTopDoorWindow].filter(Boolean),
    materials: {
      wallMat,
      interiorWallMat,
      floorMat,
      roofMat,
      plinthMat,
      woodMat,
      windowMat,
      doorMat,
    },
  };
}
