/**
 * Procedural stereo physical-modeling foley synthesis for anime/comic elemental transitions.
 * Renders real acoustic waveforms sample-by-sample into cached stereo AudioBuffers:
 *   - black-fire : Savage anime flamethrower ignition + roaring combustion turbulence + searing embers
 *   - lightning  : Supersonic air-split whip + jagged Tesla-coil plasma arcs + Zenitsu-style thunderclap
 *   - dark-light : Dark obsidian mirror slam + brittle windshield cracks + explosive crystal shard cascade
 *   - water      : Anime water-breathing wave surge + wet resonant breaker crash + Minnaert splash spray
 */

const busCache = new WeakMap();
const bufferCache = new WeakMap();

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function makeRng(seed) {
  let s = seed | 0 || 0x13579bdf;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function makeBiquad(sampleRate) {
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;

  return {
    set(type, freq, q = 1) {
      const f = clamp(freq, 25, sampleRate * 0.44);
      const w0 = (2 * Math.PI * f) / sampleRate;
      const cosW = Math.cos(w0);
      const alpha = Math.sin(w0) / (2 * Math.max(0.15, q));
      const a0 = 1 + alpha;

      if (type === "lowpass") {
        b0 = ((1 - cosW) * 0.5) / a0;
        b1 = (1 - cosW) / a0;
        b2 = b0;
      } else if (type === "highpass") {
        b0 = ((1 + cosW) * 0.5) / a0;
        b1 = -(1 + cosW) / a0;
        b2 = b0;
      } else {
        b0 = alpha / a0;
        b1 = 0;
        b2 = -alpha / a0;
      }
      a1 = (-2 * cosW) / a0;
      a2 = (1 - alpha) / a0;
    },
    process(x) {
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      return y;
    },
  };
}

function makeTurbulence(sr, rateHz, rand) {
  const stepSamples = Math.max(1, Math.round(sr / rateHz));
  let cur = rand() * 2 - 1;
  let next = rand() * 2 - 1;
  let count = 0;
  return () => {
    if (count >= stepSamples) {
      count = 0;
      cur = next;
      next = rand() * 2 - 1;
    }
    const u = count / stepSamples;
    const s = u * u * (3 - 2 * u);
    count++;
    return cur + (next - cur) * s;
  };
}

/**
 * Ultra-fast damped modal resonator using complex phasor recurrence (ZERO Math.sin/exp per sample).
 */
function addModalImpulse(L, R, sr, startSec, modes, decaySec, amp, pan) {
  const startIdx = Math.floor(startSec * sr);
  const len = Math.min(Math.ceil(decaySec * 5.2 * sr), L.length - startIdx);
  if (startIdx < 0 || len <= 2) return;

  const panL = Math.cos(((pan + 1) * Math.PI) / 4) * amp;
  const panR = Math.sin(((pan + 1) * Math.PI) / 4) * amp;
  const invSr = 1 / sr;
  const baseDecay = Math.max(0.0005, decaySec);
  const attackSamples = Math.max(1, Math.floor(sr * 0.0002));

  for (let m = 0; m < modes.length; m++) {
    const [freq, weight, dampMult, phase] = modes[m];
    if (freq >= sr * 0.45) continue;
    const w = 2 * Math.PI * freq * invSr;
    const r = Math.exp(-invSr / (baseDecay / dampMult));
    const dr = r * Math.cos(w);
    const di = r * Math.sin(w);
    let re = Math.cos(phase) * weight;
    let im = Math.sin(phase) * weight;

    for (let i = 0; i < len; i++) {
      const envAtt = i < attackSamples ? i / attackSamples : 1;
      const s = im * envAtt;
      const idx = startIdx + i;
      L[idx] += s * panL;
      R[idx] += s * panR;
      const nRe = re * dr - im * di;
      im = re * di + im * dr;
      re = nRe;
    }
  }
}

/**
 * Punchy anime/comic sub-impact chest thump (tight transient + deep pitch drop).
 */
function addSubBoom(L, R, sr, startSec, durSec, fStart, fEnd, amp, pan = 0, drive = 1.5) {
  const startIdx = Math.floor(startSec * sr);
  const len = Math.min(Math.ceil(durSec * sr), L.length - startIdx);
  if (startIdx < 0 || len <= 1) return;

  const panL = Math.cos(((pan + 1) * Math.PI) / 4) * amp;
  const panR = Math.sin(((pan + 1) * Math.PI) / 4) * amp;
  const invSr = 1 / sr;
  const normDrive = drive > 1 ? 1 / Math.tanh(drive) : 1;
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i * invSr;
    const u = t / durSec;
    const freq = fEnd + (fStart - fEnd) * Math.exp(-u * 7.8);
    phase += 2 * Math.PI * freq * invSr;
    const attack = t < 0.0025 ? t / 0.0025 : 1;
    const env = attack * Math.pow(1 - u, 2.15);
    const raw = Math.sin(phase) * env;
    const sample = drive > 1 ? Math.tanh(raw * drive) * normDrive : raw;
    const idx = startIdx + i;
    L[idx] += sample * panL;
    R[idx] += sample * panR;
  }
}

