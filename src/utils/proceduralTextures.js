import * as THREE from 'three';
import { getQualityProfile } from './gameSettings.js';

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Wood planks texture with grain, plank seams, and dusty grime.
 */
export function createWoodTexture(repeatX = 2, repeatY = 2, baseHex = '#382518') {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const plankCount = 4;
  const plankH = size / plankCount;

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    // Slight tone variation per plank
    ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.1)' : 'rgba(255,220,180,0.04)';
    ctx.fillRect(0, y0, size, plankH);

    // Grain streaks
    for (let g = 0; g < 24; g++) {
      const gy = y0 + Math.random() * plankH;
      ctx.strokeStyle =
        g % 3 === 0 ? 'rgba(12, 7, 4, 0.28)' : 'rgba(92, 62, 42, 0.16)';
      ctx.lineWidth = 1 + Math.random() * 1.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        size * 0.33,
        gy + (Math.random() - 0.5) * 6,
        size * 0.66,
        gy + (Math.random() - 0.5) * 6,
        size,
        gy
      );
      ctx.stroke();
    }

    // Horizontal plank seam
    ctx.fillStyle = 'rgba(6, 4, 2, 0.72)';
    ctx.fillRect(0, y0, size, 2);

    // Staggered vertical plank joint
    const jointX = ((p * 97 + 42) % (size - 40)) + 20;
    ctx.fillRect(jointX, y0, 2, plankH);
  }

  return finalizeTexture(canvas, repeatX, repeatY);
}

/**
 * Aged cracked plaster texture with damp stains and branching cracks.
 */
export function createPlasterTexture(repeatX = 2, repeatY = 2) {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#363237';
  ctx.fillRect(0, 0, size, size);

  // Subtle grime & damp blotches
  for (let i = 0; i < 36; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 14 + Math.random() * 34;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(14, 13, 16, 0.32)' : 'rgba(84, 78, 86, 0.14)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Hairline cracks
  for (let c = 0; c < 6; c++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.strokeStyle = 'rgba(12, 10, 14, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let seg = 0; seg < 7; seg++) {
      cx += (Math.random() - 0.5) * 34;
      cy += (Math.random() - 0.25) * 28;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  return finalizeTexture(canvas, repeatX, repeatY);
}

/**
 * Damp concrete / weathered stone texture for basement, courtyard, and pillars.
 */
export function createConcreteTexture(repeatX = 3, repeatY = 3) {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#24252a';
  ctx.fillRect(0, 0, size, size);

  // Mineral speckle
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Damp water stains
  for (let d = 0; d < 12; d++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 18 + Math.random() * 44;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(6, 8, 12, 0.52)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  return finalizeTexture(canvas, repeatX, repeatY);
}

/**
 * Corroded rusted metal texture for gates and breaker panels.
 */
export function createRustTexture(repeatX = 1, repeatY = 1) {
  const size = 128;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2b2422';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 38; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 6 + Math.random() * 22;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, i % 3 === 0 ? 'rgba(122, 49, 24, 0.55)' : 'rgba(84, 34, 18, 0.45)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  return finalizeTexture(canvas, repeatX, repeatY);
}

/**
 * Generates synchronized seamless PBR textures (map, bumpMap, roughnessMap) for a
 * weathered rural asphalt/laterite country road with crumbled edges, muddy shoulders,
 * faded road markings, tire-polished wheel tracks, cracks, and rain puddles.
 */
export function createCountryRoadTextures({ repeatY = 26 } = {}) {
  const size = 1024;
  const scale = size / 512;
  const albedoCanvas = makeCanvas(size);
  const bumpCanvas = makeCanvas(size);
  const roughCanvas = makeCanvas(size);

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  // Deterministic PRNG for repeatable high-detail road surface synthesis
  let seed = 133742;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Base shoulders: damp muddy laterite soil across outer margins
  aCtx.fillStyle = '#231b15';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#626262';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e8e8e8'; // Rough muddy shoulders (~0.91)
  rCtx.fillRect(0, 0, size, size);

  const roadL = Math.round(size * 0.14);
  const roadR = Math.round(size * 0.86);
  const roadW = roadR - roadL;

  // Main weathered asphalt surface
  aCtx.fillStyle = '#26282e';
  aCtx.fillRect(roadL, 0, roadW, size);
  bCtx.fillStyle = '#7e7e7e';
  bCtx.fillRect(roadL, 0, roadW, size);
  rCtx.fillStyle = '#b8b8b8'; // Medium asphalt roughness (~0.72)
  rCtx.fillRect(roadL, 0, roadW, size);

  // Seamless vertical wrap helper so cracks, puddles, and markings never show seams
  const wrapDrawY = (drawFn) => {
    drawFn(0);
    drawFn(-size);
    drawFn(size);
  };

  // Jagged eroded asphalt edges & dirt encroachment along both shoulders
  for (let y = 0; y < size; y += 6) {
    for (const [edgeX, dir] of [
      [roadL, 1],
      [roadR, -1],
    ]) {
      const chip = (Math.sin(y * 0.042) * 0.5 + (rand() - 0.5)) * 11 * scale;
      if (chip > 0) {
        aCtx.fillStyle = rand() > 0.4 ? '#2b2017' : '#1e1712';
        aCtx.fillRect(dir > 0 ? edgeX - 4 : edgeX - chip, y, chip + 4, 7);
        bCtx.fillStyle = '#565656';
        bCtx.fillRect(dir > 0 ? edgeX - 4 : edgeX - chip, y, chip + 4, 7);
        rCtx.fillStyle = '#eaeaea';
        rCtx.fillRect(dir > 0 ? edgeX - 4 : edgeX - chip, y, chip + 4, 7);
      }
    }
  }

  // Subtle tire-worn damp wheel tracks (two lanes' left/right wheel paths)
  const trackCenters = [size * 0.34, size * 0.44, size * 0.56, size * 0.66];
  for (const tx of trackCenters) {
    const tGradA = aCtx.createLinearGradient(tx - 24 * scale, 0, tx + 24 * scale, 0);
    tGradA.addColorStop(0, 'rgba(18, 19, 23, 0)');
    tGradA.addColorStop(0.5, 'rgba(15, 16, 20, 0.36)');
    tGradA.addColorStop(1, 'rgba(18, 19, 23, 0)');
    aCtx.fillStyle = tGradA;
    aCtx.fillRect(tx - 24 * scale, 0, 48 * scale, size);

    const tGradR = rCtx.createLinearGradient(tx - 22 * scale, 0, tx + 22 * scale, 0);
    tGradR.addColorStop(0, 'rgba(110, 110, 110, 0)');
    tGradR.addColorStop(0.5, 'rgba(88, 88, 88, 0.58)');
    tGradR.addColorStop(1, 'rgba(110, 110, 110, 0)');
    rCtx.fillStyle = tGradR;
    rCtx.fillRect(tx - 22 * scale, 0, 44 * scale, size);
  }

  // Fine mineral asphalt aggregate & shoulder gravel pebbles (crisp at 1024px)
  for (let i = 0; i < 18000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const onRoad = x > roadL + 6 && x < roadR - 6;
    const sz = onRoad ? (rand() > 0.88 ? 2 : 1) : 1 + Math.floor(rand() * 4);

    if (onRoad) {
      const bright = rand();
      aCtx.fillStyle =
        bright > 0.72
          ? 'rgba(142, 144, 150, 0.22)'
          : bright > 0.35
            ? 'rgba(10, 11, 14, 0.34)'
            : 'rgba(86, 74, 62, 0.14)';
      bCtx.fillStyle = bright > 0.5 ? 'rgba(218, 218, 218, 0.26)' : 'rgba(55, 55, 55, 0.25)';
    } else {
      const pebble = rand();
      aCtx.fillStyle =
        pebble > 0.68
          ? 'rgba(112, 86, 62, 0.38)'
          : pebble > 0.32
            ? 'rgba(14, 11, 8, 0.44)'
            : 'rgba(42, 48, 28, 0.28)';
      bCtx.fillStyle = pebble > 0.5 ? 'rgba(225, 225, 225, 0.35)' : 'rgba(38, 38, 38, 0.35)';
    }
    aCtx.fillRect(x, y, sz, sz);
    bCtx.fillRect(x, y, sz, sz);
  }

  // Faded weathered roadside edge lines (worn away in spots)
  for (const lineX of [roadL + 11 * scale, roadR - 14 * scale]) {
    for (let y = 0; y < size; y += 14) {
      if (rand() < 0.24) continue;
      const alpha = 0.22 + rand() * 0.22;
      aCtx.fillStyle = `rgba(176, 174, 162, ${alpha.toFixed(2)})`;
      aCtx.fillRect(lineX + (rand() - 0.5) * 2.5, y, 4 * scale, 12);
    }
  }

  // Worn dashed ochre/amber centerline (2 clean seamless dashes per tile)
  const centerX = size * 0.5 - 3 * scale;
  for (const dashY of [28 * scale, 284 * scale]) {
    const dashH = 98 * scale;
    const dashW = 6 * scale;
    aCtx.fillStyle = 'rgba(172, 138, 62, 0.56)';
    aCtx.fillRect(centerX, dashY, dashW, dashH);
    for (let s = 0; s < 42; s++) {
      aCtx.fillStyle = 'rgba(36, 38, 44, 0.55)';
      aCtx.fillRect(
        centerX - 1 + rand() * (dashW + 2),
        dashY + rand() * dashH,
        1 + rand() * 5,
        2 + rand() * 9
      );
    }
  }

  // Hairline tar & pavement cracks across the asphalt (seamlessly wrapped in Y)
  for (let c = 0; c < 15; c++) {
    let cx = roadL + 18 * scale + rand() * (roadW - 36 * scale);
    let cy = rand() * size;
    const steps = 7 + Math.floor(rand() * 8);
    const pts = [{ x: cx, y: cy }];
    for (let s = 0; s < steps; s++) {
      cx += (rand() - 0.5) * 28 * scale;
      cy += (rand() - 0.35) * 24 * scale;
      pts.push({ x: cx, y: cy });
    }
    wrapDrawY((dy) => {
      aCtx.strokeStyle = 'rgba(10, 11, 14, 0.65)';
      aCtx.lineWidth = 1.6;
      bCtx.strokeStyle = 'rgba(32, 32, 32, 0.68)';
      bCtx.lineWidth = 2.4;
      aCtx.beginPath();
      bCtx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) {
          aCtx.moveTo(pt.x, pt.y + dy);
          bCtx.moveTo(pt.x, pt.y + dy);
        } else {
          aCtx.lineTo(pt.x, pt.y + dy);
          bCtx.lineTo(pt.x, pt.y + dy);
        }
      });
      aCtx.stroke();
      bCtx.stroke();
    });
  }

  // Irregular multi-lobed damp rainwater pools (feathered softly, no sharp circular rings)
  for (let p = 0; p < 6; p++) {
    const baseX = roadL + 34 * scale + rand() * (roadW - 68 * scale);
    const baseY = rand() * size;
    const lobes = [];
    const lobeCount = 4 + Math.floor(rand() * 3);
    for (let l = 0; l < lobeCount; l++) {
      lobes.push({
        ox: (rand() - 0.5) * 26 * scale,
        oy: (rand() - 0.5) * 42 * scale,
        rx: (10 + rand() * 14) * scale,
        ry: (16 + rand() * 24) * scale,
      });
    }

    wrapDrawY((dy) => {
      for (const lb of lobes) {
        const cx = baseX + lb.ox;
        const cy = baseY + lb.oy + dy;
        const paintLobe = (ctx, centerCol, edgeCol) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(1, lb.ry / lb.rx);
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, lb.rx);
          grad.addColorStop(0, centerCol);
          grad.addColorStop(0.55, centerCol);
          grad.addColorStop(1, edgeCol);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, lb.rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };

        paintLobe(aCtx, 'rgba(13, 15, 19, 0.36)', 'rgba(13, 15, 19, 0)');
        paintLobe(rCtx, 'rgba(42, 42, 42, 0.78)', 'rgba(160, 160, 160, 0)');
        paintLobe(bCtx, 'rgba(122, 122, 122, 0.45)', 'rgba(126, 126, 126, 0)');
      }
    });
  }

  const setupMap = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, repeatY);
    tex.anisotropy = 8;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };

  return {
    map: setupMap(albedoCanvas, true),
    bumpMap: setupMap(bumpCanvas, false),
    roughnessMap: setupMap(roughCanvas, false),
  };
}

