/**
 * The site's UI sound effects, synthesised with the Web Audio API (written with Gemini).
 * Each play* function schedules one sound on the given AudioContext, starting now.
 * When and whether they play is decided in composables/useSfx.js.
 */
import { playElementalFoley } from "./elementalFoley";

// Shared musical scale: F Dorian (Hz)
const SCALE = {
  C4: 261.63,
  D4: 293.66,
  Eb4: 311.13,
  F4: 349.23,
  G4: 392.00,
  Ab4: 415.30,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  F5: 698.46,
  G5: 783.99,
  C6: 1046.50,
};

const noiseCache = new WeakMap();

/**
 * Generates and caches a 1-second white-noise AudioBuffer per AudioContext.
 */
function getNoiseBuffer(ctx) {
  let buffer = noiseCache.get(ctx);
  if (!buffer) {
    const length = ctx.sampleRate;
    buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseCache.set(ctx, buffer);
  }
  return buffer;
}

/**
 * Schedules a click-free pitched voice with optional pitch glide and low-pass filtering.
 */
function triggerTone(ctx, {
  type = "triangle",
  freqStart,
  freqEnd = freqStart,
  startTime,
  glideTime = 0,
  attack = 0.004,
  duration,
  peakGain,
  filterFreqStart = 2200,
  filterFreqEnd = filterFreqStart,
  filterQ = 0.9,
}) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const endTime = startTime + duration;
  const attackEnd = startTime + Math.max(0.003, Math.min(0.008, attack));

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startTime);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      startTime + Math.max(0.005, glideTime || duration)
    );
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakGain), attackEnd);
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  if (type === "sawtooth" || type === "square") {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.setValueAtTime(filterQ, startTime);
    filter.frequency.setValueAtTime(Math.min(2600, filterFreqStart), startTime);
    if (filterFreqEnd !== filterFreqStart) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(120, Math.min(2600, filterFreqEnd)),
        endTime
      );
    }
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(endTime + 0.005);
}

/**
 * Schedules a soft bandpass-filtered noise burst for paper slashes, swishes, and snaps.
 */
function triggerNoise(ctx, {
  freqStart,
  freqEnd = freqStart,
  q = 1.8,
  startTime,
  attack = 0.004,
  peakTime = null,
  duration,
  peakGain,
}) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const endTime = startTime + duration;
  const rampEnd = peakTime
    ? startTime + peakTime
    : startTime + Math.max(0.003, Math.min(0.008, attack));

  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;

  filter.type = "bandpass";
  filter.Q.setValueAtTime(q, startTime);
  filter.frequency.setValueAtTime(Math.min(6000, freqStart), startTime);
  if (freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(150, Math.min(6000, freqEnd)),
      endTime
    );
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakGain), rampEnd);
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  // Random offset avoids identical phase bursts when fired rapidly
  const offset = Math.random() * 0.5;
  src.start(startTime, offset);
  src.stop(endTime + 0.005);
}

// 1. Barely-there brush of crisp cardstock with a tiny muted wood pip (32 ms, <= 0.05 peak).
export function playHover(ctx) {
  const t = ctx.currentTime;
  triggerNoise(ctx, {
    freqStart: 2500,
    freqEnd: 3400,
    q: 1.9,
    startTime: t,
    attack: 0.004,
    duration: 0.028,
    peakGain: 0.022,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.C5,
    freqEnd: SCALE.D5,
    startTime: t,
    glideTime: 0.024,
    attack: 0.004,
    duration: 0.032,
    peakGain: 0.020,
  });
}

// 2. Silky air swish blooming into an enigmatic Dorian minor-9th shimmer (215 ms).
export function playReveal(ctx) {
  const t = ctx.currentTime;
  triggerNoise(ctx, {
    freqStart: 950,
    freqEnd: 3100,
    q: 2.1,
    startTime: t,
    peakTime: 0.045,
    duration: 0.195,
    peakGain: 0.055,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.Ab4,
    freqEnd: SCALE.Bb4,
    startTime: t + 0.015,
    glideTime: 0.14,
    attack: 0.008,
    duration: 0.195,
    peakGain: 0.032,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.D5,
    freqEnd: SCALE.Eb5,
    startTime: t + 0.025,
    glideTime: 0.15,
    attack: 0.008,
    duration: 0.19,
    peakGain: 0.032,
  });
}

