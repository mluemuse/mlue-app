/**
 * Turns a stream of microphone chunks into pitch + loudness readings.
 * Pure TypeScript (no audio APIs) so it can be tested with synthetic signals.
 */
import { decimateByTwo, detectPitchYin } from './yin';

export interface PitchReading {
  /** Detected fundamental, or null when there is no clear pitch. */
  freqHz: number | null;
  /** Loudness of the latest window in dBFS (−100 for silence). */
  levelDb: number;
}

export interface PitchTrackerOptions {
  sampleRate: number;
  /** Lowest and highest pitch to look for (from the instrument range). */
  minHz: number;
  maxHz: number;
  /** Analysis window in samples at the input rate (default 4096 ≈ 85 ms at 48 kHz). */
  windowSize?: number;
  /** Below this level the reading is treated as silence (default −52 dBFS). */
  gateDb?: number;
}

export class PitchTracker {
  private readonly ring: Float32Array;
  private filled = 0;
  private writeIndex = 0;
  private readonly recent: number[] = [];

  constructor(private readonly o: PitchTrackerOptions) {
    this.ring = new Float32Array(o.windowSize ?? 4096);
  }

  /** Feed one chunk of mono samples; returns a reading for the newest window. */
  push(chunk: Float32Array): PitchReading {
    for (let i = 0; i < chunk.length; i++) {
      this.ring[this.writeIndex] = chunk[i];
      this.writeIndex = (this.writeIndex + 1) % this.ring.length;
    }
    this.filled = Math.min(this.ring.length, this.filled + chunk.length);

    const window = this.ordered();
    let sum = 0;
    for (let i = 0; i < window.length; i++) sum += window[i] * window[i];
    const rms = Math.sqrt(sum / Math.max(1, window.length));
    const levelDb = rms > 0 ? Math.max(-100, 20 * Math.log10(rms)) : -100;

    if (this.filled < this.ring.length || levelDb < (this.o.gateDb ?? -52)) {
      this.recent.length = 0;
      return { freqHz: null, levelDb };
    }

    // Low instruments: halve the rate so the search for long periods stays cheap.
    let buf = window;
    let rate = this.o.sampleRate;
    if (this.o.minHz < 110 && rate >= 32000) {
      buf = decimateByTwo(window);
      rate /= 2;
    }
    const raw = detectPitchYin(buf, rate, this.o.minHz, this.o.maxHz);
    if (raw == null) {
      this.recent.length = 0;
      return { freqHz: null, levelDb };
    }
    // Median of the last 3 readings removes single-frame octave slips.
    this.recent.push(raw);
    if (this.recent.length > 3) this.recent.shift();
    const sorted = [...this.recent].sort((a, b) => a - b);
    return { freqHz: sorted[sorted.length >> 1], levelDb };
  }

  reset(): void {
    this.filled = 0;
    this.writeIndex = 0;
    this.recent.length = 0;
    this.ring.fill(0);
  }

  private ordered(): Float32Array {
    const n = this.ring.length;
    const out = new Float32Array(n);
    out.set(this.ring.subarray(this.writeIndex), 0);
    out.set(this.ring.subarray(0, this.writeIndex), n - this.writeIndex);
    return out;
  }
}
