import * as THREE from 'three';

const STORAGE_KEY = 'nagavalli_settings_v1';
const listeners = new Set();

export const QUALITY_PROFILES = {
  low: {
    id: 'low',
    label: 'Low (CPU / Battery)',
    shortLabel: 'CPU/LOW',
    pixelRatioCap: 0.78,
    antialias: false,
    shadowsEnabled: false,
    shadowMapType: THREE.BasicShadowMap,
    shadowMapSize: 256,
    grassCount: 1500,
    grassSegments: 3,
    rainScale: 0.45,
    anisotropy: 1,
    secondaryCandleLights: false,
    treeBranchShadows: false,
    carDualShadowLights: false,
    moonCastShadow: false,
    lightningCastShadow: false,
    clothNormalsSkipFrames: 4,
    clothNormalsMaxDist: 10,
  },
  medium: {
    id: 'medium',
    label: 'Medium (Laptop iGPU)',
    shortLabel: 'MED',
    pixelRatioCap: 1.0,
    antialias: true,
    shadowsEnabled: true,
    shadowMapType: THREE.PCFShadowMap,
    shadowMapSize: 512,
    grassCount: 3800,
    grassSegments: 4,
    rainScale: 0.72,
    anisotropy: 4,
    secondaryCandleLights: true,
    treeBranchShadows: false,
    carDualShadowLights: false,
    moonCastShadow: true,
    lightningCastShadow: false,
    clothNormalsSkipFrames: 2,
    clothNormalsMaxDist: 18,
  },
  high: {
    id: 'high',
    label: 'High (Dedicated GPU)',
    shortLabel: 'HIGH',
    pixelRatioCap: 1.5,
    antialias: true,
    shadowsEnabled: true,
    shadowMapType: THREE.PCFSoftShadowMap,
    shadowMapSize: 1024,
    grassCount: 7200,
    grassSegments: 5,
    rainScale: 1.0,
    anisotropy: 8,
    secondaryCandleLights: true,
    treeBranchShadows: true,
    carDualShadowLights: false,
    moonCastShadow: true,
    lightningCastShadow: true,
    clothNormalsSkipFrames: 1,
    clothNormalsMaxDist: 32,
  },
};

