/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Generates two ritual-themed WAV files used by the app:
 *
 *   assets/sounds/wish_granted_chime.wav
 *     Short dark sub-bass chime used as the local-notification sound when a
 *     wish is "granted". ~1.4 s, mono, 22050 Hz, 16-bit PCM.
 *
 *   assets/sounds/wish-ritual-drone.wav
 *     Dark 8 s mono drone. Partials use exact DFT bins sin(2π k i/N) so the
 *     buffer repeats sample-accurately (no crossfade, no boundary edit). Level
 *     Seamless-loop drone: loud-ish but RMS + peak capped to avoid nasty bursts.
 *
 * Run from repo root:
 *   node scripts/gen-ritual-audio.cjs
 */

const fs = require('node:fs');
const path = require('node:path');

const SAMPLE_RATE = 22050;

function writeWavMono16(filePath, samples) {
  const bitsPerSample = 16;
  const numChannels = 1;
  const byteRate = SAMPLE_RATE * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const subchunk2Size = samples.length * (bitsPerSample / 8);
  const chunkSize = 36 + subchunk2Size;

  const buf = Buffer.alloc(44 + subchunk2Size);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(chunkSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(subchunk2Size, 40);

  for (let i = 0; i < samples.length; i++) {
    let s = samples[i];
    if (s > 1) s = 1;
    else if (s < -1) s = -1;
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

// --- Dark notification chime --------------------------------------------------
//
// Single soft bell-ish stroke: low fundamental + perfect-fifth + octave with
// an exponential decay envelope and a tiny sub-bass thump at the front to give
// it weight. Intentionally minor / dry.
function makeChime() {
  const dur = 1.4;
  const N = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(N);

  const f1 = 110;   // A2
  const f2 = 164.8; // E3 (perfect fifth)
  const f3 = 220;   // A3
  const sub = 55;   // A1 thump

  for (let i = 0; i < N; i++) {
    const t = i / SAMPLE_RATE;

    const attack = 1 - Math.exp(-40 * t);
    const decay = Math.exp(-2.6 * t);
    const env = attack * decay;

    const subEnv = Math.exp(-8 * t);

    const tone =
      Math.sin(2 * Math.PI * f1 * t) * 0.45 +
      Math.sin(2 * Math.PI * f2 * t) * 0.22 +
      Math.sin(2 * Math.PI * f3 * t) * 0.13;

    const subThump = Math.sin(2 * Math.PI * sub * t) * 0.55 * subEnv;

    out[i] = (tone * env + subThump) * 0.55;
  }
  return out;
}

// --- Dark ambient drone (8 s loop) -------------------------------------------
//
// Use ω = 2π k i/N (integer cycles k per buffer) equal to continuous sin(2π f t)
// for f = k·SR/N, so x[N] ≡ x[0] and looping never splices/edits samples.
// Aggressive mastering (crossfade + heavy tanh on time-based phase) broke that
// symmetry and sounded like tearing at wrap.
function makeDrone() {
  const dur = 8.0;
  const N = Math.floor(SAMPLE_RATE * dur);
  const out = new Float32Array(N);
  const twoPi = 2 * Math.PI;

  // k = Hz · dur — sin(2π k i / N) loops sample-perfect (integer k only).
  const kUltra = 27 * 8; // ~27 Hz — extra floor beneath the infra stack
  const kInfra1 = 29 * 8;
  const kInfra2 = 37 * 8;
  const kSub1 = 31 * 8;
  const kSub2 = 41 * 8;
  const kFund = 55 * 8;
  const kBeat = 444; // 55.5 Hz
  const kDim = 52 * 8;
  const kGnarl = 431; // 53.875 Hz (grinds vs 52/55 cluster)
  const kRub = 58 * 8;
  const kGrind = 60 * 8; // rub vs dim / fundamentals
  const kBleak = 71 * 8;
  const kWail = 536; // 67 Hz — narrow tritone-ish tension in the lows
  const kTension = 554; // 69.25 Hz
  const kFifth = 660; // 82.5 Hz
  const kOct = 110 * 8;
  const kTw = 165 * 8;
  const kH1 = 173 * 8;
  const kH2 = 197 * 8;
  const kSkree = 227 * 8;
  /** 5th LFO band (slow “hunt” modulation, still repeats every loop). */
  const kLf5 = 5;

  /** Deeper mix runs a touch hotter into tanh; peaks still capped when writing WAV. */
  const drive = 6.35;

  for (let i = 0; i < N; i++) {
    const th = twoPi * (i / N);

    // Deep swells — sub drops into near-silence then rises — maximum dread.
    const a = 0.48 + 0.52 * (0.5 + 0.5 * Math.sin(th * 1 + 0));
    const b = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(th * 2 + 1.1));
    const c = 0.52 + 0.48 * (0.5 + 0.5 * Math.sin(th * 3 + 2.2));
    const d = 0.52 + 0.48 * (0.5 + 0.5 * Math.sin(th * 4 + 0.4));
    const e = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(th * kLf5 + 5.91));

    const sub =
      Math.sin(th * kUltra + 0.35) * 0.2 * (0.52 + 0.48 * a) +
      Math.sin(th * kInfra1 + 0.9) * 0.32 * (0.52 + 0.48 * a) +
      Math.sin(th * kInfra2 + 2.67) * 0.3 * (0.52 + 0.48 * b) +
      Math.sin(th * kSub1) * 0.34 * (0.55 + 0.45 * a) +
      Math.sin(th * kSub2) * 0.3 * (0.55 + 0.45 * b);

    const body =
      Math.sin(th * kFund + 0.85) * 0.2 * c +
      Math.sin(th * kBeat + 2.1) * 0.19 * c +
      Math.sin(th * kDim + 1.55) * 0.15 * (0.55 + 0.45 * d) +
      Math.sin(th * kGnarl + 0.52) * 0.11 * e +
      Math.sin(th * kRub + 0.72) * 0.11 * (0.45 + 0.55 * d) +
      Math.sin(th * kGrind + 3.81) * 0.095 * (0.5 + 0.5 * c) +
      Math.sin(th * kBleak + 2.4) * 0.072 * (0.4 + 0.6 * c) +
      Math.sin(th * kWail + 1.18) * 0.088 * (0.35 + 0.65 * e) +
      Math.sin(th * kTension + 4.35) * 0.068 * (0.4 + 0.6 * b);

    const mid =
      Math.sin(th * kFifth + 0.35) * 0.082 * (0.45 + 0.55 * a * b) +
      Math.sin(th * kOct + 2.95) * 0.065 * d;

    const air =
      Math.sin(th * kTw + 0.2) * 0.038 * b +
      Math.sin(th * kH1 + 4.12) * 0.026 * (0.25 + 0.75 * c) +
      Math.sin(th * kH2 + 3.61) * 0.02 * (0.25 + 0.75 * d) +
      Math.sin(th * kSkree + 5.5) * 0.024 * e;

    let sample = sub + body + mid + air;
    sample += 0.058 * sample * Math.abs(sample);

    out[i] = Math.tanh(sample * drive);
  }

  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < N; i++) {
    peak = Math.max(peak, Math.abs(out[i]));
    sumSq += out[i] * out[i];
  }
  const rms = Math.sqrt(sumSq / N);
  /** Louder output; low tilt (above) keeps weight in the body + sub. */
  const targetRms = 0.132;
  const maxPeak = 0.92;
  if (rms < 1e-10 || peak < 1e-10) return out;

  let g = Math.min(maxPeak / peak, targetRms / rms);
  if (g > 1e-6) {
    for (let i = 0; i < N; i++) out[i] *= g;
  }
  return out;
}

const outDir = path.join(__dirname, '..', 'assets', 'sounds');
fs.mkdirSync(outDir, { recursive: true });
writeWavMono16(path.join(outDir, 'wish_granted_chime.wav'), makeChime());
writeWavMono16(path.join(outDir, 'wish-ritual-drone.wav'), makeDrone());
process.stdout.write(
  'wrote: assets/sounds/wish_granted_chime.wav, assets/sounds/wish-ritual-drone.wav\n',
);
