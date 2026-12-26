import { getMasterGainNode, getSharedAudioContext } from './SoundManager.js';

function createNoiseBuffer(ctx, durationSec = 2.0) {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Procedural car engine, dirt tire roll, brake hiss, and exit-car SFX.
 */
export class CarEngineAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.tireSource = null;
    this.tireFilter = null;
    this.tireGain = null;
    this.brakeSource = null;
    this.brakeGain = null;
    this.started = false;
    this.disposed = false;
    this.rpmNorm = 0;
  }

  start() {
    if (this.started || this.disposed) return;
    const ctx = getSharedAudioContext();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.42;
    master.connect(getMasterGainNode());
    this.masterGain = master;

    // Dual-oscillator sedan engine rumble (fundamental + 2nd harmonic)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 44;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 88;

    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 170;
    engineFilter.Q.value = 2.2;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.24;

    osc1.connect(engineFilter);
    osc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);

    osc1.start();
    osc2.start();

    this.engineOsc1 = osc1;
    this.engineOsc2 = osc2;
    this.engineFilter = engineFilter;
    this.engineGain = engineGain;

    // Dirt road tire crunch noise loop
    const noiseBuf = createNoiseBuffer(ctx, 2.5);
    const tireSource = ctx.createBufferSource();
    tireSource.buffer = noiseBuf;
    tireSource.loop = true;

    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = 'bandpass';
    tireFilter.frequency.value = 340;
    tireFilter.Q.value = 0.9;

    const tireGain = ctx.createGain();
    tireGain.gain.value = 0.0;

    tireSource.connect(tireFilter);
    tireFilter.connect(tireGain);
    tireGain.connect(master);
    tireSource.start();

    this.tireSource = tireSource;
    this.tireFilter = tireFilter;
    this.tireGain = tireGain;

    // Subtle brake pad hiss noise loop
    const brakeSource = ctx.createBufferSource();
    brakeSource.buffer = noiseBuf;
    brakeSource.loop = true;

    const brakeFilter = ctx.createBiquadFilter();
    brakeFilter.type = 'highpass';
    brakeFilter.frequency.value = 2200;

    const brakeGain = ctx.createGain();
    brakeGain.gain.value = 0.0;

    brakeSource.connect(brakeFilter);
    brakeFilter.connect(brakeGain);
    brakeGain.connect(master);
    brakeSource.start();

    this.brakeSource = brakeSource;
    this.brakeGain = brakeGain;
    this.started = true;
  }

  update(velocity, maxForward, isAccelerating, isBraking, dt, rpmRatioOverride = null) {
    if (!this.started || this.disposed || !this.ctx) return;

    const speedRatio = Math.min(1, Math.abs(velocity) / maxForward);
    const targetRpm =
      rpmRatioOverride !== null
        ? Math.min(1, Math.max(0.08, rpmRatioOverride))
        : Math.min(1, speedRatio * 0.8 + (isAccelerating ? 0.25 : 0));
    const lerpRate = 1 - Math.exp(-(isAccelerating ? 5.8 : 3.5) * dt);
    this.rpmNorm += (targetRpm - this.rpmNorm) * lerpRate;

    const now = this.ctx.currentTime;
    const baseFreq = 38 + this.rpmNorm * 72;
    const filterFreq = 150 + this.rpmNorm * 480 + (isAccelerating ? 120 : 0);
    const engVol = 0.19 + this.rpmNorm * 0.22 + (isAccelerating ? 0.08 : 0);

    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(filterFreq, now, 0.05);
    this.engineGain.gain.setTargetAtTime(engVol, now, 0.05);

    // Dirt tire roll scales directly with speed
    const tireVol = speedRatio * 0.34;
    this.tireFilter.frequency.setTargetAtTime(260 + speedRatio * 520, now, 0.06);
    this.tireGain.gain.setTargetAtTime(tireVol, now, 0.06);

    // Brake hiss only when braking at speed
    const brakingAudible = isBraking && velocity > 1.2 ? Math.min(0.14, speedRatio * 0.16) : 0;
    this.brakeGain.gain.setTargetAtTime(brakingAudible, now, 0.04);
  }

  /**
   * Plays engine shutoff + heavy car door thud when exiting at the gate.
   */
  playExitCar() {
    if (!this.ctx || this.disposed) return;
    const now = this.ctx.currentTime;

    if (this.engineOsc1 && this.engineOsc2 && this.engineGain) {
      this.engineOsc1.frequency.setTargetAtTime(18, now, 0.12);
      this.engineOsc2.frequency.setTargetAtTime(36, now, 0.12);
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }
    this.tireGain?.gain.setTargetAtTime(0.0, now, 0.05);
    this.brakeGain?.gain.setTargetAtTime(0.0, now, 0.05);

    // Heavy car door latch + slam thud
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(115, now + 0.18);
    thudOsc.frequency.exponentialRampToValueAtTime(34, now + 0.34);

    thudGain.gain.setValueAtTime(0.0001, now + 0.18);
    thudGain.gain.linearRampToValueAtTime(0.45, now + 0.195);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    thudOsc.connect(thudGain);
    thudGain.connect(getMasterGainNode());
    thudOsc.start(now + 0.18);
    thudOsc.stop(now + 0.42);
  }

  dispose() {
    this.disposed = true;
    const nodes = [this.engineOsc1, this.engineOsc2, this.tireSource, this.brakeSource];
    for (const node of nodes) {
      if (!node) continue;
      try {
        node.stop();
      } catch {
        // Ignore already stopped
      }
      node.disconnect();
    }
    this.masterGain?.disconnect();
    this.started = false;
    this.ctx = null;
  }
}

