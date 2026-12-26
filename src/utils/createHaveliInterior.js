import * as THREE from 'three';
import { createScaledBoxGeometry } from './createAncestralMansion.js';
import { getQualityProfile } from './gameSettings.js';
import {
  createAthangudiFloorTextures,
  createBasementStoneTextures,
  createHaveliFloorTextures,
  createHaveliPlasterTextures,
  createHaveliWainscotTextures,
  createOrnateRugTexture,
  createRustTexture,
  createWoodTexture,
} from './proceduralTextures.js';

/**
 * Builds the detailed multi-story haunted Haveli interior (Ground Grand Hall,
 * Basement Laterite Vault, 1st Floor Chambers & Gallery, 2nd Floor Attic Corridor
 * & Nagavalli's Locked Shrine Door) while registering matching colliders and triggers.
 */
export function createHaveliInterior({
  scene,
  colliders,
  floorZones,
  ramps,
  candles,
  batteryPickups,
}) {
  const profile = getQualityProfile();
  const plasterMaps = createHaveliPlasterTextures();
  const floorMaps = createHaveliFloorTextures();
  const athangudiMaps = createAthangudiFloorTextures();
  const wainscotMaps = createHaveliWainscotTextures();
  const stoneMaps = createBasementStoneTextures();
  const rugMap = createOrnateRugTexture();
  const woodTex = createWoodTexture(2, 2, '#382214');
  const doorWoodTex = createWoodTexture(1, 2, '#5c221d');
  const rustTex = createRustTexture(2, 1);

  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plasterMaps.map,
    bumpMap: plasterMaps.bumpMap,
    bumpScale: 0.024,
    roughnessMap: plasterMaps.roughnessMap,
    roughness: 0.94,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorMaps.map,
    bumpMap: floorMaps.bumpMap,
    bumpScale: 0.032,
    roughnessMap: floorMaps.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
  });

  const athangudiFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: athangudiMaps.map,
    bumpMap: athangudiMaps.bumpMap,
    bumpScale: 0.032,
    roughnessMap: athangudiMaps.roughnessMap,
    roughness: 0.88,
    metalness: 0.03,
  });

  const wainscotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wainscotMaps.map,
    bumpMap: wainscotMaps.bumpMap,
    bumpScale: 0.032,
    roughnessMap: wainscotMaps.roughnessMap,
    roughness: 0.78,
  });

  const teakMat = new THREE.MeshStandardMaterial({
    color: 0xc2b2a3,
    map: woodTex,
    roughness: 0.78,
    metalness: 0.05,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneMaps.map,
    bumpMap: stoneMaps.bumpMap,
    bumpScale: 0.045,
    roughnessMap: stoneMaps.roughnessMap,
    roughness: 0.92,
  });

  const rugMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rugMap,
    roughness: 0.95,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xa6813a,
    metalness: 0.8,
    roughness: 0.34,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x202226,
    metalness: 0.75,
    roughness: 0.48,
  });

  const rustMat = new THREE.MeshStandardMaterial({
    color: 0xdec0b4,
    map: rustTex,
    roughness: 0.82,
    metalness: 0.45,
  });

  const getTileScale = (mat) => {
    if (mat === floorMat || mat === athangudiFloorMat) return 2.8;
    if (mat === wainscotMat) return 2.4;
    if (mat === stoneMat) return 2.6;
    if (mat === plasterMat) return 3.2;
    if (mat === teakMat) return 1.8;
    return 2.6;
  };

  const addBox = (w, h, d, x, y, z, mat, solid = false, castShadow = true) => {
    const mesh = new THREE.Mesh(createScaledBoxGeometry(w, h, d, getTileScale(mat)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = profile.shadowsEnabled && castShadow;
    mesh.receiveShadow = profile.shadowsEnabled;
    scene.add(mesh);
    if (solid) {
      colliders.push({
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

  /**
   * Builds a composite haveli wall with timber skirting, coffered wainscot dado,
   * chair rail, aged lime-wash plaster upper wall, and ceiling cornice beam.
   */
  const addWainscotedWall = (w, h, d, x, yFloor, z, axis = 'z', solid = true) => {
    const dadoH = Math.min(1.15, h * 0.34);
    const upperH = Math.max(0.4, h - dadoH);
    const trimProj = 0.04;
    const isAlongX = axis === 'z'; // Wall face spans along X (normal Z)

    // Lower carved teak wainscot dado
    addBox(w, dadoH, d, x, yFloor + dadoH / 2, z, wainscotMat, false);

    // Projecting dado cap rail & top cornice molding
    addBox(
      w + (isAlongX ? 0 : trimProj),
      0.08,
      d + (isAlongX ? trimProj : 0),
      x,
      yFloor + dadoH,
      z,
      teakMat,
      false,
      false
    );
    addBox(
      w + (isAlongX ? 0 : trimProj),
      0.16,
      d + (isAlongX ? trimProj : 0),
      x,
      yFloor + h - 0.08,
      z,
      teakMat,
      false,
      false
    );

    // Upper lime-wash plaster wall
    addBox(w, upperH, d, x, yFloor + dadoH + upperH / 2, z, plasterMat, false);

    if (solid) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: yFloor,
        maxY: yFloor + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
  };

  const addDoorFrame = (cx, yFloor, cz, rotY = 0, width = 1.55, height = 3.05) => {
    const g = new THREE.Group();
    g.position.set(cx, yFloor, cz);
    g.rotation.y = rotY;

    const addPart = (w, h, d, lx, ly, lz, mat = teakMat) => {
      const m = new THREE.Mesh(createScaledBoxGeometry(w, h, d, 1.5), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    };

    const halfW = width / 2;
    addPart(0.16, height, 0.34, -halfW - 0.05, height / 2, 0);
    addPart(0.16, height, 0.34, halfW + 0.05, height / 2, 0);
    addPart(width + 0.42, 0.22, 0.38, 0, height + 0.08, 0);
    // Decorative teak corbel brackets flanking lintel
    addPart(0.12, 0.28, 0.36, -halfW + 0.08, height - 0.14, 0, brassMat);
    addPart(0.12, 0.28, 0.36, halfW - 0.08, height - 0.14, 0, brassMat);
    scene.add(g);
  };

  const addHaveliPillar = (x, yFloor, z, height = 3.85) => {
    // Stepped stone plinth base
    addBox(0.76, 0.26, 0.76, x, yFloor + 0.13, z, stoneMat, false);
    addBox(0.62, 0.16, 0.62, x, yFloor + 0.34, z, stoneMat, false);
    // Lower teak pedestal block
    addBox(0.46, 0.65, 0.46, x, yFloor + 0.74, z, teakMat, false);

    // Octagonal carved teak column shaft
    const shaftH = height - 1.48;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, shaftH, 8), teakMat);
    shaft.position.set(x, yFloor + 1.06 + shaftH / 2, z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    scene.add(shaft);

    // Brass collar ring & stepped ceiling capital
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 12), brassMat);
    ring.position.set(x, yFloor + 1.08, z);
    scene.add(ring);

    addBox(0.68, 0.18, 0.68, x, yFloor + height - 0.34, z, teakMat, false);
    addBox(0.95, 0.18, 0.34, x, yFloor + height - 0.16, z, teakMat, false);
    addBox(0.34, 0.18, 0.95, x, yFloor + height - 0.16, z, teakMat, false);

    colliders.push({
      minX: x - 0.38,
      maxX: x + 0.38,
      minY: yFloor,
      maxY: yFloor + height,
      minZ: z - 0.38,
      maxZ: z + 0.38,
    });
  };

  const addCeilingWithRafters = ({ x, y, z, w, d, beamCount = 5, axis = 'x' }) => {
    addBox(w, 0.14, d, x, y + 0.07, z, teakMat, false, false);
    for (let i = 0; i < beamCount; i++) {
      const frac = beamCount === 1 ? 0.5 : i / (beamCount - 1);
      if (axis === 'x') {
        const bz = z - d / 2 + 0.45 + frac * (d - 0.9);
        addBox(w - 0.2, 0.26, 0.24, x, y - 0.12, bz, teakMat, false, false);
      } else {
        const bx = x - w / 2 + 0.45 + frac * (w - 0.9);
        addBox(0.24, 0.26, d - 0.2, bx, y - 0.12, z, teakMat, false, false);
      }
    }
  };

  const addSteppedStaircase = ({ centerX, width, startZ, endZ, startY, endY, stepMat = teakMat }) => {
    const steps = 14;
    const dz = endZ - startZ;
    const dy = endY - startY;
    const stepDepth = Math.abs(dz) / steps;
    const stepRise = Math.abs(dy) / steps;

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const sz = startZ + dz * t;
      const sy = startY + dy * t;
      addBox(width - 0.12, stepRise + 0.06, stepDepth + 0.08, centerX, sy - 0.03, sz, stepMat, false);
    }

    // Sloped stringer rails & handrails on both sides
    const length = Math.hypot(dz, dy);
    const slope = Math.atan2(dy, Math.abs(dz));
    const tiltX = dz < 0 ? slope : -slope;
    const midY = (startY + endY) / 2;
    const midZ = (startZ + endZ) / 2;

    for (const side of [-1, 1]) {
      const rx = centerX + side * (width / 2 - 0.14);
      const stringer = new THREE.Mesh(createScaledBoxGeometry(0.1, 0.22, length, 1.5), teakMat);
      stringer.position.set(rx, midY - 0.05, midZ);
      stringer.rotation.x = tiltX;
      stringer.castShadow = true;
      stringer.receiveShadow = true;
      scene.add(stringer);

      const handrail = new THREE.Mesh(createScaledBoxGeometry(0.09, 0.08, length + 0.2, 1.5), teakMat);
      handrail.position.set(rx, midY + 0.92, midZ);
      handrail.rotation.x = tiltX;
      handrail.castShadow = true;
      scene.add(handrail);

      // Vertical balusters & end newel posts
      for (let b = 0; b <= 6; b++) {
        const bf = b / 6;
        const bz = startZ + dz * bf;
        const by = startY + dy * bf;
        const isEnd = b === 0 || b === 6;
        const bw = isEnd ? 0.12 : 0.05;
        const post = new THREE.Mesh(createScaledBoxGeometry(bw, 0.95, bw, 1.2), teakMat);
        post.position.set(rx, by + 0.46, bz);
        post.castShadow = true;
        scene.add(post);
        if (isEnd) {
          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), brassMat);
          finial.position.set(rx, by + 0.98, bz);
          scene.add(finial);
        }
      }
    }

    ramps.push({
      minX: centerX - width / 2 - 0.25,
      maxX: centerX + width / 2 + 0.25,
      minZ: Math.min(startZ, endZ),
      maxZ: Math.max(startZ, endZ),
      startZ,
      endZ,
      startY,
      endY,
    });
  };

  const candleHolderGeo = new THREE.CylinderGeometry(0.06, 0.085, 0.05, 8);
  const candleWaxGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.18, 7);
  const candleWaxMat = new THREE.MeshStandardMaterial({ color: 0xded2bc, roughness: 0.7 });
  const candleFlameGeo = new THREE.SphereGeometry(0.024, 6, 6);
  const candleFlameMat = new THREE.MeshBasicMaterial({ color: 0xffaa44 });

  const addCandle = (x, y, z, { primary = false } = {}) => {
    const holder = new THREE.Mesh(candleHolderGeo, brassMat);
    holder.position.set(x, y + 0.025, z);
    scene.add(holder);

    const wax = new THREE.Mesh(candleWaxGeo, candleWaxMat);
    wax.position.set(x, y + 0.13, z);
    scene.add(wax);

    const flame = new THREE.Mesh(candleFlameGeo, candleFlameMat);
    flame.position.set(x, y + 0.245, z);
    scene.add(flame);

    // Candles use non-shadow PointLights (eliminating 6 cube-map shadow passes per candle!)
    // and secondary decorative candles skip dynamic PointLights entirely in Low/CPU mode.
    if (!primary && !profile.secondaryCandleLights) return;

    const light = new THREE.PointLight(0xff8e3c, 2.8, 8.0, 1.75);
    light.position.set(x, y + 0.34, z);
    scene.add(light);

    candles.push({
      light,
      flame,
      baseIntensity: 2.8,
      phase: Math.random() * Math.PI * 2,
    });
  };

  const loadCroppedPortraitMaterial = (url, { cropTop = 0, aspect = 1 } = {}) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.round(512 / aspect);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#140c09';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const img = new Image();
    img.onload = () => {
      const sy = Math.floor(img.height * cropTop);
      const sh = Math.max(1, img.height - sy);
      ctx.drawImage(img, 0, sy, img.width, sh, 0, 0, canvas.width, canvas.height);
      tex.needsUpdate = true;
    };
    img.src = url;

    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.04 });
  };

  const portraitPresets = {
    stare: {
      w: 1.44,
      h: 1.14,
      mat: loadCroppedPortraitMaterial('/textures/nagavalli_portrait_stare.jpg', { aspect: 612 / 485 }),
    },
    mudra: {
      w: 1.12,
      h: 1.11,
      mat: loadCroppedPortraitMaterial('/textures/nagavalli_portrait_mudra.jpg', { aspect: 557 / 552 }),
    },
    standing: {
      w: 0.78,
      h: 1.36,
      mat: loadCroppedPortraitMaterial('/textures/nagavalli_portrait_standing.png', {
        cropTop: 0.075,
        aspect: 186 / (350 * 0.925),
      }),
    },
  };

  const addPortrait = (x, y, z, rotY, variant = 'mudra', scale = 1.0, targetGroup = scene) => {
    const preset = portraitPresets[variant] || portraitPresets.mudra;
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;
    group.scale.setScalar(scale);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(preset.w + 0.24, preset.h + 0.24, 0.08), brassMat);
    frame.castShadow = true;
    const innerRim = new THREE.Mesh(new THREE.BoxGeometry(preset.w + 0.1, preset.h + 0.1, 0.09), teakMat);
    const canvasMesh = new THREE.Mesh(new THREE.PlaneGeometry(preset.w, preset.h), preset.mat);
    canvasMesh.position.z = 0.05;
    group.add(frame, innerRim, canvasMesh);
    targetGroup.add(group);
  };

  const addBatteryPickup = (x, y, z) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10),
      new THREE.MeshStandardMaterial({
        color: 0xd4a359,
        emissive: 0x3b2606,
        emissiveIntensity: 0.7,
        metalness: 0.65,
        roughness: 0.35,
      })
    );
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10),
      new THREE.MeshStandardMaterial({ color: 0xc2c6cf, metalness: 0.8, roughness: 0.3 })
    );
    cap.position.y = 0.09;
    group.add(cell, cap);
    scene.add(group);

    batteryPickups.push({
      mesh: group,
      pos: new THREE.Vector3(x, y, z),
      baseY: y,
      collected: false,
    });
  };

  const addArmchair = (cx, yFloor, cz, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(cx, yFloor, cz);
    g.rotation.y = rotY;
    const part = (w, h, d, lx, ly, lz, mat = teakMat) => {
      const m = new THREE.Mesh(createScaledBoxGeometry(w, h, d, 1.4), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    };
    part(0.72, 0.1, 0.66, 0, 0.42, 0, rugMat); // Cushion
    part(0.76, 0.1, 0.7, 0, 0.34, 0); // Frame
    part(0.76, 0.68, 0.1, 0, 0.74, -0.3); // High carved back
    part(0.09, 0.24, 0.64, -0.34, 0.56, 0); // Arm L
    part(0.09, 0.24, 0.64, 0.34, 0.56, 0); // Arm R
    for (const lx of [-0.32, 0.32]) {
      for (const lz of [-0.28, 0.28]) {
        part(0.08, 0.34, 0.08, lx, 0.17, lz);
      }
    }
    scene.add(g);
  };

  // =====================================================
  // Interior Plaster & Wainscot Lining over Perimeter Shell (replaces ugly exterior repeat inside)
  // =====================================================
  // Back Wall (z = -17.48) across Ground, 1st & 2nd floor
  addWainscotedWall(17.1, 3.85, 0.08, 0, 0, -17.48, 'z', false);
  addWainscotedWall(17.1, 3.85, 0.08, 0, 4.0, -17.48, 'z', false);

  // West Wall (x = -8.52) & East Wall (x = +8.52) across Ground & 1st floor
  addWainscotedWall(0.08, 3.85, 17.5, -8.52, 0, -8.8, 'x', false);
  addWainscotedWall(0.08, 3.85, 17.5, 8.52, 0, -8.8, 'x', false);
  addWainscotedWall(0.08, 3.85, 17.5, -8.52, 4.0, -8.8, 'x', false);
  addWainscotedWall(0.08, 3.85, 17.5, 8.52, 4.0, -8.8, 'x', false);

  // Front Wall interior lining (z = -0.28) leaving front doorway open [-1.45..1.45]
  addWainscotedWall(7.1, 3.85, 0.08, -5.0, 0, -0.28, 'z', false);
  addWainscotedWall(7.1, 3.85, 0.08, 5.0, 0, -0.28, 'z', false);
  addWainscotedWall(7.1, 3.85, 0.08, -5.0, 4.0, -0.28, 'z', false);
  addWainscotedWall(7.1, 3.85, 0.08, 5.0, 4.0, -0.28, 'z', false);
  addWainscotedWall(3.0, 3.85, 0.08, 0, 4.0, -0.28, 'z', false);
  addDoorFrame(0, 0, -0.26, 0, 2.75, 3.55);

  // =====================================================
  // Ground Floor (y = 0) — The Grand Foyer & Haveli Hall
  // =====================================================
  floorZones.push({ minX: -4.85, maxX: 4.85, minZ: -17.3, maxZ: -1.05, y: 0 });
  floorZones.push({ minX: -8.5, maxX: 8.5, minZ: -4.05, maxZ: -1.05, y: 0 });
  floorZones.push({ minX: -8.5, maxX: 8.5, minZ: -17.3, maxZ: -11.95, y: 0 });

  addBox(13.8, 0.2, 17.5, 1.9, -0.1, -8.9, athangudiFloorMat, false, false);
  addBox(3.6, 0.2, 4.0, -6.8, -0.1, -2.0, athangudiFloorMat, false, false);
  addBox(3.6, 0.2, 5.6, -6.8, -0.1, -14.8, athangudiFloorMat, false, false);

  // 4 Carved Teak Haveli Columns with Stone Plinths
  addHaveliPillar(-2.65, 0, -5.2, 3.88);
  addHaveliPillar(2.65, 0, -5.2, 3.88);
  addHaveliPillar(-2.65, 0, -10.5, 3.88);
  addHaveliPillar(2.65, 0, -10.5, 3.88);

  // Ground Hall Exposed Timber Ceiling Beams (leaving West & East stairwell holes open)
  addCeilingWithRafters({ x: 0, y: 3.82, z: -6.4, w: 9.6, d: 12.2, beamCount: 5, axis: 'x' });
  addCeilingWithRafters({ x: 0, y: 3.82, z: -14.8, w: 17.1, d: 5.4, beamCount: 3, axis: 'x' });

  // Hanging Wrought-Iron Chandelier over Center Hall
  const chandGroup = new THREE.Group();
  chandGroup.position.set(0, 3.72, -7.8);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6), ironMat);
  chain.position.y = -0.42;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 18), ironMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.84;
  chandGroup.add(chain, ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.06, 8), brassMat);
    cup.position.set(Math.cos(a) * 0.62, -0.8, Math.sin(a) * 0.62);
    const deadWax = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.14, 6), teakMat);
    deadWax.position.set(Math.cos(a) * 0.62, -0.71, Math.sin(a) * 0.62);
    chandGroup.add(cup, deadWax);
  }
  scene.add(chandGroup);

  // Ornate Crimson-and-Gold Persian Runner & Console Altar Table
  addBox(2.5, 0.022, 12.6, 0, 0.011, -8.5, rugMat, false, false);
  // Carved altar table (legs + lower shelf + tabletop)
  addBox(1.75, 0.08, 0.92, 0, 0.82, -10.5, teakMat, true);
  addBox(1.45, 0.05, 0.7, 0, 0.24, -10.5, teakMat, false);
  for (const lx of [-0.75, 0.75]) {
    for (const lz of [-0.36, 0.36]) {
      addBox(0.1, 0.8, 0.1, lx, 0.4, -10.5 + lz, teakMat, false);
    }
  }
  addCandle(-0.36, 0.86, -10.5, { primary: true });
  addBatteryPickup(0.42, 0.95, -10.5);

  // Haunting Classical Dancer Portrait & Flanking Heritage Armchairs along North Gallery Wall
  addPortrait(0, 2.38, -17.38, 0, 'stare', 1.35);
  addArmchair(-2.6, 0, -16.4, 0.25);
  addArmchair(2.6, 0, -16.4, -0.25);

  // Open Carved Teak Stairwell Balustrades (so Basement & 1st Floor stairs are clearly visible from Grand Hall)
  for (const bx of [-4.9, 4.9]) {
    addBox(0.24, 0.18, 7.6, bx, 0.09, -8.0, teakMat, false);
    addBox(0.22, 0.09, 7.6, bx, 0.95, -8.0, teakMat, false);
    for (let i = 0; i < 12; i++) {
      const bz = -11.55 + i * 0.65;
      addBox(0.06, 0.78, 0.06, bx, 0.52, bz, teakMat, false);
    }
    for (const pz of [-11.8, -4.2]) {
      addBox(0.26, 3.85, 0.26, bx, 1.92, pz, teakMat, false);
    }
    colliders.push({
      minX: bx - 0.14,
      maxX: bx + 0.14,
      minY: 0,
      maxY: 3.85,
      minZ: -11.9,
      maxZ: -4.1,
    });
  }
  // Guiding brass candles at the Basement stairwell entrance top post and mid-descent ledge
  addCandle(-4.9, 1.0, -4.2, { primary: true });
  addCandle(-5.15, -1.75, -7.8);

  // =====================================================
  // Basement (y = -4) — Damp Laterite Vault & Breaker Chamber
  // =====================================================
  addSteppedStaircase({
    centerX: -6.75,
    width: 3.1,
    startZ: -4.0,
    endZ: -12.0,
    startY: 0,
    endY: -4,
    stepMat: stoneMat,
  });

  addBox(12.6, 0.3, 14.0, -2.5, -4.15, -10.8, stoneMat, false, false);
  // Keep top of Basement walls at y = -0.18 (inside floor slab underside) so stone never z-bleeds through Ground tiles
  addBox(0.5, 3.82, 14.0, -8.8, -2.09, -10.8, stoneMat, true);
  addBox(0.5, 3.82, 14.0, 3.8, -2.09, -10.8, stoneMat, true);
  addBox(12.8, 3.82, 0.5, -2.5, -2.09, -17.5, stoneMat, true);
  addBox(12.8, 3.82, 0.5, -2.5, -2.09, -3.8, stoneMat, true);
  addBox(0.26, 3.82, 7.6, -4.9, -2.09, -8.0, stoneMat, true);
  // Keep the Basement stairwell shaft (x: -8.6..-4.9, z: -12..-4) completely open
  addCeilingWithRafters({ x: -0.65, y: -0.15, z: -10.8, w: 8.4, d: 13.4, beamCount: 6, axis: 'x' });
  addCeilingWithRafters({ x: -6.75, y: -0.15, z: -14.8, w: 3.6, d: 5.4, beamCount: 3, axis: 'x' });

  // Ground-floor teak balustrade overlooking the North edge of the Basement stairwell
  addBox(3.4, 0.08, 0.14, -6.75, 0.94, -12.04, teakMat, false);
  for (let i = 0; i < 6; i++) {
    addBox(0.06, 0.9, 0.06, -8.15 + i * 0.56, 0.45, -12.04, teakMat, false);
  }
  // Faint candle at the foot of the Basement stone stairs so the descent reads clearly during power cuts
  addCandle(-5.4, -4.0, -12.4, { primary: true });

  // Basement Storage Crates, Iron-Hooped Barrels & Battery
  addBox(1.15, 0.95, 1.15, -3.2, -3.52, -15.4, teakMat, true);
  addBox(0.85, 0.75, 0.85, -3.4, -3.62, -14.1, teakMat, true);
  for (const [bx, bz] of [
    [2.7, -15.8],
    [2.85, -14.7],
  ]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.98, 12), teakMat);
    barrel.position.set(bx, -3.51, bz);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    scene.add(barrel);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.02, 6, 14), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(bx, -3.32, bz);
    scene.add(hoop);
  }
  addBatteryPickup(-3.2, -2.95, -15.4);

  floorZones.push({ minX: -8.4, maxX: 3.4, minZ: -17.1, maxZ: -11.8, y: -4 });
  floorZones.push({ minX: -4.6, maxX: 3.4, minZ: -12.0, maxZ: -4.2, y: -4 });

  // Industrial Breaker Box + Armored Conduit Pipes + Red Glow
  addBox(0.76, 1.02, 0.26, -1.2, -2.6, -17.14, rustMat, false);
  const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), ironMat);
  conduit.position.set(-1.2, -1.0, -17.18);
  scene.add(conduit);

  const breakerGlowMat = new THREE.MeshStandardMaterial({
    color: 0x8f1018,
    emissive: 0xff1e2d,
    emissiveIntensity: 2.3,
  });
  const breakerSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.1), breakerGlowMat);
  breakerSwitch.position.set(-1.2, -2.6, -16.98);
  scene.add(breakerSwitch);

  const breakerLight = new THREE.PointLight(0xff2233, 4.5, 8, 1.8);
  breakerLight.position.set(-1.2, -2.5, -16.6);
  scene.add(breakerLight);

  // =====================================================
  // 1st Floor (y = 4) — Upper Gallery & Twin Heritage Chambers
  // =====================================================
  addSteppedStaircase({
    centerX: 6.75,
    width: 3.1,
    startZ: -4.0,
    endZ: -12.0,
    startY: 0,
    endY: 4,
    stepMat: teakMat,
  });

  addBox(17.2, 0.25, 5.6, 0, 3.9, -14.8, floorMat, false, false);
  addBox(9.6, 0.25, 11.4, 0, 3.9, -6.3, floorMat, false, false);
  addBox(3.6, 0.25, 3.8, -6.8, 3.9, -2.1, floorMat, false, false);
  addBox(3.6, 0.25, 3.8, 6.8, 3.9, -2.1, floorMat, false, false);

  // 1st-Floor Ceiling Beams (leaving West stairwell up to 2nd floor open)
  addCeilingWithRafters({ x: 2.1, y: 7.82, z: -9.0, w: 13.0, d: 17.0, beamCount: 7, axis: 'x' });
  addCeilingWithRafters({ x: -6.8, y: 7.82, z: -14.8, w: 3.6, d: 5.4, beamCount: 3, axis: 'x' });

  floorZones.push({ minX: -8.4, maxX: 8.4, minZ: -17.2, maxZ: -11.8, y: 4 });
  floorZones.push({ minX: -4.4, maxX: -0.35, minZ: -12.0, maxZ: -1.4, y: 4 });
  floorZones.push({ minX: 0.35, maxX: 4.4, minZ: -12.0, maxZ: -1.4, y: 4 });

  // Wainscoted Partition Walls & Timber Doorframes
  addWainscotedWall(0.26, 3.85, 11.2, -4.75, 4.0, -6.2, 'x', true);
  addWainscotedWall(0.26, 3.85, 11.2, 0, 4.0, -6.2, 'x', true);
  addWainscotedWall(0.26, 3.85, 11.2, 4.75, 4.0, -6.2, 'x', true);

  addWainscotedWall(1.6, 3.85, 0.26, -3.9, 4.0, -11.8, 'z', true);
  addWainscotedWall(1.6, 3.85, 0.26, -0.8, 4.0, -11.8, 'z', true);
  addWainscotedWall(1.6, 3.85, 0.26, 0.8, 4.0, -11.8, 'z', true);
  addWainscotedWall(1.6, 3.85, 0.26, 3.9, 4.0, -11.8, 'z', true);
  // Over-door transoms & door frames at z = -11.8
  addBox(1.55, 0.72, 0.26, -2.35, 7.49, -11.8, plasterMat, false);
  addBox(1.55, 0.72, 0.26, 2.35, 7.49, -11.8, plasterMat, false);
  addDoorFrame(-2.35, 4.0, -11.8, 0, 1.5, 3.05);
  addDoorFrame(2.35, 4.0, -11.8, 0, 1.5, 3.05);

  // 1st Floor Gallery Runner Rug & Classical Portrait
  addBox(12.0, 0.02, 1.8, 0, 4.03, -14.6, rugMat, false, false);
  addPortrait(0, 5.95, -17.38, 0, 'mudra', 1.1);

  // West Chamber: Four-Poster Carved Teak Bed + Area Rug + Nightstand + Phone + Candle
  addBox(2.8, 0.02, 3.4, -3.1, 4.03, -3.3, rugMat, false, false);
  addBox(1.42, 0.24, 2.25, -3.55, 4.34, -3.2, teakMat, true);
  addBox(1.26, 0.16, 2.08, -3.55, 4.54, -3.2, rugMat, false);
  addBox(1.38, 0.95, 0.1, -3.55, 4.72, -2.12, teakMat, false); // Carved headboard
  for (const px of [-4.2, -2.9]) {
    for (const pz of [-4.28, -2.14]) {
      addBox(0.09, 2.05, 0.09, px, 5.05, pz, teakMat, false); // Canopy posts
    }
  }
  addBox(1.42, 0.08, 2.25, -3.55, 6.08, -3.2, teakMat, false); // Canopy top frame
  addBox(0.62, 0.62, 0.62, -2.15, 4.32, -2.45, teakMat, true); // Nightstand
  addCandle(-2.22, 4.63, -2.56);
  addPortrait(-4.56, 5.85, -6.2, Math.PI / 2, 'standing', 1.05);

  // Bedside phone & ringing alert LED on West Bedroom nightstand
  const phoneBody = addBox(0.16, 0.04, 0.22, -2.02, 4.65, -2.32, ironMat, false);
  const phoneHandset = addBox(0.06, 0.035, 0.2, -2.02, 4.685, -2.32, ironMat, false);
  const phoneLedMat = new THREE.MeshStandardMaterial({
    color: 0x22ff66,
    emissive: 0x18c448,
    emissiveIntensity: 0.4,
  });
  const phoneScreen = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.01, 0.14), phoneLedMat);
  phoneScreen.position.set(-2.02, 4.675, -2.32);
  scene.add(phoneBody, phoneHandset, phoneScreen);
  const bedroomPhonePos = new THREE.Vector3(-2.02, 5.0, -2.32);

  // East Chamber: Tall Bookcase + Carved Study Desk + Chair + Candle + Battery
  addBox(2.4, 0.02, 2.8, 2.2, 4.03, -4.6, rugMat, false, false);
  // Bookcase with shelves & colorful antique ledgers
  addBox(1.5, 2.2, 0.56, 3.6, 5.1, -2.85, teakMat, true);
  for (const sy of [4.55, 5.1, 5.65]) {
    addBox(1.32, 0.24, 0.36, 3.6, sy + 0.14, -2.8, rugMat, false);
  }
  // Writing desk & chair
  addBox(1.65, 0.08, 0.92, 2.0, 4.78, -4.5, teakMat, true);
  for (const lx of [1.28, 2.72]) {
    for (const lz of [-4.88, -4.12]) {
      addBox(0.09, 0.76, 0.09, lx, 4.38, lz, teakMat, false);
    }
  }
  addArmchair(2.0, 4.0, -5.35, 0);
  addCandle(1.52, 4.82, -4.5);
  addBatteryPickup(2.35, 4.91, -4.5);

  // =====================================================
  // 2nd Floor (y = 8) — Attic Whispering Corridor & Nagavalli's Shrine Door
  // =====================================================
  addSteppedStaircase({
    centerX: -6.75,
    width: 3.1,
    startZ: -12.0,
    endZ: -4.0,
    startY: 4,
    endY: 8,
    stepMat: teakMat,
  });

  addBox(17.2, 0.25, 4.2, 0, 7.9, -2.6, floorMat, false, false);
  addWainscotedWall(13.8, 3.6, 0.3, 1.8, 8.0, -4.5, 'z', true); // North corridor wall
  addWainscotedWall(3.6, 3.6, 0.3, -6.8, 8.0, -0.8, 'z', true);
  addWainscotedWall(13.8, 3.6, 0.3, 1.8, 8.0, -0.8, 'z', true);
  addWainscotedWall(0.08, 3.6, 4.0, -8.52, 8.0, -2.6, 'x', false);
  // East end wall with doorway cutout (z: -3.72..-1.88, y: 8.0..11.12) opening into Nagavalli's Dance Room
  addWainscotedWall(0.14, 3.6, 0.88, 8.52, 8.0, -4.16, 'x', true);
  addWainscotedWall(0.14, 3.6, 1.28, 8.52, 8.0, -1.24, 'x', true);
  addBox(0.14, 0.48, 1.84, 8.52, 11.36, -2.8, plasterMat, false, false);
  addCeilingWithRafters({ x: 0, y: 11.42, z: -2.65, w: 17.0, d: 3.9, beamCount: 7, axis: 'y' });

  floorZones.push({ minX: -8.4, maxX: 8.2, minZ: -4.3, maxZ: -1.2, y: 8 });

  // Ornate Corridor Runner, Shrine Pedestal, Candle & Nagavalli Portrait
  addBox(12.6, 0.02, 1.55, 1.4, 8.03, -2.8, rugMat, false, false);
  addBox(0.92, 0.86, 0.72, 6.4, 8.43, -3.95, teakMat, true);
  addCandle(6.4, 8.86, -3.95, { primary: true });
  addPortrait(8.38, 9.95, -1.42, -Math.PI / 2, 'mudra', 0.95);

  // Brass Floor Oil Lamp (Nilavilakku) standing guard beside Nagavalli's Door
  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.14, 0.95, 10), brassMat);
  lampStand.position.set(7.95, 8.5, -3.75);
  const lampBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.08, 12), brassMat);
  lampBowl.position.set(7.95, 8.98, -3.75);
  scene.add(lampStand, lampBowl);

  // Nagavalli's Locked Door (hinged deep blood-mahogany door inside carved teak architrave)
  addDoorFrame(8.38, 8.0, -2.8, Math.PI / 2, 1.82, 3.12);
  const lockedDoorMat = new THREE.MeshStandardMaterial({
    color: 0xa83834,
    map: doorWoodTex,
    bumpMap: wainscotMaps.bumpMap,
    bumpScale: 0.025,
    roughness: 0.72,
    metalness: 0.1,
  });
  const lockedDoorPivot = new THREE.Group();
  lockedDoorPivot.position.set(8.45, 8.0, -1.92);
  scene.add(lockedDoorPivot);

  const lockedDoorMesh = new THREE.Mesh(
    createScaledBoxGeometry(0.24, 3.08, 1.76, getTileScale(lockedDoorMat)),
    lockedDoorMat
  );
  lockedDoorMesh.position.set(0, 1.54, -0.88);
  lockedDoorMesh.castShadow = true;
  lockedDoorMesh.receiveShadow = true;
  lockedDoorPivot.add(lockedDoorMesh);

  const lockedDoorCollider = {
    minX: 8.33,
    maxX: 8.57,
    minY: 8.0,
    maxY: 11.08,
    minZ: -3.68,
    maxZ: -1.92,
  };
  colliders.push(lockedDoorCollider);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), brassMat);
  knob.position.set(-0.18, 1.45, -0.3);
  knob.castShadow = true;
  lockedDoorPivot.add(knob);

  // =====================================================
  // Folklore Seal on 2nd-Floor Door: Iron Chains, Padlock, Mango Leaves (Torana),
  // Lemon & Red Chillies (Nimbu-Mirchi), Red Kumkum Marks & 1970s Diary Page
  // =====================================================
  const chainGroup = new THREE.Group();
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    map: rustTex,
    roughness: 0.72,
    metalness: 0.68,
  });
  for (const diag of [-1, 1]) {
    const chainBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.4, 8), chainMat);
    chainBar.position.set(8.29, 9.55, -2.8);
    chainBar.rotation.x = diag * 0.72;
    chainBar.castShadow = true;
    chainGroup.add(chainBar);
  }
  const horizChain = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.72, 8), chainMat);
  horizChain.position.set(8.27, 9.45, -2.8);
  horizChain.rotation.x = Math.PI / 2;
  const padlockBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.18), chainMat);
  padlockBody.position.set(8.22, 9.35, -2.8);
  const padlockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 8, 16, Math.PI), chainMat);
  padlockShackle.position.set(8.22, 9.47, -2.8);
  padlockShackle.rotation.y = Math.PI / 2;
  chainGroup.add(horizChain, padlockBody, padlockShackle);
  scene.add(chainGroup);

  // Dried Mango Leaves (Torana) along lintel beam
  const toranaCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.84, 6), teakMat);
  toranaCord.position.set(8.23, 11.02, -2.8);
  toranaCord.rotation.x = Math.PI / 2;
  scene.add(toranaCord);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4c5426, roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 11; i++) {
    const lz = -3.62 + i * 0.164;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.22, 4), leafMat);
    leaf.position.set(8.22, 10.9, lz);
    leaf.rotation.x = Math.PI + (i % 2 === 0 ? 0.08 : -0.08);
    leaf.scale.set(0.35, 1, 1);
    scene.add(leaf);
  }

  // Nimbu-Mirchi (Lemon & 7 Red Chillies garland hanging at top-center of doorway)
  const nmGroup = new THREE.Group();
  nmGroup.position.set(8.18, 11.0, -2.8);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.62, 6), ironMat);
  thread.position.y = -0.31;
  const lemon = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xe6c72e, roughness: 0.55 })
  );
  lemon.scale.set(1, 1.15, 1);
  lemon.position.y = -0.14;
  nmGroup.add(thread, lemon);

  const chilliMat = new THREE.MeshStandardMaterial({ color: 0xc91a1e, roughness: 0.48 });
  for (let c = 0; c < 7; c++) {
    const chilli = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.095, 7), chilliMat);
    const sideSign = c % 2 === 0 ? 1 : -1;
    chilli.position.set(0, -0.25 - c * 0.056, sideSign * 0.018);
    chilli.rotation.x = Math.PI + sideSign * 0.36;
    nmGroup.add(chilli);
  }
  scene.add(nmGroup);

  // Faded Red Kumkum streaks & central tilak dot on door panel
  const kumkumMat = new THREE.MeshStandardMaterial({ color: 0xa6161c, roughness: 0.85 });
  for (const ky of [2.35, 2.27, 2.19]) {
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.24), kumkumMat);
    streak.position.set(-0.13, ky, -0.88);
    lockedDoorPivot.add(streak);
  }
  const tilak = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), kumkumMat);
  tilak.scale.set(0.3, 1.3, 1);
  tilak.position.set(-0.13, 2.08, -0.88);
  lockedDoorPivot.add(tilak);

  // Yellowed 1970s Diary Page sliding out from beneath the locked door on Night 1 climax
  const diaryPageMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xc9b489, roughness: 0.92, side: THREE.DoubleSide })
  );
  diaryPageMesh.rotation.x = -Math.PI / 2;
  diaryPageMesh.rotation.z = 0.22;
  diaryPageMesh.position.set(8.05, 8.035, -2.8);
  diaryPageMesh.visible = false;
  scene.add(diaryPageMesh);

  // =====================================================
  // Ground NE Kitchen / Store Nook & Ground SE Sacred Pooja Room Sanctuary
  // =====================================================
  // Kitchen/Store storage rack (NE Ground Corner)
  addBox(1.8, 0.08, 0.65, 7.0, 0.9, -16.8, teakMat, true);
  for (const lx of [6.2, 7.8]) {
    addBox(0.1, 0.9, 0.55, lx, 0.45, -16.8, teakMat, false);
  }
  // Clay pantry pots
  for (const [px, pz] of [
    [6.45, -16.8],
    [7.55, -16.8],
  ]) {
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.88 }));
    pot.position.set(px, 1.1, pz);
    scene.add(pot);
  }

  // Pooja Room Sanctuary (Ground SE Alcove: x 5.2..8.4, z -4.0..-1.1)
  const poojaZone = { minX: 5.0, maxX: 8.5, minZ: -4.1, maxZ: -1.0, y: 0 };
  addBox(2.8, 0.024, 2.4, 6.8, 0.012, -2.4, rugMat, false, false);
  addBox(0.85, 1.25, 1.6, 8.05, 0.625, -2.4, teakMat, true); // Pooja mandapam shelf
  const poojaFlame = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc65c }));
  poojaFlame.position.set(7.92, 1.48, -2.4);
  const poojaLampCup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.14, 10), brassMat);
  poojaLampCup.position.set(7.92, 1.32, -2.4);
  const poojaLight = new THREE.PointLight(0xffb44c, 3.6, 9, 1.6);
  poojaLight.position.set(7.6, 1.75, -2.4);
  scene.add(poojaLampCup, poojaFlame, poojaLight);

  // Dusty Iron-Bound Trunk in Basement Vault (for Relic #3: Stolen Gold Necklace)
  addBox(1.1, 0.62, 0.68, 2.1, -3.69, -16.2, teakMat, true);
  addBox(1.14, 0.08, 0.72, 2.1, -3.38, -16.2, ironMat, false);

  // =====================================================
  // Interactive Hiding Spots (Wooden Cupboards & 1st-Floor Bed Under-Cot)
  // =====================================================
  const hideSpots = [];
  const buildCupboard = (cx, yFloor, cz, rotY, triggerOffset, hideOffset, peekYaw, label) => {
    const grp = new THREE.Group();
    grp.position.set(cx, yFloor, cz);
    grp.rotation.y = rotY;
    const part = (w, h, d, lx, ly, lz, mat = teakMat) => {
      const m = new THREE.Mesh(createScaledBoxGeometry(w, h, d, 1.5), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    };
    part(1.25, 2.15, 0.1, 0, 1.08, -0.35); // Back
    part(0.1, 2.15, 0.75, -0.58, 1.08, 0); // Side L
    part(0.1, 2.15, 0.75, 0.58, 1.08, 0);  // Side R
    part(1.25, 0.1, 0.78, 0, 2.15, 0);     // Roof
    // Slightly ajar slatted doors
    part(0.52, 2.0, 0.05, -0.28, 1.05, 0.36, wainscotMat);
    part(0.52, 2.0, 0.05, 0.28, 1.05, 0.36, wainscotMat);
    scene.add(grp);

    colliders.push({
      minX: cx - 0.65,
      maxX: cx + 0.65,
      minY: yFloor,
      maxY: yFloor + 2.2,
      minZ: cz - 0.5,
      maxZ: cz + 0.5,
    });

    hideSpots.push({
      label,
      triggerPos: new THREE.Vector3(cx + triggerOffset.x, yFloor + 0.9, cz + triggerOffset.z),
      hidePos: new THREE.Vector3(cx + hideOffset.x, yFloor + hideOffset.y, cz + hideOffset.z),
      exitPos: new THREE.Vector3(cx + triggerOffset.x, yFloor, cz + triggerOffset.z),
      peekYaw,
    });
  };

  buildCupboard(
    -4.0,
    0,
    -16.6,
    0,
    { x: 0, z: 1.35 },
    { x: 0, y: 1.55, z: 0.1 },
    Math.PI,
    'Hide inside Hall Cupboard'
  );
  buildCupboard(
    4.05,
    4.0,
    -9.6,
    -Math.PI / 2,
    { x: -1.35, z: 0 },
    { x: -0.1, y: 1.55, z: 0 },
    Math.PI / 2,
    'Hide inside Study Wardrobe'
  );
  // 1st-Floor West Bedroom under four-poster cot
  hideSpots.push({
    label: 'Hide under the Bed',
    triggerPos: new THREE.Vector3(-2.35, 4.7, -3.2),
    hidePos: new THREE.Vector3(-3.55, 4.55, -3.2),
    exitPos: new THREE.Vector3(-2.25, 4.0, -3.2),
    peekYaw: -Math.PI / 2,
  });

  // =====================================================
  // Night 2 Objective: 3 Bound Relics (Hidden until Night 2 begins)
  // =====================================================
  const relicItems = [];
  const createRelic = (id, name, x, y, z, buildMeshFn) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    buildMeshFn(g);
    const glow = new THREE.PointLight(0xffd27a, 1.4, 3.5, 1.8);
    glow.position.y = 0.25;
    g.add(glow);
    g.visible = false;
    scene.add(g);
    relicItems.push({ id, name, group: g, pos: new THREE.Vector3(x, y, z), collected: false });
  };

  // 1. Torn Salangai (Ground Kitchen Shelf)
  createRelic('salangai', 'Torn Salangai (Anklet)', 7.0, 0.98, -16.6, (g) => {
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.08), kumkumMat);
    g.add(ribbon);
    for (let b = -0.12; b <= 0.12; b += 0.08) {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), brassMat);
      bell.position.set(b, 0.04, 0);
      g.add(bell);
    }
  });

  // 2. Zamindar's Confession Letter (1st Floor East Study Desk)
  createRelic('confession', "Zamindar's Confession Letter", 2.0, 4.84, -4.5, (g) => {
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.02, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.9 })
    );
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 10), kumkumMat);
    seal.position.set(0.05, 0.02, 0.08);
    g.add(paper, seal);
  });

  // 3. Stolen Gold Necklace (Basement Dusty Trunk)
  createRelic('necklace', 'Stolen Gold Necklace', 2.1, -3.3, -16.2, (g) => {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf0c14b,
      emissive: 0x453207,
      emissiveIntensity: 0.5,
      metalness: 0.9,
      roughness: 0.22,
    });
    const chainRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 20), goldMat);
    chainRing.rotation.x = Math.PI / 2;
    const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), goldMat);
    pendant.position.set(0, 0.02, 0.14);
    g.add(chainRing, pendant);
  });

  // =====================================================
  // Night 3 Objective: 3 Sacred Brass Lamps, Dark Stair Mist & Dance Shrine Room
  // =====================================================
  const sacredLamps = [];
  for (const [label, lx, ly, lz] of [
    ['Basement Sacred Lamp', -0.4, -4.0, -10.5],
    ['Ground Hall Sacred Lamp', 0.0, 0.0, -6.2],
    ['1st Floor Sacred Lamp', 0.0, 4.0, -13.2],
  ]) {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.15, 0.85, 10), brassMat);
    stem.position.y = 0.425;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.09, 12), brassMat);
    cup.position.y = 0.88;
    const sFlame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffb84d }));
    sFlame.position.y = 0.98;
    sFlame.visible = false;
    const sLight = new THREE.PointLight(0xffb44c, 0, 10, 1.5);
    sLight.position.y = 1.15;
    lg.add(stem, cup, sFlame, sLight);
    lg.visible = false;
    scene.add(lg);
    sacredLamps.push({
      label,
      group: lg,
      flame: sFlame,
      light: sLight,
      pos: new THREE.Vector3(lx, ly + 0.9, lz),
      lit: false,
    });
  }

  // Dark mist blocking 2nd-floor stairs on Night 3 until 3 Sacred Lamps are lit
  const stairMistBarrier = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.8),
    new THREE.MeshBasicMaterial({
      color: 0x0a0406,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })
  );
  stairMistBarrier.position.set(-6.75, 7.6, -7.2);
  stairMistBarrier.visible = false;
  scene.add(stairMistBarrier);

  // Nagavalli's 2nd-Floor Classical Dance Room (x: 8.6..13.4, z: -4.8..-0.6, y: 8.0)
  // Visible only inside Night 3 so exterior silhouette stays identical!
  const danceRoomGroup = new THREE.Group();
  danceRoomGroup.visible = false;
  scene.add(danceRoomGroup);
  const addDancePart = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(createScaledBoxGeometry(w, h, d, getTileScale(mat)), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    danceRoomGroup.add(m);
    return m;
  };
  addDancePart(5.0, 0.25, 4.4, 11.0, 7.9, -2.7, athangudiFloorMat); // Dance floor
  addDancePart(5.0, 0.2, 4.4, 11.0, 11.45, -2.7, teakMat); // Ceiling
  addDancePart(5.0, 3.6, 0.24, 11.0, 9.75, -4.8, plasterMat); // North wall
  addDancePart(5.0, 3.6, 0.24, 11.0, 9.75, -0.6, plasterMat); // South wall
  addDancePart(0.24, 3.6, 4.4, 13.4, 9.75, -2.7, plasterMat); // Far East wall
  // Large classical dance mirror on East wall
  addDancePart(0.08, 2.5, 2.4, 13.24, 9.65, -2.7, new THREE.MeshStandardMaterial({ color: 0x3b4858, metalness: 0.92, roughness: 0.1 }));
  // Old hanging crimson sarees & shrine paintings inside Nagavalli's Classical Dance Room
  addDancePart(0.15, 2.1, 0.85, 9.6, 9.8, -4.62, kumkumMat);
  addDancePart(0.15, 1.9, 0.75, 11.2, 9.8, -0.78, kumkumMat);
  addPortrait(11.6, 9.9, -4.66, 0, 'standing', 1.05, danceRoomGroup);
  addPortrait(12.2, 9.9, -0.74, Math.PI, 'stare', 0.95, danceRoomGroup);
  // Central Ritual Altar + Karpoora (Sacred Camphor) Burner
  addDancePart(1.1, 0.85, 1.4, 11.5, 8.42, -2.7, teakMat);
  const karpooraTray = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.08, 12), brassMat);
  karpooraTray.position.set(11.5, 8.9, -2.7);
  const karpooraFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.18, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd97d })
  );
  karpooraFlame.position.set(11.5, 9.03, -2.7);
  const karpooraGlow = new THREE.PointLight(0xffd27a, 2.8, 10, 1.4);
  karpooraGlow.position.set(11.5, 9.45, -2.7);
  danceRoomGroup.add(karpooraTray, karpooraFlame, karpooraGlow);
  const ritualAltarPos = new THREE.Vector3(11.5, 8.9, -2.7);

  // Night 1 Overhead Tungsten House Bulbs (on before 11:55 PM, flicker off at power cut)
  const houseLights = [];
  for (const [lx, ly, lz] of [
    [0, 3.55, -6.5],
    [0, 3.55, -14.2],
    [0, 7.55, -14.2],
    [-2.5, 7.55, -4.5],
    [2.5, 11.05, -2.8],
  ]) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe4ad })
    );
    bulb.position.set(lx, ly + 0.08, lz);
    const hl = new THREE.PointLight(0xffcf88, 1.65, 11, 1.7);
    hl.position.set(lx, ly - 0.06, lz);
    scene.add(bulb, hl);
    houseLights.push({ light: hl, bulbMat: bulb.material, baseIntensity: 1.65 });
  }

  return {
    lockedDoorMesh,
    lockedDoorPivot,
    lockedDoorCollider,
    chainGroup,
    diaryPageMesh,
    phoneScreen,
    bedroomPhonePos,
    phoneLedMat,
    houseLights,
    poojaZone,
    hideSpots,
    relicItems,
    sacredLamps,
    stairMistBarrier,
    danceRoomGroup,
    ritualAltarPos,
  };
}
