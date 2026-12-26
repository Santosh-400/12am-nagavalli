export const SOUND_KEYS = {
  MAIN_MENU_THEME: 'mainMenuTheme',
  CREDITS_THEME: 'creditsTheme',
  CLOCK_CHIME: 'clockChime',
  BREAKER_BOX: 'breakerBox',
  LOCKED_DOOR: 'lockedDoor',
  MOHAN_WHISPER: 'mohanWhisper',
  PHONE_RING: 'phoneRing',
  POWER_CUT: 'powerCut',
  BAT_SWARM: 'batSwarm',
  GATE_OPEN: 'gateOpen',
  NAGAVALLI_RARA: 'nagavalliRara',
  NAGAVALLI_JUMPSCARE: 'nagavalliJumpscare',
  INTERIOR_AMBIENCE: 'interiorAmbience',
  EXTERIOR_AMBIENCE: 'exteriorAmbience',
  DOG_BARK: 'dogBark',
  FLASHLIGHT_TAP: 'flashlightTap',
  STEPS_EXTERIOR: 'stepsExterior',
  STEPS_GROUND: 'stepsGround',
  STEPS_BASEMENT: 'stepsBasement',
  STEPS_FIRST_FLOOR: 'stepsFirstFloor',
  STEPS_SECOND_FLOOR: 'stepsSecondFloor',
  THUNDER_1: 'thunder1',
  THUNDER_2: 'thunder2',
  THUNDER_3: 'thunder3',
  THUNDER_4: 'thunder4',
};

export const THUNDER_KEYS = [
  SOUND_KEYS.THUNDER_1,
  SOUND_KEYS.THUNDER_2,
  SOUND_KEYS.THUNDER_3,
  SOUND_KEYS.THUNDER_4,
];

const SOUND_URLS = {
  [SOUND_KEYS.MAIN_MENU_THEME]: '/audio/main_menu_theme.mp3',
  [SOUND_KEYS.CREDITS_THEME]: '/audio/credits_theme.mp3',
  [SOUND_KEYS.CLOCK_CHIME]: '/audio/clockbell.mp3',
  [SOUND_KEYS.BREAKER_BOX]: '/audio/breaker_box_interact.wav',
  [SOUND_KEYS.LOCKED_DOOR]: '/audio/locked_door_rattle.wav',
  [SOUND_KEYS.MOHAN_WHISPER]: '/audio/nagavalli_mohan_andar_aaja_whisper.mp3',
  [SOUND_KEYS.PHONE_RING]: '/audio/phone_ringtone.mp3',
  [SOUND_KEYS.POWER_CUT]: '/audio/power_cut.mp3',
  [SOUND_KEYS.BAT_SWARM]: '/audio/bat_swarm.mp3',
  [SOUND_KEYS.GATE_OPEN]: '/audio/iron_gate_open.mp3',
  [SOUND_KEYS.NAGAVALLI_RARA]: '/audio/nagavalli_rara.mp3',
  [SOUND_KEYS.NAGAVALLI_JUMPSCARE]: '/audio/nagavalli_jumpscare.mp3',
  [SOUND_KEYS.INTERIOR_AMBIENCE]: '/audio/interior_horror_ambience.wav',
  [SOUND_KEYS.EXTERIOR_AMBIENCE]: '/audio/exterior_crickets_ambience.wav',
  [SOUND_KEYS.DOG_BARK]: '/audio/dog_barking_twice.wav',
  [SOUND_KEYS.FLASHLIGHT_TAP]: '/audio/flashlight_switch_tap.wav',
  [SOUND_KEYS.STEPS_EXTERIOR]: '/audio/exterior_footsteps.wav',
  [SOUND_KEYS.STEPS_GROUND]: '/audio/ground_floor_footsteps.wav',
  [SOUND_KEYS.STEPS_BASEMENT]: '/audio/basement_footsteps.wav',
  [SOUND_KEYS.STEPS_FIRST_FLOOR]: '/audio/first_floor_footsteps.wav',
  [SOUND_KEYS.STEPS_SECOND_FLOOR]: '/audio/second_floor_footsteps.wav',
  [SOUND_KEYS.THUNDER_1]: '/audio/thunder_1.wav',
  [SOUND_KEYS.THUNDER_2]: '/audio/thunder_2.wav',
  [SOUND_KEYS.THUNDER_3]: '/audio/thunder_3.wav',
  [SOUND_KEYS.THUNDER_4]: '/audio/thunder_4.wav',
};