/**
 * Plays a dark low horror chord sting when starting the game from Main Menu.
 */
export function playMenuStartSting() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;

  const freqs = [55, 82.41, 116.54]; // Low A1 + E2 + dissonant Bb2
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.28, now + 0.08);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
  master.connect(getMasterGainNode());

  for (const f of freqs) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 2.0);

    osc.connect(filter);
    filter.connect(master);
    osc.start(now);
    osc.stop(now + 2.2);
  }
}

/**
 * Plays a burst of rapid wing-flaps and high bat chirps on mansion arrival.
 */
export function playBatSwarm() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const noiseBuf = createNoiseBuffer(ctx, 1.5);

  const master = ctx.createGain();
  master.gain.value = 0.38;
  master.connect(getMasterGainNode());

  // 14 staggered leathery wing-flap bursts
  for (let i = 0; i < 14; i++) {
    const t = now + i * 0.085 + Math.random() * 0.04;
    const flap = ctx.createBufferSource();
    flap.buffer = noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650 + Math.random() * 500, t);
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    const peak = 0.32 * (1 - i / 18);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    flap.connect(filter);
    filter.connect(env);
    env.connect(master);
    flap.start(t);
    flap.stop(t + 0.16);
  }

  // 5 brief eerie bat screeches
  for (let i = 0; i < 5; i++) {
    const t = now + 0.06 + i * 0.22;
    const chirp = ctx.createOscillator();
    chirp.type = 'triangle';
    chirp.frequency.setValueAtTime(4200 + Math.random() * 1400, t);
    chirp.frequency.exponentialRampToValueAtTime(2600, t + 0.09);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.055, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);

    chirp.connect(env);
    env.connect(master);
    chirp.start(t);
    chirp.stop(t + 0.12);
  }
}

/**
 * Plays brass key turn click + heavy wooden front door creak.
 */
export function playDoorUnlock() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;

  // Metallic key click
  const clickOsc = ctx.createOscillator();
  const clickEnv = ctx.createGain();
  clickOsc.type = 'square';
  clickOsc.frequency.setValueAtTime(1450, now);
  clickOsc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
  clickEnv.gain.setValueAtTime(0.18, now);
  clickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  clickOsc.connect(clickEnv);
  clickEnv.connect(getMasterGainNode());
  clickOsc.start(now);
  clickOsc.stop(now + 0.08);

  // Heavy wooden door creak
  const creakOsc = ctx.createOscillator();
  const creakFilter = ctx.createBiquadFilter();
  const creakEnv = ctx.createGain();

  creakOsc.type = 'sawtooth';
  creakOsc.frequency.setValueAtTime(145, now + 0.18);
  creakOsc.frequency.linearRampToValueAtTime(192, now + 0.65);
  creakOsc.frequency.linearRampToValueAtTime(132, now + 1.25);

  creakFilter.type = 'bandpass';
  creakFilter.frequency.value = 520;
  creakFilter.Q.value = 5.0;

  creakEnv.gain.setValueAtTime(0.0001, now + 0.18);
  creakEnv.gain.linearRampToValueAtTime(0.24, now + 0.32);
  creakEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

  creakOsc.connect(creakFilter);
  creakFilter.connect(creakEnv);
  creakEnv.connect(getMasterGainNode());
  creakOsc.start(now + 0.18);
  creakOsc.stop(now + 1.4);
}

