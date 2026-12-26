import * as THREE from 'three';
import { gameSettings, subscribeSettings } from '../utils/gameSettings.js';

const GEJJE_AUDIO_URL = '/audio/nagavalli_gejje.mp3';
const DANCE_MUSIC_URL = '/audio/nagavallidancing.mp3';
const PHONE_RING_URL = '/audio/phone_ringtone.mp3';

/**
 * Loads Nagavalli's spatial ankle-bell (gejje) recording, classical dance
 * music track, and bedside phone ringtone, binding them to 3D THREE.PositionalAudio
 * sources so players can locate sounds naturally in 3D space.
 */
export class GejjeAudio {
  /**
   * @param {THREE.Camera} camera
   * @param {THREE.Object3D} targetObject - Mesh to emit positional gejje & dance music from
   * @param {THREE.Object3D|null} phoneObject - Mesh on 1st Floor bedroom nightstand for 3D ringtone
   */
  constructor(camera, targetObject, phoneObject = null) {
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);

    this.positionalAudio = new THREE.PositionalAudio(this.listener);
    this.positionalAudio.setRefDistance(2.8);
    this.positionalAudio.setMaxDistance(36);
    this.positionalAudio.setRolloffFactor(1.35);
    this.positionalAudio.setDistanceModel('inverse');
    this.positionalAudio.setLoop(true);
    this.positionalAudio.setVolume(1.25 * gameSettings.masterVolume);

    this.danceMusicAudio = new THREE.PositionalAudio(this.listener);
    this.danceMusicAudio.setRefDistance(3.2);
    this.danceMusicAudio.setMaxDistance(34);
    this.danceMusicAudio.setRolloffFactor(1.4);
    this.danceMusicAudio.setDistanceModel('inverse');
    this.danceMusicAudio.setLoop(false);
    this.danceMusicAudio.setVolume(0.95 * gameSettings.masterVolume);

    this.phoneAudio = new THREE.PositionalAudio(this.listener);
    this.phoneAudio.setRefDistance(2.5);
    this.phoneAudio.setMaxDistance(42);
    this.phoneAudio.setRolloffFactor(0.9);
    this.phoneAudio.setDistanceModel('inverse');
    this.phoneAudio.setLoop(true);
    this.phoneAudio.setVolume(1.2 * gameSettings.masterVolume);

    this.unsubscribeSettings = subscribeSettings(({ masterVolume }) => {
      this.positionalAudio.setVolume(1.25 * masterVolume);
      this.danceMusicAudio.setVolume(0.95 * masterVolume);
      this.phoneAudio.setVolume(1.2 * masterVolume);
    });

    targetObject.add(this.positionalAudio);
    targetObject.add(this.danceMusicAudio);
    if (phoneObject) {
      phoneObject.add(this.phoneAudio);
    }

    this.isPlaying = false;
    this.wantsPlay = false;
    this.wantsPhoneRing = false;
    this.playGejjeOnly = false;
    this.danceMusicPlayed = false;
    this.danceMusicEnded = false;
    this.suppressDanceEnded = false;
    this.disposed = false;
    this.bufferReady = false;
    this.danceBufferReady = false;
    this.phoneBufferReady = false;
    this.buildPromise = null;

    this.danceMusicAudio.onEnded = () => {
      this.danceMusicAudio.isPlaying = false;
      if (this.suppressDanceEnded || this.disposed || !this.wantsPlay) return;
      this.danceMusicEnded = true;
      if (this.bufferReady && !this.positionalAudio.isPlaying) {
        this.positionalAudio.play();
      }
    };

