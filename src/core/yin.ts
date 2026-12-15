/**
 * YIN pitch detection (de Cheveigné & Kawahara 2002), ported from the prototype.
 * Returns the fundamental in Hz, or null when no clear pitch is found.
 */
export function detectPitchYin(buffer: Float32Array, sampleRate: number, minHz: number, maxHz: number): number | null {
  const window = buffer.length >> 1;
  const tauMin = Math.max(2, Math.floor(sampleRate / maxHz));
  const tauMax = Math.min(window - 1, Math.ceil(sampleRate / minHz));
  if (tauMax <= tauMin) return null;
  const diff = new Float32Array(tauMax + 1);
  for (let tau = tauMin; tau <= tauMax; tau++) {
    let s = 0;
    for (let i = 0; i < window; i++) {
      const x = buffer[i] - buffer[i + tau];
      s += x * x;
    }
    diff[tau] = s;
  }
  let running = 0;
  for (let tau = 1; tau < tauMin; tau++) {
    let s = 0;
    for (let i = 0; i < window; i++) {
      const x = buffer[i] - buffer[i + tau];
      s += x * x;
    }
    running += s;
  }
  const cmnd = new Float32Array(tauMax + 1);
  for (let tau = tauMin; tau <= tauMax; tau++) {
    running += diff[tau];
    cmnd[tau] = (diff[tau] * tau) / (running || 1);
  }
  let best = -1;
  for (let tau = tauMin; tau <= tauMax; tau++) {
    if (cmnd[tau] < 0.12) {
      while (tau + 1 <= tauMax && cmnd[tau + 1] < cmnd[tau]) tau++;
      best = tau;
      break;
    }
  }
  if (best < 0) {
    let min = Infinity;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (cmnd[tau] < min) {
        min = cmnd[tau];
        best = tau;
      }
    }
    if (min > 0.3) return null;
  }
  const a = cmnd[best - 1] ?? cmnd[best];
  const b = cmnd[best];
  const c = cmnd[best + 1] ?? cmnd[best];
  const den = a - 2 * b + c;
  const tau = den ? best + (a - c) / (2 * den) : best;
  return sampleRate / tau;
}

/** Halve the sample rate by averaging pairs — keeps low notes (C2, E1) cheap to analyse. */
export function decimateByTwo(buffer: Float32Array): Float32Array {
  const out = new Float32Array(buffer.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = (buffer[2 * i] + buffer[2 * i + 1]) / 2;
  return out;
}