/**
 * Eerie vintage portrait painting texture for mansion walls.
 */
export function createPortraitTexture(variant = 'nagavalli') {
  const w = 128;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Dark canvas backdrop
  const bg = ctx.createRadialGradient(w / 2, h * 0.4, 8, w / 2, h / 2, 90);
  bg.addColorStop(0, variant === 'nagavalli' ? '#3b151a' : '#26252c');
  bg.addColorStop(1, '#0c0b0e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Silhouette shoulders / saree drape
  ctx.fillStyle = variant === 'nagavalli' ? '#63151d' : '#1b1d24';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.86, 42, 34, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Pale face
  ctx.fillStyle = '#b9a89a';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.45, 18, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark hair
  ctx.fillStyle = '#09080a';
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.36, 21, 18, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Shadowed hollow eyes
  ctx.fillStyle = '#120d10';
  ctx.fillRect(w / 2 - 9, h * 0.43, 5, 3);
  ctx.fillRect(w / 2 + 4, h * 0.43, 5, 3);

  // Subtle crimson bindi on Nagavalli portrait
  if (variant === 'nagavalli') {
    ctx.fillStyle = '#b81d2a';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.38, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, 1, 1);
}

function makeSeededRand(seedInit) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function setupRepeatedPBR(albedoCanvas, bumpCanvas, roughCanvas, repeatX = 1, repeatY = 1) {
  const anisotropy = getQualityProfile().anisotropy;
  const prep = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = anisotropy;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };
  return {
    map: prep(albedoCanvas, true),
    bumpMap: bumpCanvas ? prep(bumpCanvas, false) : null,
    roughnessMap: roughCanvas ? prep(roughCanvas, false) : null,
  };
}

/**
 * Aged heritage lime-wash plaster for haveli interior walls (seamless, non-kaleidoscopic).
 */