/**
 * Plays a sudden horror sub-bass impact + eerie breathy whisper swell for "Mohan...".
 */
export function playMohanSting() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;

  // Sub-bass drop
  const sub = ctx.createOscillator();
  const subEnv = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(92, now);
  sub.frequency.exponentialRampToValueAtTime(28, now + 1.6);
  subEnv.gain.setValueAtTime(0.0001, now);
  subEnv.gain.linearRampToValueAtTime(0.55, now + 0.04);
  subEnv.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
  sub.connect(subEnv);
  subEnv.connect(getMasterGainNode());
  sub.start(now);
  sub.stop(now + 2.3);

  // Breathy whisper shimmer
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 2.0);
  const formant = ctx.createBiquadFilter();
  formant.type = 'bandpass';
  formant.frequency.setValueAtTime(1350, now);
  formant.frequency.linearRampToValueAtTime(820, now + 1.4);
  formant.Q.value = 3.2;

  const noiseEnv = ctx.createGain();
  noiseEnv.gain.setValueAtTime(0.0001, now + 0.08);
  noiseEnv.gain.linearRampToValueAtTime(0.22, now + 0.35);
  noiseEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);

  noise.connect(formant);
  formant.connect(noiseEnv);
  noiseEnv.connect(getMasterGainNode());
  noise.start(now + 0.08);
  noise.stop(now + 1.8);
}

let cachedStepNoise = null;

function getStepNoiseBuffer(ctx) {
  if (!cachedStepNoise || cachedStepNoise.sampleRate !== ctx.sampleRate) {
    cachedStepNoise = createNoiseBuffer(ctx, 0.35);
  }
  return cachedStepNoise;
}

const FOOTSTEP_PROFILES = {
  exterior: {
    thudStart: 96,
    thudEnd: 42,
    thudGain: 0.22,
    thudDur: 0.065,
    noiseFreq: 1650,
    noiseQ: 1.1,
    noiseGain: 0.24,
    noiseDur: 0.085,
    gravelScatter: true,
  },
  ground: {
    thudStart: 112,
    thudEnd: 46,
    thudGain: 0.34,
    thudDur: 0.09,
    noiseFreq: 410,
    noiseQ: 1.4,
    noiseGain: 0.16,
    noiseDur: 0.065,
    creakFreq: 235,
  },
  basement: {
    thudStart: 132,
    thudEnd: 54,
    thudGain: 0.3,
    thudDur: 0.075,
    noiseFreq: 1750,
    noiseQ: 0.9,
    noiseGain: 0.2,
    noiseDur: 0.11,
    wetEcho: true,
  },
  firstFloor: {
    thudStart: 138,
    thudEnd: 60,
    thudGain: 0.26,
    thudDur: 0.075,
    noiseFreq: 640,
    noiseQ: 1.6,
    noiseGain: 0.15,
    noiseDur: 0.06,
    creakFreq: 315,
  },
  secondFloor: {
    thudStart: 92,
    thudEnd: 44,
    thudGain: 0.22,
    thudDur: 0.07,
    noiseFreq: 430,
    noiseQ: 0.8,
    noiseGain: 0.1,
    noiseDur: 0.06,
  },
};

/**
 * Synthesizes a realistic, stride-synced footstep tailored to the current floor surface.
 * @param {'exterior'|'ground'|'basement'|'firstFloor'|'secondFloor'} surface
 * @param {number} [stepIndex]
 */