/**
 * Sharp comic-book panel slash / blade air-tear transient.
 */
function addComicSlash(L, R, sr, startSec, durSec, fHigh, fLow, amp, panStart, panEnd, rand) {
  const startIdx = Math.floor(startSec * sr);
  const len = Math.min(Math.ceil(durSec * sr), L.length - startIdx);
  if (startIdx < 0 || len <= 2) return;

  const bp = makeBiquad(sr);
  const hp = makeBiquad(sr);
  hp.set("highpass", 2000, 0.8);

  for (let i = 0; i < len; i++) {
    const u = i / len;
    if ((i & 15) === 0) {
      const f = fHigh * Math.pow(fLow / fHigh, Math.pow(u, 0.7));
      bp.set("bandpass", f, 1.9);
    }
    const noise = rand() * 2 - 1;
    const env = (u < 0.07 ? u / 0.07 : 1) * Math.pow(1 - u, 1.85);
    const s = (bp.process(noise) * 0.85 + hp.process(noise) * 0.4 * Math.exp(-u * 4.5)) * env * amp;

    const pan = panStart + (panEnd - panStart) * u;
    const idx = startIdx + i;
    L[idx] += s * Math.cos(((pan + 1) * Math.PI) / 4);
    R[idx] += s * Math.sin(((pan + 1) * Math.PI) / 4);
  }
}

/**
 * Real acoustic Minnaert water-bubble chirp (short upward-sweeping liquid micro-pop).
 * Layering hundreds of fast overlapping chirps inside surf noise creates authentic wet splashing water!
 */
function addWaterDropletChirp(L, R, sr, startSec, durSec, fStart, fEnd, amp, pan) {
  const startIdx = Math.floor(startSec * sr);
  const len = Math.min(Math.ceil(durSec * sr), L.length - startIdx);
  if (startIdx < 0 || len <= 3) return;

  const panL = Math.cos(((pan + 1) * Math.PI) / 4) * amp;
  const panR = Math.sin(((pan + 1) * Math.PI) / 4) * amp;
  const invSr = 1 / sr;
  const invLen = 1 / len;
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const u = i * invLen;
    const freq = fStart + (fEnd - fStart) * u * u;
    phase += 2 * Math.PI * freq * invSr;
    // Fast asymmetric bubble-collapse envelope
    const env = Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * Math.exp(-u * 3.8);
    const s = Math.sin(phase) * env;
    const idx = startIdx + i;
    L[idx] += s * panL;
    R[idx] += s * panR;
  }
}

/**
 * DC removal, dynamic-preserving punch saturation, clean edges & -0.5 dB normalization.
 */
function finalizeStereo(L, R, sr) {
  const n = L.length;
  let meanL = 0;
  let meanR = 0;
  for (let i = 0; i < n; i++) {
    meanL += L[i];
    meanR += R[i];
  }
  meanL /= n;
  meanR /= n;

  let rawPeak = 0.0001;
  for (let i = 0; i < n; i++) {
    const aL = Math.abs(L[i] - meanL);
    const aR = Math.abs(R[i] - meanR);
    if (aL > rawPeak) rawPeak = aL;
    if (aR > rawPeak) rawPeak = aR;
  }

  const preNorm = 1.38 / rawPeak;
  const fadeIn = Math.min(Math.floor(sr * 0.002), n);
  const fadeOut = Math.min(Math.floor(sr * 0.055), n);

  let peak = 0.0001;
  for (let i = 0; i < n; i++) {
    let l = Math.tanh((L[i] - meanL) * preNorm);
    let r = Math.tanh((R[i] - meanR) * preNorm);

    if (i < fadeIn) {
      const g = i / fadeIn;
      l *= g;
      r *= g;
    } else if (i > n - fadeOut) {
      const g = (n - i) / fadeOut;
      l *= g * g;
      r *= g * g;
    }

    L[i] = l;
    R[i] = r;
    const aL = Math.abs(l);
    const aR = Math.abs(r);
    if (aL > peak) peak = aL;
    if (aR > peak) peak = aR;
  }

  const gain = 0.94 / peak;
  for (let i = 0; i < n; i++) {
    L[i] *= gain;
    R[i] *= gain;
  }
}