    // Preload both spatial buffers immediately so 12:00 AM triggers without delay
    this.ensureBuffer();
  }

  /**
   * Moves both spatial emitters (gejje + dance music) onto a new 3D object.
   */
  setSourceObject(targetObject) {
    if (targetObject) {
      if (this.positionalAudio) targetObject.add(this.positionalAudio);
      if (this.danceMusicAudio) targetObject.add(this.danceMusicAudio);
    }
  }

  /**
   * Moves the spatial bedroom phone ringtone emitter onto a 3D object.
   */
  setPhoneSourceObject(phoneObject) {
    if (phoneObject && this.phoneAudio) {
      phoneObject.add(this.phoneAudio);
    }
  }

  /**
   * Must be called from/after a user gesture so browser AudioContext can run.
   */
  async resumeContext() {
    if (this.disposed) return;
    if (this.listener.context.state === 'suspended') {
      try {
        await this.listener.context.resume();
      } catch {
        // Ignore if blocked before gesture
      }
    }
    if (this.wantsPlay && !this.disposed && this.listener.context.state === 'running') {
      const shouldPlayDanceFirst =
        !this.playGejjeOnly && !this.danceMusicPlayed && this.danceBufferReady;
      if (shouldPlayDanceFirst && !this.danceMusicAudio.isPlaying) {
        this.danceMusicPlayed = true;
        this.suppressDanceEnded = false;
        this.danceMusicAudio.play();
        this.isPlaying = true;
      } else if (
        (this.playGejjeOnly || this.danceMusicEnded || !this.danceBufferReady) &&
        this.bufferReady &&
        !this.positionalAudio.isPlaying
      ) {
        this.positionalAudio.play();
        this.isPlaying = true;
      }
    }
    if (
      this.wantsPhoneRing &&
      !this.disposed &&
      this.listener.context.state === 'running' &&
      this.phoneBufferReady &&
      !this.phoneAudio.isPlaying
    ) {
      this.phoneAudio.play();
    }
  }

  /**
   * Loads `/audio/nagavalli_gejje.mp3`, `/audio/nagavallidancing.mp3`, and
   * `/audio/phone_ringtone.mp3` into the 3D positional audio sources.
   */
  async ensureBuffer() {
    if (this.bufferReady && this.danceBufferReady && this.phoneBufferReady) return;
    if (this.buildPromise) return this.buildPromise;

    this.buildPromise = (async () => {
      const loader = new THREE.AudioLoader();

      const loadGejje = async () => {
        try {
          const audioBuffer = await loader.loadAsync(GEJJE_AUDIO_URL);
          if (this.disposed) return;
          this.positionalAudio.setBuffer(audioBuffer);
          this.bufferReady = true;
        } catch {
          if (this.disposed) return;
          const fallbackBuffer = await this.synthesizeFallbackBuffer();
          if (this.disposed) return;
          this.positionalAudio.setBuffer(fallbackBuffer);
          this.bufferReady = true;
        }
      };

      const loadDanceMusic = async () => {
        try {
          const musicBuffer = await loader.loadAsync(DANCE_MUSIC_URL);
          if (this.disposed) return;
          this.danceMusicAudio.setBuffer(musicBuffer);
          this.danceBufferReady = true;
        } catch {
          // Optional if dance music asset cannot be fetched
        }
      };

      const loadPhoneRing = async () => {
        try {
          const phoneBuffer = await loader.loadAsync(PHONE_RING_URL);
          if (this.disposed) return;
          this.phoneAudio.setBuffer(phoneBuffer);
          this.phoneBufferReady = true;
        } catch {
          // Optional if ringtone asset cannot be fetched
        }
      };

      await Promise.all([loadGejje(), loadDanceMusic(), loadPhoneRing()]);
    })();

    return this.buildPromise;
  }

  /**
   * Procedural backup buffer if the MP3 asset cannot be fetched.
   */
  async synthesizeFallbackBuffer() {
    const sampleRate = this.listener.context.sampleRate || 44100;
    const duration = 1.6;
    const offline = new OfflineAudioContext(1, Math.floor(sampleRate * duration), sampleRate);

    const hits = [
      { time: 0.04, gain: 0.75, baseFreq: 2850 },
      { time: 0.13, gain: 0.55, baseFreq: 3120 },
      { time: 0.24, gain: 0.35, baseFreq: 2960 },
      { time: 0.78, gain: 0.85, baseFreq: 2740 },
      { time: 0.87, gain: 0.6, baseFreq: 3250 },
      { time: 0.99, gain: 0.3, baseFreq: 2910 },
    ];
    const partialRatios = [1.0, 1.54, 2.17, 2.86, 3.68];

    const masterGain = offline.createGain();
    masterGain.gain.value = 0.65;

    const highpass = offline.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 1600;

    masterGain.connect(highpass);
    highpass.connect(offline.destination);

    for (const hit of hits) {
      partialRatios.forEach((ratio, idx) => {
        const osc = offline.createOscillator();
        const env = offline.createGain();

        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(hit.baseFreq * ratio, hit.time);

        const amp = (hit.gain / partialRatios.length) * (1 / (1 + idx * 0.35));
        const decay = 0.24 - idx * 0.025;

        env.gain.setValueAtTime(0.0001, hit.time);
        env.gain.exponentialRampToValueAtTime(amp, hit.time + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, hit.time + Math.max(0.08, decay));

        osc.connect(env);
        env.connect(masterGain);

        osc.start(hit.time);
        osc.stop(hit.time + 0.32);
      });
    }

    return offline.startRendering();
  }

  async start({ gejjeOnly = false } = {}) {
    if (this.disposed) return;
    this.wantsPlay = true;
    this.playGejjeOnly = gejjeOnly;
    if (gejjeOnly) {
      this.danceMusicPlayed = true;
      this.danceMusicEnded = true;
    }

    await this.resumeContext();
    await this.ensureBuffer();
    if (this.disposed || !this.wantsPlay) return;

    // Play Nagavalli's classical dance music only once; afterward play spatial gejje
    if (!this.playGejjeOnly && !this.danceMusicPlayed && this.danceBufferReady) {
      this.danceMusicPlayed = true;
      this.suppressDanceEnded = false;
      if (!this.danceMusicAudio.isPlaying) {
        this.danceMusicAudio.play();
      }
      this.isPlaying = true;
      return;
    }

    this.danceMusicEnded = true;
    if (this.bufferReady && !this.positionalAudio.isPlaying) {
      this.positionalAudio.play();
    }
    this.isPlaying = true;
  }

  async startPhoneRing() {
    if (this.disposed) return;
    this.wantsPhoneRing = true;
    await this.resumeContext();
    await this.ensureBuffer();
    if (this.disposed || !this.wantsPhoneRing) return;

    if (this.phoneBufferReady && !this.phoneAudio.isPlaying) {
      this.phoneAudio.play();
    }
  }

  stopPhoneRing() {
    this.wantsPhoneRing = false;
    if (this.phoneAudio.isPlaying) {
      this.phoneAudio.stop();
    }
  }

  stop() {
    this.wantsPlay = false;
    this.suppressDanceEnded = true;
    if (this.danceMusicPlayed) {
      this.danceMusicEnded = true;
    }
    if (this.positionalAudio.isPlaying) {
      this.positionalAudio.stop();
    }
    if (this.danceMusicAudio.isPlaying) {
      this.danceMusicAudio.stop();
    }
    this.isPlaying = false;
  }

  dispose() {
    this.disposed = true;
    this.wantsPlay = false;
    this.wantsPhoneRing = false;
    this.unsubscribeSettings?.();
    this.stop();
    this.stopPhoneRing();
    this.positionalAudio.disconnect();
    this.positionalAudio.removeFromParent();
    this.danceMusicAudio.disconnect();
    this.danceMusicAudio.removeFromParent();
    this.phoneAudio.disconnect();
    this.phoneAudio.removeFromParent();
    this.listener.removeFromParent();
  }
}