export function playFootstep(surface = 'ground', stepIndex = 0) {
  const ctx = getSharedAudioContext();
  if (ctx.state === 'suspended') return;

  const profile = FOOTSTEP_PROFILES[surface] ?? FOOTSTEP_PROFILES.ground;
  const now = ctx.currentTime;
  const pitchVar = (stepIndex % 2 === 0 ? 1.03 : 0.97) * (0.98 + Math.random() * 0.04);
  const gainVar = 0.92 + Math.random() * 0.16;

  // Subtle left/right foot stereo separation
  const out = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
  if (out.pan) {
    out.pan.value = stepIndex % 2 === 0 ? -0.14 : 0.14;
  }
  out.connect(getMasterGainNode());

  // 1. Heel/sole low body thud
  const thud = ctx.createOscillator();
  const thudEnv = ctx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(profile.thudStart * pitchVar, now);
  thud.frequency.exponentialRampToValueAtTime(profile.thudEnd * pitchVar, now + profile.thudDur);

  thudEnv.gain.setValueAtTime(0.0001, now);
  thudEnv.gain.linearRampToValueAtTime(profile.thudGain * gainVar, now + 0.006);
  thudEnv.gain.exponentialRampToValueAtTime(0.0001, now + profile.thudDur);

  thud.connect(thudEnv);
  thudEnv.connect(out);
  thud.start(now);
  thud.stop(now + profile.thudDur + 0.02);

  // 2. Surface texture transient (wood knock / wet grit / cloth brush)
  const noiseBuf = getStepNoiseBuffer(ctx);
  const tex = ctx.createBufferSource();
  tex.buffer = noiseBuf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(profile.noiseFreq * pitchVar, now);
  filter.Q.value = profile.noiseQ;

  const texEnv = ctx.createGain();
  texEnv.gain.setValueAtTime(0.0001, now);
  texEnv.gain.linearRampToValueAtTime(profile.noiseGain * gainVar, now + 0.005);
  texEnv.gain.exponentialRampToValueAtTime(0.0001, now + profile.noiseDur);

  tex.connect(filter);
  filter.connect(texEnv);
  texEnv.connect(out);
  tex.start(now, Math.random() * 0.15, profile.noiseDur + 0.02);

  // 3. Surface-specific secondary detail
  if (profile.gravelScatter) {
    const grit = ctx.createBufferSource();
    grit.buffer = noiseBuf;
    const gritFilter = ctx.createBiquadFilter();
    gritFilter.type = 'highpass';
    gritFilter.frequency.value = 2100;
    const gritEnv = ctx.createGain();
    gritEnv.gain.setValueAtTime(0.0001, now + 0.028);
    gritEnv.gain.linearRampToValueAtTime(0.09 * gainVar, now + 0.036);
    gritEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    grit.connect(gritFilter);
    gritFilter.connect(gritEnv);
    gritEnv.connect(out);
    grit.start(now + 0.028, Math.random() * 0.15, 0.1);
  } else if (profile.wetEcho) {
    const echo = ctx.createBufferSource();
    echo.buffer = noiseBuf;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'bandpass';
    echoFilter.frequency.value = 950;
    const echoEnv = ctx.createGain();
    echoEnv.gain.setValueAtTime(0.0001, now + 0.09);
    echoEnv.gain.linearRampToValueAtTime(0.06 * gainVar, now + 0.1);
    echoEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    echo.connect(echoFilter);
    echoFilter.connect(echoEnv);
    echoEnv.connect(out);
    echo.start(now + 0.09, Math.random() * 0.12, 0.14);
  } else if (profile.creakFreq && stepIndex % 3 === 1) {
    const creak = ctx.createOscillator();
    const creakFilter = ctx.createBiquadFilter();
    const creakEnv = ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(profile.creakFreq * pitchVar, now + 0.015);
    creak.frequency.linearRampToValueAtTime(profile.creakFreq * 0.88, now + 0.11);
    creakFilter.type = 'bandpass';
    creakFilter.frequency.value = 680;
    creakFilter.Q.value = 4.5;
    creakEnv.gain.setValueAtTime(0.0001, now + 0.015);
    creakEnv.gain.linearRampToValueAtTime(0.032, now + 0.04);
    creakEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    creak.connect(creakFilter);
    creakFilter.connect(creakEnv);
    creakEnv.connect(out);
    creak.start(now + 0.015);
    creak.stop(now + 0.13);
  }
}

/**
 * Plays heavy rusted iron latch clank + agonizing gate hinge creak.
 */
export function playGateOpen() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const out = getMasterGainNode();

  // Iron latch clank
  const clank = ctx.createOscillator();
  const clankEnv = ctx.createGain();
  clank.type = 'triangle';
  clank.frequency.setValueAtTime(580, now);
  clank.frequency.exponentialRampToValueAtTime(140, now + 0.1);
  clankEnv.gain.setValueAtTime(0.24, now);
  clankEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
  clank.connect(clankEnv);
  clankEnv.connect(out);
  clank.start(now);
  clank.stop(now + 0.14);

  // Twin staggered rusted iron hinge groans
  for (let i = 0; i < 2; i++) {
    const start = now + 0.1 + i * 0.18;
    const dur = 1.45 - i * 0.2;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98 + i * 32, start);
    osc.frequency.linearRampToValueAtTime(158 + i * 24, start + dur * 0.45);
    osc.frequency.linearRampToValueAtTime(84 + i * 18, start + dur);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420 + i * 160, start);
    filter.Q.value = 6.5;

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.2 - i * 0.04, start + 0.18);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }
}