// ---- 1. DIO — API HITAM (Pure Roaring Flame Wave + Natural Fire Billow & Authentic Fire Crackles) ----
export function synthesizeBlackFire(sr) {
  const dur = 1.04;
  const n = Math.floor(sr * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rand = makeRng(0x51a7f12e);

  // Pure organic roaring fire: NO bass-drop booms, NO blade slashes — 100% real flame wave + crackles
  const billowLpL = makeBiquad(sr);
  const billowLpR = makeBiquad(sr);
  const flameBpL = makeBiquad(sr);
  const flameBpR = makeBiquad(sr);
  const hissHpL = makeBiquad(sr);
  const hissHpR = makeBiquad(sr);

  // Overlapping organic flame-tongue gusts (makes real fire flutter & lap alive!)
  const gustSlowL = makeTurbulence(sr, 6.2, rand);
  const gustSlowR = makeTurbulence(sr, 6.9, rand);
  const gustMidL = makeTurbulence(sr, 14.5, rand);
  const gustMidR = makeTurbulence(sr, 16.2, rand);
  const gustFastL = makeTurbulence(sr, 28.0, rand);
  const gustFastR = makeTurbulence(sr, 31.0, rand);

  let brownL = 0, brownR = 0;
  let pinkL = 0, pinkR = 0;

  for (let i = 0; i < n; i++) {
    const t = i / sr;

    if ((i & 31) === 0) {
      // Smooth continuous flame-wave flare (ignites cleanly 0.00->0.42s, billows past -> 1.04s)
      const flare =
        t < 0.42
          ? Math.pow(t / 0.42, 0.55)
          : Math.exp(-(t - 0.42) * 3.1);
      const wavePeak = Math.exp(-Math.pow((t - 0.36) / 0.24, 2));

      // Warm low-end flame billow (real open-fire combustion rumble 65-240 Hz)
      billowLpL.set("lowpass", 95 + flare * 135 + wavePeak * 70, 1.05);
      billowLpR.set("lowpass", 102 + flare * 145 + wavePeak * 75, 1.05);

      // Sweeping mid-band open flame FWOOSH (240-1150 Hz)
      flameBpL.set("bandpass", 260 + flare * 680 + wavePeak * 320, 0.85);
      flameBpR.set("bandpass", 285 + flare * 740 + wavePeak * 340, 0.85);

      // Crisp warm air/flame hiss above 1.9 kHz
      hissHpL.set("bandpass", 2100 + wavePeak * 1400, 0.7);
      hissHpR.set("bandpass", 2350 + wavePeak * 1500, 0.7);
    }

    const wL = rand() * 2 - 1;
    const wR = rand() * 2 - 1;
    brownL = clamp(brownL * 0.982 + wL * 0.145, -2.2, 2.2);
    brownR = clamp(brownR * 0.982 + wR * 0.145, -2.2, 2.2);
    pinkL = pinkL * 0.88 + wL * 0.34;
    pinkR = pinkR * 0.88 + wR * 0.34;

    // Natural lapping fire modulation (smooth gusts + fast licks)
    const lapL = Math.max(0.18, 0.62 + 0.28 * gustSlowL() + 0.22 * gustMidL() + 0.12 * gustFastL());
    const lapR = Math.max(0.18, 0.62 + 0.28 * gustSlowR() + 0.22 * gustMidR() + 0.12 * gustFastR());

    // Single smooth flame-curtain envelope: quick torch flare-up -> roaring sweep -> warm ember decay
    const attack = t < 0.065 ? Math.pow(t / 0.065, 0.7) : 1;
    const body =
      t < 0.44
        ? 0.55 + 0.48 * Math.sin(((t / 0.44) * Math.PI) * 0.5)
        : Math.exp(-(t - 0.44) * 3.15);
    const env = attack * body;

    // Subtle stereo flame sweep Left -> Right matching the diagonal flame wave
    const pan = clamp(-0.48 + (t / 0.78) * 0.96, -0.52, 0.52);
    const pL = Math.cos(((pan + 1) * Math.PI) / 4);
    const pR = Math.sin(((pan + 1) * Math.PI) / 4);

    const billowL = billowLpL.process(brownL * 2.15) * lapL;
    const billowR = billowLpR.process(brownR * 2.15) * lapR;
    const whooshL = flameBpL.process(pinkL * 1.85) * (0.62 + 0.38 * lapL);
    const whooshR = flameBpR.process(pinkR * 1.85) * (0.62 + 0.38 * lapR);
    const hissL = hissHpL.process(wL) * 0.28 * lapL;
    const hissR = hissHpR.process(wR) * 0.28 * lapR;

    L[i] += (billowL * 0.82 + whooshL * 0.78 + hissL) * env * (0.52 + pL * 0.68);
    R[i] += (billowR * 0.82 + whooshR * 0.78 + hissR) * env * (0.52 + pR * 0.68);
  }

  // Authentic dry broadband fire crackles & pops (filtered micro-burst noise, ZERO metallic pitch!)
  const crackBp = makeBiquad(sr);
  for (let c = 0; c < 85; c++) {
    const startSec = 0.04 + Math.pow(rand(), 0.92) * 0.94;
    const startIdx = Math.floor(startSec * sr);
    const lenC = Math.min(Math.floor(sr * (0.0012 + rand() * 0.0042)), n - startIdx);
    if (startIdx < 0 || lenC <= 3) continue;

    crackBp.set("bandpass", 1900 + rand() * 5800, 1.3 + rand() * 1.6);
    const amp = (0.35 + rand() * 0.75) * (startSec > 0.2 ? 1 : 0.65);
    const pan = (rand() - 0.5) * 1.8;
    const pL = Math.cos(((pan + 1) * Math.PI) / 4) * amp;
    const pR = Math.sin(((pan + 1) * Math.PI) / 4) * amp;

    // Seed transient spike + tiny crackling decay
    for (let k = 0; k < lenC; k++) {
      const u = k / lenC;
      const src = k < 3 ? (rand() * 2 - 1) * 2.4 : (rand() * 2 - 1) * Math.exp(-u * 6.5);
      const s = crackBp.process(src) * Math.exp(-u * 4.5);
      L[startIdx + k] += s * pL;
      R[startIdx + k] += s * pR;
    }
  }

  finalizeStereo(L, R, sr);
  return { L, R };
}

// ---- 2. FAHMI — LISTRIK (Zenitsu Thunderclap & Flash + Jagged Tesla Plasma Arcs + Sky-Split Boom) ----
export function synthesizeLightning(sr) {
  const dur = 1.08;
  const n = Math.floor(sr * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rand = makeRng(0x7e51a991);

  // 1. Blistering initial lightning-slash crack (0.00s)
  addComicSlash(L, R, sr, 0.0, 0.12, 10200, 950, 0.9, -0.88, 0.88, rand);
  addSubBoom(L, R, sr, 0.0, 0.2, 220, 44, 0.62, -0.25, 2.2);

  // 2. ANIME THUNDERCLAP STRIKE at 0.39s (right after a 25ms dramatic breath-duck for MASSIVE impact!)
  addComicSlash(L, R, sr, 0.388, 0.14, 11800, 680, 1.15, 0.65, -0.65, rand);
  addSubBoom(L, R, sr, 0.39, 0.64, 162, 25, 1.12, 0.0, 2.5);
  addSubBoom(L, R, sr, 0.51, 0.5, 95, 26, 0.52, 0.58, 1.7);

  const hpL = makeBiquad(sr);
  const hpR = makeBiquad(sr);
  const arcBpL = makeBiquad(sr);
  const arcBpR = makeBiquad(sr);
  const thLpL = makeBiquad(sr);
  const thLpR = makeBiquad(sr);

  const stutterL = makeTurbulence(sr, 58, rand);
  const stutterR = makeTurbulence(sr, 64, rand);
  const thunderModL = makeTurbulence(sr, 10, rand);
  const thunderModR = makeTurbulence(sr, 12, rand);

  let brownL = 0, brownR = 0;
  let arcPhase = 0;

  const thunderEchoes = [
    { at: 0.39, dur: 0.65, amp: 1.15, pan: -0.06 },
    { at: 0.46, dur: 0.56, amp: 0.72, pan: 0.65 },
    { at: 0.555, dur: 0.48, amp: 0.55, pan: -0.65 },
    { at: 0.675, dur: 0.36, amp: 0.36, pan: 0.42 },
  ];

  for (let i = 0; i < n; i++) {
    const t = i / sr;

    if ((i & 31) === 0) {
      hpL.set("highpass", 3100, 0.75);
      hpR.set("highpass", 3400, 0.75);
      arcBpL.set("bandpass", 2200 + (t < 0.45 ? t * 3800 : 1200), 1.6);
      arcBpR.set("bandpass", 2600 + (t < 0.45 ? t * 3400 : 950), 1.6);
      const thCut = t < 0.388 ? 160 : 680 * Math.exp(-(t - 0.388) * 3.2) + 65;
      thLpL.set("lowpass", thCut, 1.15);
      thLpR.set("lowpass", thCut * 1.08, 1.15);
    }

    const wL = rand() * 2 - 1;
    const wR = rand() * 2 - 1;
    brownL = clamp(brownL * 0.982 + wL * 0.17, -2.4, 2.4);
    brownR = clamp(brownR * 0.982 + wR * 0.17, -2.4, 2.4);

    // 25ms dramatic anime silence-breath (0.360..0.386s) right before the sky-splitting thunderbolt!
    const preDuck = t > 0.358 && t < 0.387 ? 0.18 : 1;

    // 1. Supersonic whip cracks
    const crackEnv =
      Math.exp(-t * 42) * 1.0 + (t >= 0.388 ? Math.exp(-(t - 0.388) * 28) * 1.65 : 0);
    const crackL = hpL.process(wL) * crackEnv;
    const crackR = hpR.process(wR) * crackEnv;

    // 2. Real Tesla-coil / Jacob's-ladder jagged pulse-train electricity (unmistakable KZZZT-BZZZT arcs!)
    const arcRate = 115 + (t < 0.42 ? t * 140 : 40) + stutterL() * 45;
    arcPhase += arcRate / sr;
    if (arcPhase >= 1) arcPhase -= 1;
    // Ultra-narrow jagged discharge impulse (width 8% of cycle -> raspy real high-voltage arc, NOT a beep!)
    const pulse = arcPhase < 0.08 ? 1 - arcPhase / 0.08 : 0;

    const arcWindow =
      (t < 0.62 ? (t < 0.01 ? t / 0.01 : Math.exp(-Math.max(0, t - 0.42) * 8.2)) : 0) * preDuck;
    const gateL = stutterL() > -0.05 ? 1 : 0.08;
    const gateR = stutterR() > -0.05 ? 1 : 0.08;
    const dischargeL = (pulse * (wL * 2.2 + 0.9) + wL * wL * wL * 3.8);
    const dischargeR = (pulse * (wR * 2.2 + 0.9) + wR * wR * wR * 3.8);
    const arcL = Math.tanh(arcBpL.process(dischargeL) * 2.6) * gateL * arcWindow;
    const arcR = Math.tanh(arcBpR.process(dischargeR) * 2.6) * gateR * arcWindow;

    // 3. Multi-reflection rolling thunderclap
    let thEnvL = 0;
    let thEnvR = 0;
    for (let h = 0; h < thunderEchoes.length; h++) {
      const hit = thunderEchoes[h];
      if (t >= hit.at && t < hit.at + hit.dur) {
        const dt = t - hit.at;
        const env = (dt < 0.006 ? dt / 0.006 : 1) * Math.exp(-dt * 4.4) * hit.amp;
        thEnvL += env * Math.cos(((hit.pan + 1) * Math.PI) / 4);
        thEnvR += env * Math.sin(((hit.pan + 1) * Math.PI) / 4);
      }
    }
    const rumbL = thLpL.process(brownL * 2.2) * (0.68 + 0.4 * Math.abs(thunderModL()));
    const rumbR = thLpR.process(brownR * 2.2) * (0.68 + 0.4 * Math.abs(thunderModR()));

    L[i] += crackL * 0.78 + arcL * 0.64 + rumbL * thEnvL * 1.0;
    R[i] += crackR * 0.78 + arcR * 0.64 + rumbR * thEnvR * 1.0;
  }

  // 52 razor-sharp branching electric spark snaps darting Left <-> Right
  for (let s = 0; s < 52; s++) {
    const startSec = s < 22 ? rand() * 0.35 : 0.388 + rand() * 0.48;
    const f = 3400 + rand() * 7600;
    const amp = (startSec > 0.385 && startSec < 0.47 ? 0.46 : 0.26) * (0.55 + rand() * 0.65);
    addModalImpulse(
      L,
      R,
      sr,
      startSec,
      [
        [f, 0.82, 1, rand() * 6.28],
        [f * 1.39, 0.55, 1.9, rand() * 6.28],
      ],
      0.0007 + rand() * 0.0022,
      amp,
      (rand() - 0.5) * 1.92
    );
  }

  finalizeStereo(L, R, sr);
  return { L, R };
}

// ---- 3. TRIZTAN — KACA PECAH HITAM PURPLE WINE (Brittle Windshield Cracks -> Explosive Crystal Shatter) ----
export function synthesizeGlassShatter(sr) {
  const dur = 1.12;
  const n = Math.floor(sr * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rand = makeRng(0x61a5599c);

  // 1. Dark comic obsidian mirror seal slam (0.00s) + HEAVY SHATTER IMPACT at exact 0.44s!
  addComicSlash(L, R, sr, 0.0, 0.12, 3400, 260, 0.56, -0.5, 0.5, rand);
  addSubBoom(L, R, sr, 0.0, 0.22, 158, 40, 0.58, 0, 1.9);
  addSubBoom(L, R, sr, 0.44, 0.56, 162, 27, 1.05, 0, 2.4);

  const tensionBp = makeBiquad(sr);
  const crashHpL = makeBiquad(sr);
  const crashHpR = makeBiquad(sr);
  const crashMidL = makeBiquad(sr);
  const crashMidR = makeBiquad(sr);

  crashHpL.set("highpass", 2900, 0.75);
  crashHpR.set("highpass", 3200, 0.75);
  crashMidL.set("bandpass", 2050, 1.25);
  crashMidR.set("bandpass", 2350, 1.25);

  for (let i = 0; i < n; i++) {
    const t = i / sr;

    if ((i & 31) === 0 && t < 0.445) {
      tensionBp.set("bandpass", 320 + Math.pow(t / 0.44, 2.2) * 3600, 2.4);
    }

    const wL = rand() * 2 - 1;
    const wR = rand() * 2 - 1;

    if (t < 0.44) {
      const pullEnv = Math.pow(t / 0.44, 2.6) * 0.28;
      const pull = tensionBp.process((wL + wR) * 0.5) * pullEnv;
      L[i] += pull;
      R[i] += pull;
    }

    // 0.44s explosive bright tempered-glass shatter crash
    if (t >= 0.438) {
      const dt = t - 0.438;
      const burst = Math.exp(-dt * 32) * 1.45 + Math.exp(-dt * 7.8) * 0.36;
      const crunchL = (crashHpL.process(wL) * 1.15 + crashMidL.process(wL) * 0.52) * burst;
      const crunchR = (crashHpR.process(wR) * 1.15 + crashMidR.process(wR) * 0.52) * burst;
      L[i] += crunchL * 0.9;
      R[i] += crunchR * 0.9;
    }
  }

  // 2. REAL Brittle Windshield/Mirror Spiderweb Cracks (KRK... KRTK... KRRTK!)
  const crackEvents = [
    { at: 0.095, count: 4, amp: 0.38, pan: -0.32 },
    { at: 0.175, count: 5, amp: 0.46, pan: 0.36 },
    { at: 0.255, count: 6, amp: 0.54, pan: -0.42 },
    { at: 0.345, count: 7, amp: 0.64, pan: 0.24 },
  ];
  crackEvents.forEach((ev) => {
    for (let k = 0; k < ev.count; k++) {
      const tCrack = ev.at + k * (0.003 + rand() * 0.0048);
      const f0 = 3500 + rand() * 5900;
      addModalImpulse(
        L,
        R,
        sr,
        tCrack,
        [
          [f0, 0.74, 1, rand() * 6.28],
          [f0 * 1.53, 0.6, 1.35, rand() * 6.28],
          [f0 * 2.21, 0.44, 1.9, rand() * 6.28],
        ],
        0.0018 + rand() * 0.0038,
        ev.amp * (0.65 + rand() * 0.55),
        clamp(ev.pan + (rand() - 0.5) * 0.65, -0.92, 0.92)
      );
    }
  });

  // 3. 84 REAL Physical Modal Shattered Glass Shards exploding & sparkling across stereo L/R!
  for (let s = 0; s < 84; s++) {
    const isInitial = s < 44;
    const tShard = isInitial
      ? 0.44 + Math.pow(rand(), 1.5) * 0.14
      : 0.52 + rand() * 0.52;
    const f0 = 2400 + rand() * 6000;
    const ratio2 = 1.37 + rand() * 0.24;
    const ratio3 = 2.09 + rand() * 0.46;
    const decay = isInitial ? 0.012 + rand() * 0.028 : 0.01 + rand() * 0.036;
    const amp = isInitial
      ? 0.24 + rand() * 0.3
      : (0.1 + rand() * 0.2) * Math.max(0.15, 1 - (tShard - 0.52) / 0.58);
    const pan = (rand() - 0.5) * 1.92;

    const modes = [
      [f0, 0.7, 1, rand() * 6.28],
      [f0 * ratio2, 0.54, 1.35, rand() * 6.28],
      [Math.min(14000, f0 * ratio3), 0.36, 1.9, rand() * 6.28],
    ];
    addModalImpulse(L, R, sr, tShard, modes, decay, amp, pan);

    if (s % 2 === 0 && tShard + 0.065 < dur - 0.05) {
      addModalImpulse(
        L,
        R,
        sr,
        tShard + 0.022 + rand() * 0.048,
        modes,
        decay * 0.72,
        amp * 0.56,
        clamp(pan + (rand() - 0.5) * 0.42, -0.95, 0.95)
      );
    }
  }

  finalizeStereo(L, R, sr);
  return { L, R };
}

// ---- 4. SETO — AIR (Anime Water-Breathing Tidal Slash + Wet Liquid Slosh + Real Splash Spray) ----
export function synthesizeWaterWave(sr) {
  const dur = 1.06;
  const n = Math.floor(sr * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const rand = makeRng(0x0cea1177);

  // 1. Sleek anime water-blade slash entry + rising heavy ocean swell + crashing breaker slam (0.37s)
  addComicSlash(L, R, sr, 0.0, 0.2, 3600, 460, 0.58, -0.78, 0.65, rand);
  addSubBoom(L, R, sr, 0.015, 0.42, 108, 42, 0.55, -0.25, 1.5);
  addSubBoom(L, R, sr, 0.365, 0.52, 142, 32, 0.85, 0.08, 1.8);

  const deepLpL = makeBiquad(sr);
  const deepLpR = makeBiquad(sr);
  // High-Q resonant moving liquid cavities (gives authentic WET tumbling-water character instead of dry wind!)
  const liq1L = makeBiquad(sr);
  const liq1R = makeBiquad(sr);
  const liq2L = makeBiquad(sr);
  const liq2R = makeBiquad(sr);
  const sprayHpL = makeBiquad(sr);
  const sprayHpR = makeBiquad(sr);

  const gurgle1L = makeTurbulence(sr, 11.5, rand);
  const gurgle1R = makeTurbulence(sr, 13.0, rand);
  const gurgle2L = makeTurbulence(sr, 22.0, rand);
  const gurgle2R = makeTurbulence(sr, 24.5, rand);

  let brownL = 0, brownR = 0;
  let pinkL = 0, pinkR = 0;

  for (let i = 0; i < n; i++) {
    const t = i / sr;

    if ((i & 31) === 0) {
      const surge = t < 0.42 ? Math.pow(t / 0.42, 0.72) : Math.exp(-(t - 0.42) * 3.1);
      const crash = t >= 0.32 ? Math.exp(-Math.pow((t - 0.41) / 0.14, 2)) : 0;

      deepLpL.set("lowpass", 140 + surge * 580 + crash * 360, 1.3);
      deepLpR.set("lowpass", 155 + surge * 620 + crash * 400, 1.3);

      // Rapidly shifting resonant wet cavities (Q = 4.2 & 3.4 -> genuine rushing liquid slosh!)
      const c1 = clamp(320 + surge * 780 + gurgle1L() * 260, 180, 1800);
      const c2 = clamp(820 + surge * 1650 + crash * 1100 + gurgle2R() * 480, 420, 4200);
      liq1L.set("bandpass", c1, 4.2);
      liq1R.set("bandpass", c1 * 1.15, 4.2);
      liq2L.set("bandpass", c2, 3.2);
      liq2R.set("bandpass", c2 * 0.88, 3.2);

      sprayHpL.set("highpass", 2800 + (1 - crash) * 1700, 0.8);
      sprayHpR.set("highpass", 3100 + (1 - crash) * 1700, 0.8);
    }

    const wL = rand() * 2 - 1;
    const wR = rand() * 2 - 1;
    brownL = clamp(brownL * 0.98 + wL * 0.15, -2.2, 2.2);
    brownR = clamp(brownR * 0.98 + wR * 0.15, -2.2, 2.2);
    pinkL = pinkL * 0.86 + wL * 0.38;
    pinkR = pinkR * 0.86 + wR * 0.38;

    const swell = Math.exp(-Math.pow((t - 0.2) / 0.17, 2)) * 0.68;
    const crest = Math.exp(-Math.pow((t - 0.43) / 0.18, 2)) * 1.12;
    const wash = t > 0.43 ? Math.exp(-(t - 0.43) * 3.3) * 0.42 : 0;
    const bodyEnv = (t < 0.035 ? t / 0.035 : 1) * (swell + crest + wash);

    const crashEnv =
      t >= 0.33
        ? (t < 0.395 ? (t - 0.33) / 0.065 : Math.exp(-(t - 0.395) * 4.0))
        : 0;

    const pan = clamp(-0.58 + (t / 0.8) * 1.16, -0.62, 0.62);
    const pL = Math.cos(((pan + 1) * Math.PI) / 4);
    const pR = Math.sin(((pan + 1) * Math.PI) / 4);

    const deepL = deepLpL.process(brownL * 1.9);
    const deepR = deepLpR.process(brownR * 1.9);
    // Boosted resonant wet cavities
    const wetL = liq1L.process(pinkL * 2.8) * 0.72 + liq2L.process(pinkL * 2.2) * 0.62;
    const wetR = liq1R.process(pinkR * 2.8) * 0.72 + liq2R.process(pinkR * 2.2) * 0.62;
    const sprayL = sprayHpL.process(wL) * (0.62 + 0.38 * gurgle2L()) * crashEnv;
    const sprayR = sprayHpR.process(wR) * (0.62 + 0.38 * gurgle2R()) * crashEnv;

    L[i] += (deepL * 0.48 + wetL * 0.78) * bodyEnv * (0.48 + pL * 0.72) + sprayL * 0.62;
    R[i] += (deepR * 0.48 + wetR * 0.78) * bodyEnv * (0.48 + pR * 0.72) + sprayR * 0.62;
  }

  // 280 overlapping physical Minnaert upward-chirping water droplets & foam bubbles!
  // Fused densely inside the wave crest, this produces an unmistakable WET SPLASHING WATER sound!
  for (let d = 0; d < 280; d++) {
    const inCrash = d < 170;
    const startSec = inCrash
      ? 0.3 + Math.pow(rand(), 1.2) * 0.42
      : 0.05 + rand() * 0.92;
    const durD = 0.0045 + rand() * 0.015;
    const f0 = 420 + Math.pow(rand(), 1.35) * 3200;
    const f1 = f0 * (1.35 + rand() * 0.55);
    const amp = (inCrash ? 0.14 + rand() * 0.18 : 0.07 + rand() * 0.11) * (startSec > 0.75 ? 0.6 : 1);
    const pan = (rand() - 0.5) * 1.9;
    addWaterDropletChirp(L, R, sr, startSec, durD, f0, f1, amp, pan);
  }

  finalizeStereo(L, R, sr);
  return { L, R };
}

// ---- Stereo Cinematic Playback Engine (Cached Buffers + Dark Plate Reverb + Bus Compressor) ----

function createReverbImpulse(ctx) {
  const sr = ctx.sampleRate;
  const dur = 0.56;
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(2, len, sr);
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  const rand = makeRng(0x4e7e2b01);

  const lpL = makeBiquad(sr);
  const lpR = makeBiquad(sr);
  lpL.set("lowpass", 4900, 0.7);
  lpR.set("lowpass", 4500, 0.7);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const env = t < 0.011 ? t / 0.011 : Math.exp(-(t - 0.011) * 7.2);
    L[i] = lpL.process(rand() * 2 - 1) * env * 0.6;
    R[i] = lpR.process(rand() * 2 - 1) * env * 0.6;
  }
  return buf;
}

function getCinemaBus(ctx) {
  let bus = busCache.get(ctx);
  if (!bus) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 10;
    comp.ratio.value = 6;
    comp.attack.value = 0.0015;
    comp.release.value = 0.14;

    const master = ctx.createGain();
    master.gain.value = 0.92;

    const dry = ctx.createGain();
    dry.gain.value = 0.95;

    const wet = ctx.createGain();
    wet.gain.value = 0.28;

    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx);

    dry.connect(comp);
    convolver.connect(wet);
    wet.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);

    bus = { dry, reverb: convolver };
    busCache.set(ctx, bus);
  }
  return bus;
}