export function createHaveliPlasterTextures({ repeatX = 1, repeatY = 1 } = {}) {
  const size = 512;
  const aCanvas = makeCanvas(size);
  const bCanvas = makeCanvas(size);
  const rCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');
  const rand = makeSeededRand(491821);

  aCtx.fillStyle = '#564d42';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d6d6d6';
  rCtx.fillRect(0, 0, size, size);

  const wrapDraw = (fn) => {
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        fn(ox, oy);
      }
    }
  };

  // Organic damp mottling & lime-wash patina
  for (let i = 0; i < 42; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 28 + rand() * 72;
    const dark = rand() > 0.45;
    wrapDraw((ox, oy) => {
      const px = cx + ox;
      const py = cy + oy;
      if (px + rad < 0 || px - rad > size || py + rad < 0 || py - rad > size) return;
      const grad = aCtx.createRadialGradient(px, py, 2, px, py, rad);
      grad.addColorStop(0, dark ? 'rgba(24, 19, 15, 0.24)' : 'rgba(116, 104, 88, 0.14)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      aCtx.fillStyle = grad;
      aCtx.fillRect(px - rad, py - rad, rad * 2, rad * 2);

      if (dark) {
        const rg = rCtx.createRadialGradient(px, py, 2, px, py, rad);
        rg.addColorStop(0, 'rgba(110, 110, 110, 0.35)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        rCtx.fillStyle = rg;
        rCtx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
    });
  }

  // Subtle mineral sand-plaster grain
  for (let i = 0; i < 7500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const light = rand() > 0.5;
    aCtx.fillStyle = light ? 'rgba(148, 134, 116, 0.11)' : 'rgba(20, 16, 12, 0.14)';
    bCtx.fillStyle = light ? 'rgba(205, 205, 205, 0.18)' : 'rgba(65, 65, 65, 0.18)';
    aCtx.fillRect(x, y, 2, 2);
    bCtx.fillRect(x, y, 2, 2);
  }

  // Occasional small peeled clay-plaster scars (never giant repetitive blocks)
  for (let s = 0; s < 5; s++) {
    const sx = 30 + rand() * (size - 60);
    const sy = 30 + rand() * (size - 60);
    const rx = 10 + rand() * 14;
    const ry = 7 + rand() * 10;
    aCtx.fillStyle = 'rgba(58, 34, 24, 0.45)';
    bCtx.fillStyle = 'rgba(42, 42, 42, 0.6)';
    aCtx.beginPath();
    bCtx.beginPath();
    aCtx.ellipse(sx, sy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    bCtx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    aCtx.fill();
    bCtx.fill();
  }

  // Fine branching hairline plaster cracks
  for (let c = 0; c < 10; c++) {
    let cx = rand() * size;
    let cy = rand() * size;
    const pts = [{ x: cx, y: cy }];
    for (let k = 0; k < 7; k++) {
      cx += (rand() - 0.5) * 32;
      cy += (rand() - 0.25) * 26;
      pts.push({ x: cx, y: cy });
    }
    wrapDraw((ox, oy) => {
      aCtx.strokeStyle = 'rgba(18, 14, 11, 0.45)';
      aCtx.lineWidth = 1.1;
      bCtx.strokeStyle = 'rgba(30, 30, 30, 0.65)';
      bCtx.lineWidth = 1.6;
      aCtx.beginPath();
      bCtx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) {
          aCtx.moveTo(p.x + ox, p.y + oy);
          bCtx.moveTo(p.x + ox, p.y + oy);
        } else {
          aCtx.lineTo(p.x + ox, p.y + oy);
          bCtx.lineTo(p.x + ox, p.y + oy);
        }
      });
      aCtx.stroke();
      bCtx.stroke();
    });
  }

  return setupRepeatedPBR(aCanvas, bCanvas, rCanvas, repeatX, repeatY);
}

/**
 * Rich aged dark Burma teak floorboards for haveli floors (1024x1024 seamless PBR).
 */
export function createHaveliFloorTextures({ repeatX = 1, repeatY = 1 } = {}) {
  const size = 1024;
  const aCanvas = makeCanvas(size);
  const bCanvas = makeCanvas(size);
  const rCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');
  const rand = makeSeededRand(882193);

  const plankCount = 10;
  const plankH = size / plankCount;
  const tones = ['#3d2516', '#331e12', '#472c1a', '#2e1b10', '#412818'];

  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, size, size);

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    // Two staggered board lengths per row wrapped seamlessly
    const splitA = Math.floor(size * (0.22 + ((p * 0.37) % 0.56)));
    const splitB = (splitA + Math.floor(size * 0.48)) % size;
    const segments = [
      { x: 0, w: splitA, tone: tones[p % tones.length], r: 122 + Math.floor(rand() * 36) },
      { x: splitA, w: size - splitA, tone: tones[(p + 2) % tones.length], r: 130 + Math.floor(rand() * 38) },
    ];

    for (const seg of segments) {
      aCtx.fillStyle = seg.tone;
      aCtx.fillRect(seg.x, y0, seg.w, plankH);
      rCtx.fillStyle = `rgb(${seg.r}, ${seg.r}, ${seg.r})`;
      rCtx.fillRect(seg.x, y0, seg.w, plankH);
    }

    // Fine seamless horizontal wood grain waves & pores
    for (let g = 0; g < 48; g++) {
      const gy = y0 + 4 + rand() * (plankH - 8);
      const dark = rand() > 0.32;
      aCtx.strokeStyle = dark ? 'rgba(12, 6, 3, 0.34)' : 'rgba(116, 74, 42, 0.2)';
      aCtx.lineWidth = 0.9 + rand() * 1.6;
      bCtx.strokeStyle = dark ? 'rgba(104, 104, 104, 0.34)' : 'rgba(162, 162, 162, 0.26)';
      bCtx.lineWidth = aCtx.lineWidth;

      const wave = (rand() - 0.5) * 7;
      for (const ctx of [aCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(size * 0.33, gy + wave, size * 0.66, gy - wave, size, gy);
        ctx.stroke();
      }
    }

    // Natural wood knots on alternating planks
    if (p % 2 === 0) {
      const kx = (splitB + 110) % (size - 160) + 80;
      const ky = y0 + plankH * (0.35 + (p % 3) * 0.14);
      for (let ring = 4; ring >= 1; ring--) {
        aCtx.strokeStyle = ring === 1 ? 'rgba(10, 5, 2, 0.65)' : 'rgba(18, 9, 4, 0.35)';
        aCtx.lineWidth = 1.6;
        aCtx.beginPath();
        aCtx.ellipse(kx, ky, ring * 6.5, ring * 2.6, 0.08, 0, Math.PI * 2);
        aCtx.stroke();

        bCtx.strokeStyle = 'rgba(72, 72, 72, 0.42)';
        bCtx.lineWidth = 1.4;
        bCtx.beginPath();
        bCtx.ellipse(kx, ky, ring * 6.5, ring * 2.6, 0.08, 0, Math.PI * 2);
        bCtx.stroke();
      }
    }

    // Recessed chamfered plank seam (edge + soft bevel highlight)
    aCtx.fillStyle = 'rgba(7, 4, 2, 0.9)';
    aCtx.fillRect(0, y0, size, 3.5);
    aCtx.fillStyle = 'rgba(108, 72, 44, 0.18)';
    aCtx.fillRect(0, y0 + 3.5, size, 2);

    bCtx.fillStyle = '#1c1c1c';
    bCtx.fillRect(0, y0, size, 4);
    rCtx.fillStyle = '#ebebeb';
    rCtx.fillRect(0, y0, size, 4);

    // Butt joint + hand-forged iron nail pegs
    for (const jx of [splitA, splitB]) {
      aCtx.fillStyle = 'rgba(7, 4, 2, 0.88)';
      aCtx.fillRect(jx, y0, 3.5, plankH);
      bCtx.fillStyle = '#202020';
      bCtx.fillRect(jx, y0, 4, plankH);
      rCtx.fillStyle = '#e8e8e8';
      rCtx.fillRect(jx, y0, 4, plankH);

      aCtx.fillStyle = 'rgba(12, 10, 9, 0.8)';
      for (const ny of [y0 + plankH * 0.28, y0 + plankH * 0.72]) {
        aCtx.beginPath();
        aCtx.arc(jx - 10, ny, 2.6, 0, Math.PI * 2);
        aCtx.arc(jx + 12, ny, 2.6, 0, Math.PI * 2);
        aCtx.fill();
      }
    }
  }

  // Seamless dusty foot-traffic patina wrapped cleanly across tile edges
  for (let d = 0; d < 24; d++) {
    const dx = rand() * size;
    const dy = rand() * size;
    const dr = 34 + rand() * 58;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = dx + ox;
        const cy = dy + oy;
        if (cx + dr < 0 || cx - dr > size || cy + dr < 0 || cy - dr > size) continue;
        const g = aCtx.createRadialGradient(cx, cy, 4, cx, cy, dr);
        g.addColorStop(0, d % 3 === 0 ? 'rgba(15, 10, 7, 0.26)' : 'rgba(90, 68, 48, 0.1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        aCtx.fillStyle = g;
        aCtx.beginPath();
        aCtx.arc(cx, cy, dr, 0, Math.PI * 2);
        aCtx.fill();
      }
    }
  }

  return setupRepeatedPBR(aCanvas, bCanvas, rCanvas, repeatX, repeatY);
}