/**
 * Short FM radio white-noise static burst followed by a dead cutoff click.
 */
export function playRadioStaticCutoff() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const out = getMasterGainNode();

  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, 1.1);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1900, now);
  bp.Q.value = 1.1;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.16, now + 0.05);
  env.gain.setValueAtTime(0.15, now + 0.72);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

  src.connect(bp);
  bp.connect(env);
  env.connect(out);
  src.start(now);
  src.stop(now + 0.96);

  const click = ctx.createOscillator();
  const cEnv = ctx.createGain();
  click.type = 'square';
  click.frequency.setValueAtTime(320, now + 0.88);
  click.frequency.exponentialRampToValueAtTime(90, now + 0.94);
  cEnv.gain.setValueAtTime(0.18, now + 0.88);
  cEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
  click.connect(cEnv);
  cEnv.connect(out);
  click.start(now + 0.88);
  click.stop(now + 0.96);
}

/**
 * Crisp two-tone navigation GPS "You have arrived" chime.
 */
export function playGpsChime() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const out = getMasterGainNode();

  [
    [587.33, 0, 0.16],
    [880.0, 0.17, 0.34],
  ].forEach(([freq, offset, dur]) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + offset);
    env.gain.setValueAtTime(0.0001, now + offset);
    env.gain.linearRampToValueAtTime(0.18, now + offset + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
    osc.connect(env);
    env.connect(out);
    osc.start(now + offset);
    osc.stop(now + offset + dur + 0.02);
  });
}

/**
 * Electrical power-cut transformer hum drop + breaker snap.
 */
export function playPowerCut() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const out = getMasterGainNode();

  const hum = ctx.createOscillator();
  const env = ctx.createGain();
  hum.type = 'sawtooth';
  hum.frequency.setValueAtTime(120, now);
  hum.frequency.exponentialRampToValueAtTime(32, now + 0.75);
  env.gain.setValueAtTime(0.22, now);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
  hum.connect(env);
  env.connect(out);
  hum.start(now);
  hum.stop(now + 0.85);
}

/**
 * Metallic chain snap crash when Nagavalli breaks free.
 */
export function playChainSnap() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const out = getMasterGainNode();

  const clang = ctx.createBufferSource();
  clang.buffer = createNoiseBuffer(ctx, 0.8);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1600, now);
  bp.Q.value = 3.5;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.45, now);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
  clang.connect(bp);
  bp.connect(env);
  env.connect(out);
  clang.start(now);
  clang.stop(now + 0.8);

  const low = ctx.createOscillator();
  const lEnv = ctx.createGain();
  low.type = 'triangle';
  low.frequency.setValueAtTime(220, now);
  low.frequency.exponentialRampToValueAtTime(55, now + 0.45);
  lEnv.gain.setValueAtTime(0.4, now);
  lEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  low.connect(lEnv);
  lEnv.connect(out);
  low.start(now);
  low.stop(now + 0.52);
}

/**
 * Sacred / relic pickup chime (warm resonant bell).
 */
export function playRelicPickup() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const out = getMasterGainNode();

  [523.25, 783.99, 1046.5].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.06);
    env.gain.setValueAtTime(0.0001, now + idx * 0.06);
    env.gain.linearRampToValueAtTime(0.16, now + idx * 0.06 + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.55);
    osc.connect(env);
    env.connect(out);
    osc.start(now + idx * 0.06);
    osc.stop(now + idx * 0.06 + 0.6);
  });
}

/**
 * Urgent bedside telephone ring / call cue.
 */
export function playPhoneRing() {
  const ctx = getSharedAudioContext();
  const now = ctx.currentTime;
  const out = getMasterGainNode();

  for (let i = 0; i < 2; i++) {
    const t = now + i * 0.42;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, t);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.18, t + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(env);
    env.connect(out);
    osc.start(t);
    osc.stop(t + 0.3);
  }
}
