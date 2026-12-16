/** Bow steadiness from loudness over time (R15). Same thresholds as the web prototype. */

export type BowSteadiness = 'steady' | 'uneven' | 'unsteady';

export interface LevelSample {
  /** Seconds, any monotonic clock. */
  atSec: number;
  levelDb: number;
}

/**
 * Judge the last `windowSec` of sound. Quiet samples (below −45 dBFS: bow changes,
 * rests) are ignored. Returns null when there is not enough sound to judge.
 */
export function judgeBowSteadiness(samples: LevelSample[], nowSec: number, windowSec = 1.5): BowSteadiness | null {
  const levels = samples.filter((s) => s.atSec > nowSec - windowSec && s.levelDb > -45).map((s) => s.levelDb);
  if (levels.length < 12) return null;
  const mean = levels.reduce((a, b) => a + b, 0) / levels.length;
  const sd = Math.sqrt(levels.reduce((a, b) => a + (b - mean) ** 2, 0) / levels.length);
  return sd < 1.5 ? 'steady' : sd < 3 ? 'uneven' : 'unsteady';
}

/** Map a level to a bar height 0–1 for the wave (−55 dBFS → 0, −10 dBFS → 1). */
export function levelToBar(levelDb: number): number {
  return Math.max(0, Math.min(1, (levelDb + 55) / 45));
}