/**
 * Heritage Chettinad / Athangudi handmade palace floor tiles (1024x1024 seamless PBR)
 * for the Grand Hall foyer & Nagavalli's Classical Dance Room.
 */
export function createAthangudiFloorTextures({ repeatX = 1, repeatY = 1 } = {}) {
  const size = 1024;
  const aCanvas = makeCanvas(size);
  const bCanvas = makeCanvas(size);
  const rCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');
  const rand = makeSeededRand(551923);

  const grid = 4;
  const tile = size / grid;

  // Mortar base
  aCtx.fillStyle = '#181411';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, size, size);

  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      const tx = col * tile;
      const ty = row * tile;
      const pad = 4;
      const inner = tile - pad * 2;
      const cx = tx + tile / 2;
      const cy = ty + tile / 2;
      const isCrimsonTile = (row + col) % 2 === 0;

      // Hand-poured Athangudi base fill
      aCtx.fillStyle = isCrimsonTile ? '#4d1917' : '#26211d';
      aCtx.fillRect(tx + pad, ty + pad, inner, inner);

      bCtx.fillStyle = '#929292';
      bCtx.fillRect(tx + pad, ty + pad, inner, inner);

      // Satin aged cement glaze with worn polish variation (avoids flashlight glare blowout)
      const centerR = 136 + Math.floor(rand() * 26);
      const rGrad = rCtx.createRadialGradient(cx, cy, 10, cx, cy, inner * 0.65);
      rGrad.addColorStop(0, `rgb(${centerR}, ${centerR}, ${centerR})`);
      rGrad.addColorStop(1, 'rgb(148, 148, 148)');
      rCtx.fillStyle = rGrad;
      rCtx.fillRect(tx + pad, ty + pad, inner, inner);

      // Subtle Athangudi ornamental inlay border + traditional diamond lotus motif
      aCtx.strokeStyle = isCrimsonTile ? '#7a5f3e' : '#58201d';
      aCtx.lineWidth = 6;
      aCtx.strokeRect(tx + pad + 14, ty + pad + 14, inner - 28, inner - 28);

      aCtx.strokeStyle = '#6f5c43';
      aCtx.lineWidth = 2.5;
      aCtx.strokeRect(tx + pad + 26, ty + pad + 26, inner - 52, inner - 52);

      // Diagonal geometric quatrefoil / kolam-style octagon in tile center
      const rad = inner * 0.28;
      aCtx.fillStyle = isCrimsonTile ? '#231b16' : '#59201c';
      aCtx.beginPath();
      aCtx.moveTo(cx, cy - rad);
      aCtx.lineTo(cx + rad, cy);
      aCtx.lineTo(cx, cy + rad);
      aCtx.lineTo(cx - rad, cy);
      aCtx.closePath();
      aCtx.fill();

      aCtx.strokeStyle = '#7c6747';
      aCtx.lineWidth = 3;
      aCtx.stroke();

      // Inner rotated lotus square & cream dot rosette
      const s = rad * 0.56;
      aCtx.fillStyle = '#6b563a';
      aCtx.fillRect(cx - s, cy - s, s * 2, s * 2);

      aCtx.fillStyle = isCrimsonTile ? '#7f6d53' : '#2a221d';
      aCtx.beginPath();
      aCtx.arc(cx, cy, rad * 0.22, 0, Math.PI * 2);
      aCtx.fill();

      // Corner accent triangles
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const px = cx + sx * (inner * 0.5 - 14);
          const py = cy + sy * (inner * 0.5 - 14);
          aCtx.fillStyle = '#66543c';
          aCtx.beginPath();
          aCtx.arc(px, py, 6, 0, Math.PI * 2);
          aCtx.fill();
        }
      }

      // Aged cracks & scuffs on selected tiles
      if (rand() > 0.52) {
        aCtx.strokeStyle = 'rgba(12, 9, 7, 0.58)';
        aCtx.lineWidth = 1.6;
        bCtx.strokeStyle = '#383838';
        bCtx.lineWidth = 2.0;
        const sx0 = tx + 24 + rand() * (inner - 48);
        const sy0 = ty + 24 + rand() * (inner - 48);
        for (const ctx of [aCtx, bCtx]) {
          ctx.beginPath();
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx0 + (rand() - 0.5) * 75, sy0 + (rand() - 0.5) * 75);
          ctx.lineTo(sx0 + (rand() - 0.5) * 110, sy0 + (rand() - 0.5) * 110);
          ctx.stroke();
        }
      }
    }
  }

  // Fine mineral grain & aged grime patina across tiles
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(18, 13, 10, 0.16)' : 'rgba(160, 140, 112, 0.08)';
    aCtx.fillRect(x, y, 2, 2);
  }

  for (let d = 0; d < 20; d++) {
    const dx = rand() * size;
    const dy = rand() * size;
    const dr = 36 + rand() * 64;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = dx + ox;
        const cy = dy + oy;
        if (cx + dr < 0 || cx - dr > size || cy + dr < 0 || cy - dr > size) continue;
        const g = aCtx.createRadialGradient(cx, cy, 4, cx, cy, dr);
        g.addColorStop(0, 'rgba(14, 10, 8, 0.25)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        aCtx.fillStyle = g;
        aCtx.beginPath();
        aCtx.arc(cx, cy, dr, 0, Math.PI * 2);
        aCtx.fill();
      }
    }
  }

  return setupRepeatedPBR(aCanvas, bCanvas, rCanvas, repeatX, repeatY);
}

/**
 * Carved dark teak coffered dado wainscoting texture for lower haveli walls & doors.
 */
export function createHaveliWainscotTextures({ repeatX = 1, repeatY = 1 } = {}) {
  const size = 512;
  const aCanvas = makeCanvas(size);
  const bCanvas = makeCanvas(size);
  const rCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');
  const rand = makeSeededRand(331904);

  aCtx.fillStyle = '#2d1c12';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#929292';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, size, size);

  // Subtle vertical wood grain
  for (let g = 0; g < 180; g++) {
    const gx = rand() * size;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(12, 7, 4, 0.22)' : 'rgba(84, 54, 34, 0.14)';
    aCtx.fillRect(gx, 0, 1 + rand() * 2, size);
  }

  // 4 coffered raised/recessed heritage panel frames across width
  const cols = 4;
  const cellW = size / cols;
  const padX = 18;
  const padY = 34;

  for (let c = 0; c < cols; c++) {
    const x = c * cellW + padX;
    const y = padY;
    const w = cellW - padX * 2;
    const h = size - padY * 2;

    // Outer recessed bevel groove
    aCtx.strokeStyle = 'rgba(8, 5, 3, 0.85)';
    aCtx.lineWidth = 4;
    aCtx.strokeRect(x, y, w, h);

    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 5;
    bCtx.strokeRect(x, y, w, h);

    // Inner raised beveled panel face
    aCtx.fillStyle = '#362216';
    aCtx.fillRect(x + 8, y + 8, w - 16, h - 16);
    bCtx.fillStyle = '#bdbdbd';
    bCtx.fillRect(x + 8, y + 8, w - 16, h - 16);

    aCtx.strokeStyle = 'rgba(96, 62, 38, 0.42)';
    aCtx.lineWidth = 2;
    aCtx.strokeRect(x + 8, y + 8, w - 16, h - 16);
  }

  // Top & bottom trim moldings
  aCtx.fillStyle = '#21140d';
  aCtx.fillRect(0, 0, size, 18);
  aCtx.fillRect(0, size - 18, size, 18);
  bCtx.fillStyle = '#d4d4d4';
  bCtx.fillRect(0, 0, size, 18);
  bCtx.fillRect(0, size - 18, size, 18);

  return setupRepeatedPBR(aCanvas, bCanvas, rCanvas, repeatX, repeatY);
}

/**
 * Damp hand-cut laterite & dark granite flagstone masonry texture (1024x1024 seamless PBR)
 * for the basement vault floor, damp stone walls, & stairs.
 */
