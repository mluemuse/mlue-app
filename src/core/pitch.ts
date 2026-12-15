/** Pitch math: MIDI ↔ Hz and cents. Pure TypeScript, no audio. */

/** Equal-tempered frequency of a MIDI note for a given reference A4. */
export function midiToHz(midi: number, referenceAHz = 440): number {
  return referenceAHz * 2 ** ((midi - 69) / 12);
}

/** Signed distance in cents from `targetHz` to `freqHz` (positive = sharp). */
export function centsBetween(freqHz: number, targetHz: number): number {
  return 1200 * Math.log2(freqHz / targetHz);
}

/** Fold a cents value into the range [-600, 600) so octave errors are ignored. */
export function foldCents(cents: number): number {
  return ((((cents + 600) % 1200) + 1200) % 1200) - 600;
}

/** Nearest MIDI note and its cents offset for a detected frequency. */
export function hzToNearestMidi(freqHz: number, referenceAHz = 440): { midi: number; cents: number } {
  const exact = 69 + 12 * Math.log2(freqHz / referenceAHz);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100 };
}