// 3. Sharp diagonal paper slash followed by a punchy rising acid-jazz Fm9 stab (520 ms).
export function playStart(ctx) {
  const t = ctx.currentTime;

  // Diagonal slash transient (0 - 125 ms)
  triggerNoise(ctx, {
    freqStart: 4600,
    freqEnd: 1150,
    q: 1.5,
    startTime: t,
    attack: 0.005,
    duration: 0.125,
    peakGain: 0.11,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: 360,
    freqEnd: 165,
    startTime: t,
    glideTime: 0.055,
    attack: 0.004,
    duration: 0.07,
    peakGain: 0.075,
  });

  // Quick grace-note pickup into rising Fm9 chord stab (95 - 520 ms)
  const pickupNotes = [SCALE.C4, SCALE.Eb4, SCALE.G4];
  pickupNotes.forEach((freq) => {
    triggerTone(ctx, {
      type: "sawtooth",
      freqStart: freq,
      startTime: t + 0.095,
      attack: 0.005,
      duration: 0.065,
      peakGain: 0.032,
      filterFreqStart: 1600,
      filterFreqEnd: 1200,
    });
  });

  const stabChord = [SCALE.F4, SCALE.Ab4, SCALE.Eb5, SCALE.G5];
  stabChord.forEach((freq) => {
    triggerTone(ctx, {
      type: "sawtooth",
      freqStart: freq * 0.985,
      freqEnd: freq,
      glideTime: 0.025,
      startTime: t + 0.15,
      attack: 0.006,
      duration: 0.37,
      peakGain: 0.042,
      filterFreqStart: 1950,
      filterFreqEnd: 950,
    });
  });
}

// 4. Accelerating card-spin whoosh that locks into a tight snap impact at 230 ms (450 ms).
export function playFlip(ctx) {
  const t = ctx.currentTime;
  const hitTime = t + 0.23;

  // Spinning whoosh leading up to 0.23 s
  triggerNoise(ctx, {
    freqStart: 780,
    freqEnd: 3500,
    q: 2.2,
    startTime: t,
    peakTime: 0.195,
    duration: 0.234,
    peakGain: 0.085,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.D4,
    freqEnd: SCALE.C5,
    startTime: t + 0.02,
    glideTime: 0.20,
    attack: 0.008,
    duration: 0.212,
    peakGain: 0.035,
  });

  // Tight card-lock impact at exactly 230 ms
  triggerNoise(ctx, {
    freqStart: 2700,
    freqEnd: 1800,
    q: 1.7,
    startTime: hitTime,
    attack: 0.003,
    duration: 0.048,
    peakGain: 0.065,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.C5,
    freqEnd: SCALE.C4,
    startTime: hitTime,
    glideTime: 0.042,
    attack: 0.003,
    duration: 0.085,
    peakGain: 0.075,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.F4,
    startTime: hitTime,
    attack: 0.005,
    duration: 0.22,
    peakGain: 0.025,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.C5,
    startTime: hitTime,
    attack: 0.005,
    duration: 0.22,
    peakGain: 0.025,
  });
}

// 5. Crisp upward Dorian fourth pop with a bright octave sparkle (155 ms).
export function playConfirm(ctx) {
  const t = ctx.currentTime;
  triggerNoise(ctx, {
    freqStart: 3200,
    freqEnd: 3800,
    q: 1.8,
    startTime: t,
    attack: 0.003,
    duration: 0.03,
    peakGain: 0.042,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.C5,
    startTime: t,
    attack: 0.004,
    duration: 0.055,
    peakGain: 0.095,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.F5,
    startTime: t + 0.045,
    attack: 0.004,
    duration: 0.11,
    peakGain: 0.11,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.C6,
    startTime: t + 0.045,
    attack: 0.004,
    duration: 0.11,
    peakGain: 0.042,
  });
}

// 6. Dry, neutral index-card tick for switching tabs or team members (52 ms).
export function playTab(ctx) {
  const t = ctx.currentTime;
  triggerNoise(ctx, {
    freqStart: 2800,
    freqEnd: 2200,
    q: 2.0,
    startTime: t,
    attack: 0.003,
    duration: 0.026,
    peakGain: 0.045,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.F5,
    freqEnd: SCALE.C5,
    startTime: t,
    glideTime: 0.024,
    attack: 0.003,
    duration: 0.052,
    peakGain: 0.085,
  });
}

// 7. Gentle downward mirror of playConfirm that settles softly when closing (125 ms).
export function playBack(ctx) {
  const t = ctx.currentTime;
  triggerNoise(ctx, {
    freqStart: 2200,
    freqEnd: 1400,
    q: 1.8,
    startTime: t,
    attack: 0.004,
    duration: 0.038,
    peakGain: 0.030,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.F5,
    startTime: t,
    attack: 0.005,
    duration: 0.05,
    peakGain: 0.085,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.C5,
    startTime: t + 0.04,
    attack: 0.005,
    duration: 0.085,
    peakGain: 0.095,
  });
  triggerTone(ctx, {
    type: "triangle",
    freqStart: SCALE.F4,
    startTime: t + 0.04,
    attack: 0.005,
    duration: 0.085,
    peakGain: 0.038,
  });
}

// 8. Elemental detail transitions — physical-modeling stereo anime/comic foley buffers.
export function playElementBlackFire(ctx) {
  playElementalFoley(ctx, "black-fire", 0.96);
}

export function playElementLightning(ctx) {
  playElementalFoley(ctx, "lightning", 0.98);
}

export function playElementDarkLight(ctx) {
  playElementalFoley(ctx, "dark-light", 0.98);
}

export function playElementWater(ctx) {
  playElementalFoley(ctx, "water", 0.96);
}