export function createBasementStoneTextures({ repeatX = 1, repeatY = 1 } = {}) {
  const size = 1024;
  const aCanvas = makeCanvas(size);
  const bCanvas = makeCanvas(size);
  const rCanvas = makeCanvas(size);
  const aCtx = aCanvas.getContext('2d');
  const bCtx = bCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');
  const rand = makeSeededRand(712031);

  aCtx.fillStyle = '#151311';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  const rows = 6;
  const rowH = size / rows;
  const stonePalette = ['#322b25', '#2a2521', '#382e26', '#25221e', '#2f2924'];

  for (let r = 0; r < rows; r++) {
    const y = r * rowH + 4;
    const h = rowH - 8;
    const offset = (r % 2) * 112;
    const blocks = 4;
    const bw = size / blocks;

    for (let b = -1; b <= blocks; b++) {
      const x = b * bw + offset + 4;
      const w = bw - 8;
      aCtx.fillStyle = stonePalette[Math.floor(rand() * stonePalette.length)];
      aCtx.fillRect(x, y, w, h);

      // Subtle bevel edge on stone slabs
      aCtx.strokeStyle = 'rgba(92, 82, 72, 0.2)';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(x + 2, y + 2, w - 4, h - 4);

      const bumpBase = 132 + Math.floor(rand() * 36);
      bCtx.fillStyle = `rgb(${bumpBase}, ${bumpBase}, ${bumpBase})`;
      bCtx.fillRect(x, y, w, h);

      const roughBase = 158 + Math.floor(rand() * 36);
      rCtx.fillStyle = `rgb(${roughBase}, ${roughBase}, ${roughBase})`;
      rCtx.fillRect(x, y, w, h);
    }
  }

  // Chiselled laterite pores & rock speckle
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = rand() > 0.78 ? 3 : 2;
    aCtx.fillStyle = rand() > 0.5 ? 'rgba(96, 84, 72, 0.16)' : 'rgba(8, 8, 8, 0.3)';
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(205, 205, 205, 0.22)' : 'rgba(34, 34, 34, 0.25)';
    aCtx.fillRect(x, y, sz, sz);
    bCtx.fillRect(x, y, sz, sz);
  }

  // Damp moss & specular wet seepage patches (wrapped seamlessly)
  for (let m = 0; m < 22; m++) {
    const mx = rand() * size;
    const my = rand() * size;
    const mr = 42 + rand() * 78;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = mx + ox;
        const cy = my + oy;
        if (cx + mr < 0 || cx - mr > size || cy + mr < 0 || cy - mr > size) continue;
        const mg = aCtx.createRadialGradient(cx, cy, 4, cx, cy, mr);
        mg.addColorStop(0, m % 2 === 0 ? 'rgba(15, 24, 15, 0.34)' : 'rgba(8, 9, 10, 0.44)');
        mg.addColorStop(1, 'rgba(0,0,0,0)');
        aCtx.fillStyle = mg;
        aCtx.beginPath();
        aCtx.arc(cx, cy, mr, 0, Math.PI * 2);
        aCtx.fill();

        const rg = rCtx.createRadialGradient(cx, cy, 4, cx, cy, mr);
        rg.addColorStop(0, 'rgba(54, 54, 54, 0.72)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        rCtx.fillStyle = rg;
        rCtx.beginPath();
        rCtx.arc(cx, cy, mr, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  }

  return setupRepeatedPBR(aCanvas, bCanvas, rCanvas, repeatX, repeatY);
}

/**
 * Aged crimson-and-gold woven runner/room carpet texture.
 */
export function createOrnateRugTexture() {
  const size = 512;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const rand = makeSeededRand(990412);

  // Deep faded crimson wool base
  ctx.fillStyle = '#471217';
  ctx.fillRect(0, 0, size, size);

  // Outer indigo/gold heritage frame
  ctx.strokeStyle = '#181e2c';
  ctx.lineWidth = 34;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  ctx.strokeStyle = '#9c7838';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, size - 24, size - 24);
  ctx.strokeRect(42, 42, size - 84, size - 84);

  // Border diamond filigree
  ctx.fillStyle = '#a8833e';
  for (let i = 36; i <= size - 36; i += 28) {
    for (const [cx, cy] of [
      [i, 24],
      [i, size - 24],
      [24, i],
      [size - 24, i],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx + 5, cy);
      ctx.lineTo(cx, cy + 5);
      ctx.lineTo(cx - 5, cy);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Central diamond medallions along runner axis
  for (const cy of [size * 0.25, size * 0.5, size * 0.75]) {
    ctx.fillStyle = '#1a1f2d';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, cy - 54);
    ctx.lineTo(size * 0.5 + 82, cy);
    ctx.lineTo(size * 0.5, cy + 54);
    ctx.lineTo(size * 0.5 - 82, cy);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#a57f3d';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // Fine woven carpet grain & dusty age stains
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 220, 180, 0.05)' : 'rgba(10, 4, 4, 0.16)';
    ctx.fillRect(rand() * size, rand() * size, 2, 1);
  }
  for (let s = 0; s < 14; s++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const sr = 28 + rand() * 54;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    g.addColorStop(0, 'rgba(16, 12, 10, 0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }

  return finalizeTexture(canvas, 1, 1);
}

/**
 * Creates a wrapping 3D falling rain streak system using THREE.LineSegments.
 */
export function createRainSystem({
  count = 650,
  area = { x: 26, y: 16, z: 32 },
  speed = 18,
  slantX = -0.35,
  streakLength = 0.55,
  opacity = 0.36,
} = {}) {
  const positions = new Float32Array(count * 6);
  const offsets = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const ox = (Math.random() - 0.5) * area.x;
    const oy = Math.random() * area.y;
    const oz = (Math.random() - 0.5) * area.z;
    offsets[i * 3] = ox;
    offsets[i * 3 + 1] = oy;
    offsets[i * 3 + 2] = oz;

    const p = i * 6;
    positions[p] = ox;
    positions[p + 1] = oy;
    positions[p + 2] = oz;
    positions[p + 3] = ox + slantX * streakLength;
    positions[p + 4] = oy + streakLength;
    positions[p + 5] = oz;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.LineBasicMaterial({
    color: 0x9bb0cc,
    transparent: true,
    opacity,
    depthWrite: false,
  });

  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;

  function update(dt, anchorPos) {
    const posAttr = geometry.getAttribute('position');
    const arr = posAttr.array;

    for (let i = 0; i < count; i++) {
      const o = i * 3;
      offsets[o + 1] -= speed * dt;
      offsets[o] += slantX * speed * 0.25 * dt;

      if (offsets[o + 1] < 0) {
        offsets[o + 1] += area.y;
        offsets[o] = (Math.random() - 0.5) * area.x;
        offsets[o + 2] = (Math.random() - 0.5) * area.z;
      }

      const wx = anchorPos.x + offsets[o];
      const wy = Math.max(0, anchorPos.y - 2) + offsets[o + 1];
      const wz = anchorPos.z + offsets[o + 2];

      const p = i * 6;
      arr[p] = wx;
      arr[p + 1] = wy;
      arr[p + 2] = wz;
      arr[p + 3] = wx + slantX * streakLength;
      arr[p + 4] = wy + streakLength;
      arr[p + 5] = wz;
    }
    posAttr.needsUpdate = true;
  }

  return { mesh: lines, update };
}

function createForkedBoltTexture(seed = 0) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // Recursive jagged branch drawer with luminous outer bloom + bright white core
  const drawBranch = (x, y, dx, dy, steps, width, depth) => {
    const pts = [{ x, y }];
    let cx = x;
    let cy = y;
    for (let i = 1; i <= steps; i++) {
      cx += dx + (Math.random() - 0.5) * (24 / (depth + 1));
      cy += dy + Math.random() * 6;
      pts.push({ x: cx, y: cy });

      // Spawn secondary forks off the main trunk
      if (depth < 2 && i > 1 && i < steps - 1 && Math.random() < (depth === 0 ? 0.38 : 0.25)) {
        const side = Math.random() < 0.5 ? -1 : 1;
        drawBranch(
          cx,
          cy,
          side * (8 + Math.random() * 14),
          dy * 0.78,
          Math.max(3, Math.floor(steps * 0.45)),
          width * 0.52,
          depth + 1
        );
      }
    }

    const strokePath = (strokeStyle, lineWidth, blur = 0) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.shadowColor = '#7ab8ff';
      ctx.shadowBlur = blur;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    };

    strokePath('rgba(90, 165, 255, 0.32)', width * 5.2, 22);
    strokePath('rgba(175, 218, 255, 0.68)', width * 2.2, 10);
    strokePath('rgba(255, 255, 255, 0.98)', width, 4);
  };

  // Start slightly off-center at top cloud base and strike downward
  const startX = w * 0.5 + ((seed % 3) - 1) * 18;
  drawBranch(startX, 18, (Math.random() - 0.5) * 4, 30, 14, 3.2, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCloudFlashTexture() {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half * 0.9, 8, half, half, half);
  grad.addColorStop(0, 'rgba(215, 234, 255, 0.92)');
  grad.addColorStop(0.32, 'rgba(120, 168, 238, 0.46)');
  grad.addColorStop(0.7, 'rgba(48, 76, 130, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a realistic forked-lightning thunderstorm system with cloud sheet glow,
 * shadow-casting storm flash illumination, sky/fog brightening, and delayed thunder.
 */
export function createLightningSystem(
  scene,
  { initialDelay = 2.6, minInterval = 7.5, maxInterval = 14.5, onThunder } = {}
) {
  const baseBg = scene.background ? scene.background.clone() : new THREE.Color(0x040508);
  const baseFog = scene.fog ? scene.fog.color.clone() : baseBg.clone();
  const flashSkyColor = new THREE.Color(0x31496e);

  const flashLight = new THREE.DirectionalLight(0xd4e7ff, 0);
  flashLight.position.set(14, 34, -22);
  configureSoftShadow(flashLight, {
    mapSize: 1024,
    radius: 2.5,
    bias: -0.0005,
    normalBias: 0.03,
    near: 1,
    far: 95,
    frustum: 28,
  });
  flashLight.castShadow = false;
  scene.add(flashLight, flashLight.target);

  // 4 distinct procedural forked bolt textures rotated across strikes
  const boltTextures = [0, 1, 2, 3].map((i) => createForkedBoltTexture(i));
  const boltMat = new THREE.MeshBasicMaterial({
    map: boltTextures[0],
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    depthWrite: false,
  });
  const boltPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 36), boltMat);
  boltPlane.visible = false;
  boltPlane.frustumCulled = false;
  scene.add(boltPlane);

  // Sheet-lightning storm cloud bloom above the strike
  const cloudMat = new THREE.SpriteMaterial({
    map: createCloudFlashTexture(),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    fog: false,
    depthWrite: false,
  });
  const cloudGlow = new THREE.Sprite(cloudMat);
  cloudGlow.scale.set(56, 30, 1);
  cloudGlow.visible = false;
  cloudGlow.frustumCulled = false;
  scene.add(cloudGlow);

  let nextStrikeIn = initialDelay;
  let flashTimer = -1;
  let thunderTimeout = null;
  const flashDuration = 0.64;

  function triggerStrike(anchorPos, outdoor, muted) {
    flashTimer = 0;
    const ax = anchorPos?.x ?? 0;
    const az = anchorPos?.z ?? 0;
    const strikeX = ax + (Math.random() - 0.5) * 38;
    const strikeZ = az - (44 + Math.random() * 18);

    // Pick a fresh forked bolt variation and optional horizontal flip
    boltMat.map = boltTextures[Math.floor(Math.random() * boltTextures.length)];
    boltMat.needsUpdate = true;
    boltPlane.scale.x = Math.random() < 0.5 ? 1 : -1;
    boltPlane.position.set(strikeX, 20, strikeZ);
    boltPlane.lookAt(ax, 6, az);

    cloudGlow.position.set(strikeX, 31, strikeZ - 2);

    flashLight.position.set(strikeX, 34, strikeZ + 18);
    flashLight.target.position.set(ax, 0, az - 10);
    flashLight.target.updateMatrixWorld();

    if (!muted) {
      clearTimeout(thunderTimeout);
      const delayMs = 240 + Math.random() * 520;
      const vol = outdoor ? 0.85 : 0.36;
      thunderTimeout = setTimeout(() => {
        onThunder?.(vol);
      }, delayMs);
    }
  }

  function update(dt, { anchorPos, outdoor = true, muted = false } = {}) {
    nextStrikeIn -= dt;
    if (nextStrikeIn <= 0) {
      nextStrikeIn = minInterval + Math.random() * (maxInterval - minInterval);
      triggerStrike(anchorPos, outdoor, muted);
    }

    if (flashTimer >= 0) {
      flashTimer += dt;
      if (flashTimer >= flashDuration) {
        flashTimer = -1;
        flashLight.intensity = 0;
        flashLight.castShadow = false;
        boltPlane.visible = false;
        boltMat.opacity = 0;
        cloudGlow.visible = false;
        cloudMat.opacity = 0;
        scene.background?.copy(baseBg);
        if (scene.fog) scene.fog.color.copy(baseFog);
        return;
      }

      // Realistic cloud-discharge envelope: pre-glow -> blinding return stroke -> secondary restrike -> decay
      const t = flashTimer / flashDuration;
      let boltPower = 0;
      let cloudPower = 0;
      if (t < 0.08) {
        cloudPower = (t / 0.08) * 0.45;
      } else if (t < 0.22) {
        const p = Math.sin(((t - 0.08) / 0.14) * Math.PI);
        boltPower = p;
        cloudPower = Math.max(0.35, p);
      } else if (t >= 0.28 && t < 0.46) {
        const p = Math.sin(((t - 0.28) / 0.18) * Math.PI) * 0.78;
        boltPower = p;
        cloudPower = p * 0.9;
      } else if (t >= 0.46) {
        const tail = Math.max(0, 1 - (t - 0.46) / 0.54);
        boltPower = tail * tail * 0.22;
        cloudPower = tail * tail * 0.48;
      }

      const envScale = outdoor ? 1.0 : 0.14;
      flashLight.intensity = Math.max(boltPower, cloudPower * 0.65) * 7.8 * envScale;
      flashLight.castShadow =
        getQualityProfile().lightningCastShadow && outdoor && flashLight.intensity > 0.8;

      boltPlane.visible = outdoor && boltPower > 0.08;
      boltMat.opacity = Math.min(1, boltPower * 1.15);

      cloudGlow.visible = outdoor && cloudPower > 0.04;
      cloudMat.opacity = Math.min(0.92, cloudPower * 0.95);

      const skyMix = Math.max(boltPower * 0.85, cloudPower * 0.65) * envScale;
      if (scene.background) {
        scene.background.copy(baseBg).lerp(flashSkyColor, skyMix);
      }
      if (scene.fog) {
        scene.fog.color.copy(baseFog).lerp(flashSkyColor, skyMix * 0.9);
      }
    }
  }

  function dispose() {
    clearTimeout(thunderTimeout);
    thunderTimeout = null;
    flashLight.intensity = 0;
    flashLight.castShadow = false;
    boltPlane.visible = false;
    cloudGlow.visible = false;
    scene.background?.copy(baseBg);
    if (scene.fog) scene.fog.color.copy(baseFog);
    for (const tex of boltTextures) {
      tex.dispose();
    }
    cloudMat.map?.dispose();
  }

  return { update, dispose };
}

function createMoonDiscTexture() {
  const size = 512;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const drawFallback = () => {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 4, 0, Math.PI * 2);
    ctx.clip();

    const base = ctx.createRadialGradient(half - 40, half - 40, 20, half, half, half);
    base.addColorStop(0, '#f2f6ff');
    base.addColorStop(0.7, '#cdd8ea');
    base.addColorStop(1, '#8c9ab5');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  };

  drawFallback();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 3, 0, Math.PI * 2);
    ctx.clip();

    // Crop out the thin dark border around the circular moon photo
    const crop = 0.055;
    const sx = img.width * crop;
    const sy = img.height * crop;
    const sw = img.width * (1 - crop * 2);
    const sh = img.height * (1 - crop * 2);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

    // Subtle cool silver-blue tint and soft limb darkening to blend into the night sky
    ctx.fillStyle = 'rgba(170, 198, 240, 0.14)';
    ctx.fillRect(0, 0, size, size);

    const limb = ctx.createRadialGradient(half, half, half * 0.72, half, half, half);
    limb.addColorStop(0, 'rgba(0, 0, 0, 0)');
    limb.addColorStop(1, 'rgba(8, 14, 28, 0.42)');
    ctx.fillStyle = limb;
    ctx.fillRect(0, 0, size, size);

    ctx.restore();
    tex.needsUpdate = true;
  };
  img.src = '/textures/moon.jpg';

  return tex;
}