function loadSavedSettings() {
  try {
    const raw = window.localStorage?.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const RESOLUTION_PRESETS = [
  { id: 'default', label: 'Default (Native)', width: 0, height: 0 },
  { id: '1920x1080', label: '1920 × 1080 (Full HD)', width: 1920, height: 1080 },
  { id: '1600x900', label: '1600 × 900 (HD+)', width: 1600, height: 900 },
  { id: '1366x768', label: '1366 × 768 (Laptop)', width: 1366, height: 768 },
  { id: '1280x720', label: '1280 × 720 (720p)', width: 1280, height: 720 },
  { id: '960x540', label: '960 × 540 (Performance)', width: 960, height: 540 },
];

function saveSettings() {
  try {
    window.localStorage?.setItem(
      STORAGE_KEY,
      JSON.stringify({
        mouseSensitivity: gameSettings.mouseSensitivity,
        masterVolume: gameSettings.masterVolume,
        qualityMode: gameSettings.qualityMode,
        resolutionMode: gameSettings.resolutionMode,
        showFps: gameSettings.showFps,
      })
    );
  } catch {
    // Ignore storage restriction
  }
}

const saved = loadSavedSettings();

export const gameSettings = {
  mouseSensitivity: Number(saved.mouseSensitivity) || 0.002,
  masterVolume: saved.masterVolume !== undefined ? Number(saved.masterVolume) : 0.85,
  qualityMode: ['auto', 'low', 'medium', 'high'].includes(saved.qualityMode)
    ? saved.qualityMode
    : 'auto',
  resolutionMode: RESOLUTION_PRESETS.some((r) => r.id === saved.resolutionMode)
    ? saved.resolutionMode
    : 'default',
  detectedTier: 'medium',
  rendererName: 'Unknown GPU',
  isSoftwareRenderer: false,
  showFps: saved.showFps !== undefined ? Boolean(saved.showFps) : true,
};

/**
 * Inspects the WebGL context + CPU/RAM hints once at boot so laptops with
 * integrated GPUs or software/CPU WebGL renderers automatically pick smooth defaults.
 */
export function detectHardwareTier(renderer) {
  let gpuName = '';
  let isSoftware = false;

  try {
    const gl = renderer?.getContext?.();
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      gpuName = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
    }
  } catch {
    gpuName = '';
  }

  const lower = gpuName.toLowerCase();
  if (
    !lower ||
    lower.includes('swiftshader') ||
    lower.includes('llvmpipe') ||
    lower.includes('softpipe') ||
    lower.includes('microsoft basic render') ||
    lower.includes('software') ||
    lower.includes('gdi generic')
  ) {
    isSoftware = lower.length > 0;
  }

  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const isMobileGpu = /(adreno|mali|powervr|apple gpu|tegra|immortalis)/i.test(lower);
  const isCoarseTouch =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);

  let tier = 'medium';
  if (isSoftware || cores <= 2 || mem <= 2 || ((isMobileGpu || isCoarseTouch) && (mem <= 3 || cores <= 4))) {
    tier = 'low';
  } else if (isMobileGpu || isCoarseTouch) {
    // Keep phones/tablets on medium preset so native Retina/AMOLED DPR never overheats or stalls
    tier = 'medium';
  } else if (
    /(nvidia|geforce|rtx|gtx|radeon rx|radeon pro|arc a|apple m[1-9] (pro|max|ultra))/i.test(lower) &&
    cores >= 6
  ) {
    tier = 'high';
  } else if (/(intel|uhd|iris|vega|radeon\(tm\) graphics|apple m)/i.test(lower)) {
    tier = 'medium';
  } else if (cores >= 8 && mem >= 8) {
    tier = 'high';
  }

  gameSettings.detectedTier = tier;
  gameSettings.rendererName = gpuName || 'WebGL Device';
  gameSettings.isSoftwareRenderer = isSoftware;
  notify();
  return tier;
}

export function getEffectiveQualityTier() {
  return gameSettings.qualityMode === 'auto'
    ? gameSettings.detectedTier
    : gameSettings.qualityMode;
}

export function getQualityProfile() {
  return QUALITY_PROFILES[getEffectiveQualityTier()] || QUALITY_PROFILES.medium;
}

/**
 * Scales vertical camera FOV smoothly for portrait phones (<1:1), standard
 * landscape (16:9), and ultra-wide displays (>2:1) so players never feel boxed in.
 */
export function computeResponsiveFov(baseFov, aspect) {
  if (!Number.isFinite(aspect) || aspect <= 0) return baseFov;
  if (aspect < 1) {
    return Math.min(98, baseFov / Math.sqrt(Math.max(0.45, aspect)));
  }
  if (aspect > 2.05) {
    return Math.min(82, baseFov + (aspect - 2.05) * 6);
  }
  return baseFov;
}

export function getResolutionPreset() {
  return (
    RESOLUTION_PRESETS.find((r) => r.id === gameSettings.resolutionMode) ||
    RESOLUTION_PRESETS[0]
  );
}

export function setResolutionMode(mode) {
  if (!RESOLUTION_PRESETS.some((r) => r.id === mode)) return;
  gameSettings.resolutionMode = mode;
  saveSettings();
  notify();
}

export function setMouseSensitivity(value) {
  const clamped = Math.max(0.0005, Math.min(0.006, Number(value) || 0.002));
  gameSettings.mouseSensitivity = clamped;
  saveSettings();
  notify();
}

export function setMasterVolume(value) {
  const clamped = Math.max(0, Math.min(1, Number(value)));
  gameSettings.masterVolume = Number.isFinite(clamped) ? clamped : 0.85;
  saveSettings();
  notify();
}

export function setQualityMode(mode) {
  if (!['auto', 'low', 'medium', 'high'].includes(mode)) return;
  gameSettings.qualityMode = mode;
  saveSettings();
  notify();
}

export function setShowFps(visible) {
  gameSettings.showFps = Boolean(visible);
  saveSettings();
  notify();
}

export function subscribeSettings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) {
    fn(gameSettings);
  }
}
