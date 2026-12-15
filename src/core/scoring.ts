/** Intonation scoring (R9). */

/** Practice levels: allowed cents before points are lost. */
export const TOLERANCE_LEVELS = { beginner: 15, intermediate: 8, advanced: 3, pro: 1 } as const;
export type ToleranceLevel = keyof typeof TOLERANCE_LEVELS;

/**
 * Score one note 0–100. Within ±toleranceCents = 100; beyond that it falls
 * linearly and reaches 0 at toleranceCents + 50.
 */
export function noteScore(cents: number, toleranceCents = 0): number {
  const over = Math.max(0, Math.abs(cents) - toleranceCents);
  return Math.round(100 * Math.max(0, 1 - over / 50));
}

/** Median of the frames inside a note window, skipping the attack. Null if too few frames. */
export function medianCents(centsFrames: number[], minFrames = 3): number | null {
  const usable = centsFrames.filter((c) => Math.abs(c) <= 150).sort((a, b) => a - b);
  if (usable.length < minFrames) return null;
  return usable[usable.length >> 1];
}

export function averageScore(scores: number[]): number | null {
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}