import { gameSettings, subscribeSettings } from '../utils/gameSettings.js';

let sharedCtx = null;
let masterGainNode = null;

/**
 * Returns a single shared AudioContext so user gestures (e.g. Start Game)
 * unlock Web Audio across all subsequent scenes.
 */
export function getSharedAudioContext() {
  if (!sharedCtx || sharedCtx.state === 'closed') {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    sharedCtx = new AudioCtx();
    masterGainNode = sharedCtx.createGain();
    masterGainNode.gain.value = gameSettings.masterVolume;
    masterGainNode.connect(sharedCtx.destination);
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Returns the shared master GainNode controlled by gameSettings.masterVolume.
 */
export function getMasterGainNode() {
  getSharedAudioContext();
  return masterGainNode;
}

subscribeSettings(({ masterVolume }) => {
  if (sharedCtx && masterGainNode) {
    masterGainNode.gain.setTargetAtTime(masterVolume, sharedCtx.currentTime, 0.03);
  }
});

/**
 * Web Audio SFX & ambience manager supporting one-shots, named loops, and surface footsteps.
 */
export class SoundManager {
  constructor() {
    this.buffers = new Map();
    this.loading = new Map();
    this.loops = new Map();
    this.activeOneShots = new Set();
    this.disposed = false;
  }

  ensureContext() {
    return getSharedAudioContext();
  }

  async load(key) {
    if (this.buffers.has(key)) return this.buffers.get(key);
    if (this.loading.has(key)) return this.loading.get(key);

    const url = SOUND_URLS[key];
    if (!url) return null;

    const promise = (async () => {
      try {
        const ctx = this.ensureContext();
        const res = await fetch(url);
        if (!res.ok) return null;
        const arrayBuf = await res.arrayBuffer();
        if (this.disposed) return null;
        const audioBuf = await ctx.decodeAudioData(arrayBuf);
        this.buffers.set(key, audioBuf);
        return audioBuf;
      } catch {
        return null;
      } finally {
        this.loading.delete(key);
      }
    })();

    this.loading.set(key, promise);
    return promise;
  }

  preload(keys) {
    for (const key of keys) {
      this.load(key);
    }
  }

  async playOneShot(key, volume = 0.7, { repeat = 1, intervalSec = null } = {}) {
    if (this.disposed) return;
    const buffer = await this.load(key);
    if (!buffer || this.disposed) return;

    const ctx = this.ensureContext();
    const count = Math.max(1, Math.floor(repeat));
    const step = intervalSec ?? Math.max(0.35, buffer.duration * 0.78);
    const now = ctx.currentTime;

    for (let i = 0; i < count; i++) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gain = ctx.createGain();
      gain.gain.value = volume;

      source.connect(gain);
      gain.connect(getMasterGainNode());

      const entry = { source, gain };
      this.activeOneShots.add(entry);
      source.onended = () => {
        this.activeOneShots.delete(entry);
        source.disconnect();
        gain.disconnect();
      };
      source.start(now + i * step);
    }
  }

  playRandomThunder(volume = 0.8) {
    const key = THUNDER_KEYS[Math.floor(Math.random() * THUNDER_KEYS.length)];
    return this.playOneShot(key, volume);
  }

  async startLoop(channel, key, volume = 0.4) {
    if (this.disposed) return;
    const existing = this.loops.get(channel);
    if (existing && existing.key === key) {
      if (!existing.pending && Math.abs((existing.volume ?? -1) - volume) > 0.01) {
        existing.volume = volume;
        existing.gain.gain.setTargetAtTime(volume, this.ensureContext().currentTime, 0.08);
      }
      return;
    }

    this.stopLoop(channel);
    // Reserve channel slot synchronously so overlapping async calls don't double-start
    const token = { key, pending: true };
    this.loops.set(channel, token);

    const buffer = await this.load(key);
    if (!buffer || this.disposed || this.loops.get(channel) !== token) return;

    const ctx = this.ensureContext();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), ctx.currentTime + 0.15);

    source.connect(gain);
    gain.connect(getMasterGainNode());
    source.start();

    this.loops.set(channel, { key, source, gain, volume });
  }

  stopLoop(channel) {
    const entry = this.loops.get(channel);
    if (!entry) return;
    this.loops.delete(channel);
    if (entry.pending) return;

    try {
      entry.source.stop();
    } catch {
      // Ignore already-stopped source
    }
    entry.source.disconnect();
    entry.gain.disconnect();
  }

  stopAllLoops() {
    for (const channel of [...this.loops.keys()]) {
      this.stopLoop(channel);
    }
  }

  stopOneShots() {
    for (const entry of [...this.activeOneShots]) {
      try {
        entry.source.stop();
      } catch {
        // Ignore already-stopped source
      }
      entry.source.disconnect();
      entry.gain.disconnect();
    }
    this.activeOneShots.clear();
  }

  dispose() {
    this.disposed = true;
    this.stopAllLoops();
    this.stopOneShots();
    this.buffers.clear();
    this.loading.clear();
  }
}