const SYNTH_MAP = {
  "black-fire": synthesizeBlackFire,
  lightning: synthesizeLightning,
  "dark-light": synthesizeGlassShatter,
  water: synthesizeWaterWave,
};

function getOrBuildBuffer(ctx, element) {
  let map = bufferCache.get(ctx);
  if (!map) {
    map = new Map();
    bufferCache.set(ctx, map);
  }
  let audioBuf = map.get(element);
  if (!audioBuf) {
    const synth = SYNTH_MAP[element] || synthesizeBlackFire;
    const { L, R } = synth(ctx.sampleRate);
    audioBuf = ctx.createBuffer(2, L.length, ctx.sampleRate);
    audioBuf.copyToChannel(L, 0);
    audioBuf.copyToChannel(R, 1);
    map.set(element, audioBuf);
  }
  return audioBuf;
}

/** Pre-renders all 4 elemental foley buffers quietly after audio unlocks so first click has 0ms latency. */
export function prewarmElementalFoley(ctx) {
  if (!ctx) return;
  const elements = Object.keys(SYNTH_MAP);
  elements.forEach((el, idx) => {
    setTimeout(() => {
      try {
        getOrBuildBuffer(ctx, el);
      } catch {
        // ignore if AudioContext closed
      }
    }, 60 + idx * 45);
  });
}

/**
 * Plays a full-impact stereo anime/comic foley transition for the given element.
 */
export function playElementalFoley(ctx, element, gainLevel = 0.94) {
  const buf = getOrBuildBuffer(ctx, element);
  const bus = getCinemaBus(ctx);

  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 0.97 + Math.random() * 0.06;

  const g = ctx.createGain();
  g.gain.value = gainLevel;

  src.connect(g);
  g.connect(bus.dry);
  g.connect(bus.reverb);
  src.start(ctx.currentTime);
}