function createMoonHaloTexture() {
  const size = 128;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, 'rgba(180, 206, 255, 0.55)');
  grad.addColorStop(0.35, 'rgba(130, 164, 224, 0.22)');
  grad.addColorStop(1, 'rgba(80, 110, 170, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Configures soft PCF shadows consistently across Directional, Spot, and Point lights.
 */
export function configureSoftShadow(
  light,
  {
    mapSize = 1024,
    radius = 2.5,
    bias = -0.0005,
    normalBias = 0.02,
    near = 0.5,
    far = 60,
    frustum = 24,
  } = {}
) {
  const profile = getQualityProfile();
  const effectiveMapSize = Math.min(mapSize, profile.shadowMapSize);
  light.castShadow = profile.shadowsEnabled;
  light.shadow.mapSize.set(effectiveMapSize, effectiveMapSize);
  light.shadow.radius = radius;
  light.shadow.bias = bias;
  light.shadow.normalBias = normalBias;

  if (light.shadow.camera) {
    light.shadow.camera.near = near;
    light.shadow.camera.far = far;
    if (light.shadow.camera.isOrthographicCamera) {
      light.shadow.camera.left = -frustum;
      light.shadow.camera.right = frustum;
      light.shadow.camera.top = frustum;
      light.shadow.camera.bottom = -frustum;
    }
    light.shadow.camera.updateProjectionMatrix();
  }
}

/**
 * Adds a distant glowing moon, atmospheric halo, and soft cool moonlight to an outdoor scene.
 */
export function createMoonSystem(
  scene,
  {
    offset = { x: -20, y: 24, z: -72 },
    lightOffset = null,
    radius = 3.2,
    intensity = 0.5,
  } = {}
) {
  const lOffset = lightOffset ?? offset;
  const moonGroup = new THREE.Group();

  const discMat = new THREE.MeshBasicMaterial({
    map: createMoonDiscTexture(),
    transparent: true,
    fog: false,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), discMat);

  const haloMat = new THREE.SpriteMaterial({
    map: createMoonHaloTexture(),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    fog: false,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(radius * 5.2, radius * 5.2, 1);

  moonGroup.add(halo, disc);
  moonGroup.position.set(offset.x, offset.y, offset.z);
  scene.add(moonGroup);

  const moonLight = new THREE.DirectionalLight(0x88a8dc, intensity);
  moonLight.position.set(lOffset.x, lOffset.y, lOffset.z);
  configureSoftShadow(moonLight, {
    mapSize: 1024,
    radius: 2.5,
    bias: -0.0005,
    normalBias: 0.03,
    near: 1,
    far: 95,
    frustum: 28,
  });
  scene.add(moonLight, moonLight.target);

  function update(anchorPos, outdoor = true) {
    const profile = getQualityProfile();
    moonGroup.visible = outdoor;
    moonLight.intensity = outdoor ? intensity : 0.04;
    moonLight.castShadow = outdoor && profile.moonCastShadow;

    if (!anchorPos) return;
    moonGroup.position.set(
      anchorPos.x + offset.x,
      offset.y,
      anchorPos.z + offset.z
    );
    moonGroup.lookAt(anchorPos.x, anchorPos.y, anchorPos.z);

    moonLight.position.set(
      anchorPos.x + lOffset.x,
      lOffset.y,
      anchorPos.z + lOffset.z
    );
    moonLight.target.position.set(anchorPos.x, 2, anchorPos.z - 12);
    moonLight.target.updateMatrixWorld();
  }

  return { group: moonGroup, light: moonLight, update };
}

/**
 * Creates a GPU-animated instanced procedural grass field using tapered/curved blade
 * geometry and MeshStandardMaterial shader hooks so blades react to headlights,
 * moonlight, lightning flashes, soft shadows, and exponential fog.
 */
export function createProceduralGrassField({
  count = null,
  grassWidth = 0.09,
  grassHeight = 1.45,
  roadHalfWidth = 3.85,
  fieldHalfWidth = 17.5,
  zStart = 4,
  zEnd = -192,
  windStrength = 2.2,
  windSpeed = 1.35,
  swayAmount = 0.85,
} = {}) {
  const profile = getQualityProfile();
  const effectiveCount = count ?? profile.grassCount;
  const segments = profile.grassSegments;

  const baseGeo = new THREE.PlaneGeometry(grassWidth, grassHeight, 1, segments);
  baseGeo.translate(0, grassHeight / 2, 0);

  // Piecewise X-taper & quadratic Z-curve matching procedural grass blade shape
  const posAttr = baseGeo.attributes.position;
  const posArr = posAttr.array;
  for (let i = 0; i < posArr.length; i += 3) {
    const y = posArr[i + 1];
    const h = y / grassHeight;
    let taper = 1.0;
    if (h >= 0.3 && h < 0.7) {
      taper = 1.0 - (h - 0.3) * 1.5;
    } else if (h >= 0.7) {
      taper = 0.4 - (h - 0.7) * 1.3;
    }
    posArr[i] *= Math.max(0.05, taper);
    posArr[i + 2] += h * h * 0.1 * grassWidth;
  }
  posAttr.needsUpdate = true;

  // Copy into an InstancedBufferGeometry-friendly setup on BufferGeometry
  const phases = new Float32Array(effectiveCount);
  const amplitudes = new Float32Array(effectiveCount);
  const colorVars = new Float32Array(effectiveCount);

  for (let i = 0; i < effectiveCount; i++) {
    phases[i] = Math.random() * Math.PI * 2;
    amplitudes[i] = 0.5 + Math.random() * 0.5;
    colorVars[i] = Math.random();
  }

  baseGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  baseGeo.setAttribute('aAmplitude', new THREE.InstancedBufferAttribute(amplitudes, 1));
  baseGeo.setAttribute('aColorVar', new THREE.InstancedBufferAttribute(colorVars, 1));

  const uniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: windStrength },
    uWindSpeed: { value: windSpeed },
    uSwayAmount: { value: swayAmount },
  };

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const heightStr = grassHeight.toFixed(2);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWindStrength = uniforms.uWindStrength;
    shader.uniforms.uWindSpeed = uniforms.uWindSpeed;
    shader.uniforms.uSwayAmount = uniforms.uSwayAmount;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindSpeed;
        uniform float uSwayAmount;
        attribute float aPhase;
        attribute float aAmplitude;
        attribute float aColorVar;
        varying float vHeightRatio;
        varying float vColorVar;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vHeightRatio = clamp(position.y / ${heightStr}, 0.0, 1.0);
        vColorVar = aColorVar;
        float hPow = vHeightRatio * vHeightRatio;
        float windEffect = sin(uTime * uWindSpeed + aPhase) * uWindStrength * hPow;
        float swayEffect = cos(uTime * uWindSpeed * 0.7 + aPhase * 1.3) * uSwayAmount * hPow;
        float microWind = sin(uTime * uWindSpeed * 2.3 + aPhase * 0.7) * uWindStrength * 0.3 * hPow;
        transformed.x += (windEffect + microWind) * aAmplitude * hPow;
        transformed.z += swayEffect * aAmplitude * 0.6 * hPow;
        float totalBend = abs(windEffect + microWind) + abs(swayEffect);
        transformed.y *= max(0.45, 1.0 - totalBend * 0.1 * hPow);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vHeightRatio;
        varying float vColorVar;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Linear RGB matched to dark farmland soil (0x0c100a) and crop stalks (0x131910)
        vec3 rootCol = vec3(0.004, 0.006, 0.003);
        vec3 baseCol = vec3(0.008, 0.013, 0.006);
        vec3 midCol  = vec3(0.015, 0.024, 0.009);
        vec3 tipCol  = vec3(0.026, 0.036, 0.013);
        vec3 bladeCol = mix(rootCol, baseCol, smoothstep(0.0, 0.25, vHeightRatio));
        bladeCol = mix(bladeCol, midCol, smoothstep(0.25, 0.7, vHeightRatio));
        bladeCol = mix(bladeCol, tipCol, smoothstep(0.7, 1.0, vHeightRatio));
        bladeCol *= (0.78 + vColorVar * 0.44);
        diffuseColor.rgb *= bladeCol;`
      );
  };
  material.customProgramCacheKey = () => 'procedural-grass-v1';

  const mesh = new THREE.InstancedMesh(baseGeo, material, effectiveCount);
  mesh.receiveShadow = profile.shadowsEnabled;
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < effectiveCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    // Bias grass density denser near road shoulders while still filling outer farmland
    const dist = roadHalfWidth + Math.pow(Math.random(), 1.35) * (fieldHalfWidth - roadHalfWidth);
    const x = side * dist;
    const z = zEnd + Math.random() * (zStart - zEnd);
    const scale = 0.65 + Math.random() * 0.75;

    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale * (0.85 + Math.random() * 0.45), scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;

  function update(elapsed) {
    uniforms.uTime.value = elapsed;
  }

  return { mesh, update };
}

/**
 * Builds varied multi-style procedural trees (pine, gnarled broadleaf, dead twisted,
 * and tall cypress) with shared bark/foliage materials, height variations, and soft shadows.
 * @param {THREE.Scene} scene
 * @param {Array<{ x: number, z: number, style?: string, heightScale?: number, widthScale?: number }>} placements
 */
export function createProceduralTrees(scene, placements) {
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0xb8a392,
    map: createWoodTexture(1, 3, '#2d1e15'),
    roughness: 0.94,
  });

  const pineFoliageMat = new THREE.MeshStandardMaterial({
    color: 0x162417,
    roughness: 0.92,
    flatShading: true,
  });

  const oakFoliageMat = new THREE.MeshStandardMaterial({
    color: 0x1d2916,
    roughness: 0.93,
    flatShading: true,
  });

  const cypressFoliageMat = new THREE.MeshStandardMaterial({
    color: 0x132018,
    roughness: 0.9,
    flatShading: true,
  });

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.28, 1, 7);
  const branchGeo = new THREE.CylinderGeometry(0.05, 0.11, 1, 6);
  const coneGeo = new THREE.ConeGeometry(1, 1, 7);
  const canopyGeo = new THREE.DodecahedronGeometry(1, 0);

  const profile = getQualityProfile();
  const addPart = (parent, geo, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow =
      profile.shadowsEnabled && (profile.treeBranchShadows || geo === trunkGeo);
    mesh.receiveShadow = profile.shadowsEnabled;
    parent.add(mesh);
    return mesh;
  };

  const styles = ['pine', 'gnarled', 'dead', 'cypress'];
  const root = new THREE.Group();

  placements.forEach((p, idx) => {
    const style = p.style ?? styles[idx % styles.length];
    const hScale = p.heightScale ?? (0.65 + Math.random() * 0.85);
    const wScale = p.widthScale ?? (0.8 + Math.random() * 0.45);
    const tree = new THREE.Group();
    tree.position.set(p.x, 0, p.z);
    tree.rotation.y = Math.random() * Math.PI * 2;
    tree.rotation.z = (Math.random() - 0.5) * 0.08;
    tree.rotation.x = (Math.random() - 0.5) * 0.06;

    if (style === 'pine') {
      const trunkH = 3.2 * hScale;
      addPart(tree, trunkGeo, barkMat, wScale, trunkH, wScale, 0, trunkH / 2, 0);

      // 4 stacked flared pine tiers
      const tiers = 4;
      for (let t = 0; t < tiers; t++) {
        const frac = t / (tiers - 1);
        const tierR = (1.9 - frac * 1.05) * wScale;
        const tierH = (2.2 - frac * 0.55) * hScale;
        const tierY = (2.1 + t * 1.35) * hScale;
        addPart(tree, coneGeo, pineFoliageMat, tierR, tierH, tierR, 0, tierY, 0, 0, t * 0.6, 0);
      }
    } else if (style === 'gnarled') {
      const trunkH = 3.6 * hScale;
      addPart(tree, trunkGeo, barkMat, 1.35 * wScale, trunkH, 1.35 * wScale, 0, trunkH / 2, 0);

      // Angled limbs + clustered broadleaf canopy puffs
      const limbSpecs = [
        { ax: 0.45, az: 0.35, len: 2.3, y: 2.9 },
        { ax: -0.4, az: 0.48, len: 2.1, y: 3.1 },
        { ax: 0.2, az: -0.52, len: 2.4, y: 2.7 },
      ];
      for (const limb of limbSpecs) {
        const ly = limb.y * hScale;
        const llen = limb.len * hScale;
        addPart(tree, branchGeo, barkMat, wScale, llen, wScale, limb.az * 0.6, ly + llen * 0.3, limb.ax * 0.6, limb.ax, 0, -limb.az);
        addPart(
          tree,
          canopyGeo,
          oakFoliageMat,
          1.45 * wScale,
          1.1 * hScale,
          1.45 * wScale,
          limb.az * 1.4 * wScale,
          ly + llen * 0.85,
          limb.ax * 1.4 * wScale
        );
      }
      addPart(tree, canopyGeo, oakFoliageMat, 1.85 * wScale, 1.35 * hScale, 1.85 * wScale, 0, trunkH + 1.15 * hScale, 0);
    } else if (style === 'dead') {
      const trunkH = 4.4 * hScale;
      addPart(tree, trunkGeo, barkMat, 1.15 * wScale, trunkH, 1.15 * wScale, 0, trunkH / 2, 0);

      // Skeletal crooked branches reaching upward
      const forks = [
        { rx: 0.52, rz: 0.48, len: 2.4, y: 3.2 },
        { rx: -0.46, rz: -0.5, len: 2.2, y: 3.5 },
        { rx: 0.35, rz: -0.58, len: 1.9, y: 3.9 },
        { rx: -0.58, rz: 0.32, len: 1.7, y: 2.7 },
      ];
      for (const f of forks) {
        const fy = f.y * hScale;
        const flen = f.len * hScale;
        addPart(
          tree,
          branchGeo,
          barkMat,
          wScale,
          flen,
          wScale,
          -Math.sin(f.rz) * flen * 0.35,
          fy + Math.cos(f.rz) * flen * 0.35,
          Math.sin(f.rx) * flen * 0.35,
          f.rx,
          0,
          f.rz
        );
      }
    } else {
      // Tall slender cypress
      const trunkH = 2.6 * hScale;
      addPart(tree, trunkGeo, barkMat, 0.85 * wScale, trunkH, 0.85 * wScale, 0, trunkH / 2, 0);
      addPart(tree, coneGeo, cypressFoliageMat, 1.05 * wScale, 5.8 * hScale, 1.05 * wScale, 0, 4.4 * hScale, 0);
      addPart(tree, coneGeo, cypressFoliageMat, 0.72 * wScale, 3.8 * hScale, 0.72 * wScale, 0, 6.2 * hScale, 0, 0, 0.5, 0);
    }

    root.add(tree);
  });

  scene.add(root);
  return root;
}