/**
 * Streaming HTMLAudio music player for long background themes (Main Menu & Credits).
 * Starts instantly without waiting for full multi-MB decodeAudioData() buffering,
 * tracks gameSettings.masterVolume live, and cleanly handles browser autoplay locks.
 */
export class MusicPlayer {
  constructor(url, { volume = 0.7, loop = true, onBlocked, onPlaying } = {}) {
    this.baseVolume = volume;
    this.disposed = false;
    this.onBlocked = onBlocked || null;
    this.onPlaying = onPlaying || null;
    this.unlockHandler = null;

    this.audio = new Audio(url);
    this.audio.loop = loop;
    this.audio.preload = 'auto';
    this.applyVolume(gameSettings.masterVolume);

    this.unsubscribe = subscribeSettings(({ masterVolume }) => {
      this.applyVolume(masterVolume);
    });
  }

  applyVolume(masterVolume) {
    if (!this.audio || this.disposed) return;
    this.audio.volume = Math.max(0, Math.min(1, this.baseVolume * Number(masterVolume ?? 0.85)));
  }

  async start() {
    if (this.disposed || !this.audio) return;
    try {
      await this.audio.play();
      if (!this.disposed) {
        this.detachUnlockListeners();
        this.onPlaying?.();
      }
    } catch {
      if (this.disposed) return;
      this.attachUnlockListeners();
      this.onBlocked?.();
    }
  }

  attachUnlockListeners() {
    if (this.unlockHandler || this.disposed) return;
    this.unlockHandler = () => {
      if (this.disposed || !this.audio) return;
      getSharedAudioContext();
      this.audio
        .play()
        .then(() => {
          if (!this.disposed) {
            this.detachUnlockListeners();
            this.onPlaying?.();
          }
        })
        .catch(() => {});
    };
    window.addEventListener('pointerdown', this.unlockHandler, { capture: true });
    window.addEventListener('keydown', this.unlockHandler, { capture: true });
    window.addEventListener('touchstart', this.unlockHandler, { capture: true });
  }

  detachUnlockListeners() {
    if (!this.unlockHandler) return;
    window.removeEventListener('pointerdown', this.unlockHandler, { capture: true });
    window.removeEventListener('keydown', this.unlockHandler, { capture: true });
    window.removeEventListener('touchstart', this.unlockHandler, { capture: true });
    this.unlockHandler = null;
  }

  stop() {
    this.detachUnlockListeners();
    if (!this.audio) return;
    try {
      this.audio.pause();
      this.audio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.audio) {
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
  }
}
