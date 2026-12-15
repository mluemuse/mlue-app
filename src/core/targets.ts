/** Target frequencies per reference mode (equal temperament vs just intonation). */
import { midiToHz } from './pitch';
import { SCALES, ScaleDef, ScaleName, ScaleNote, spellNote, SpelledNote, tonicMidi } from './scales';

export type ReferenceMode = 'unison' | 'drone' | 'harmony-third' | 'harmony-fifth';

/** 5-limit just intonation ratios above the tonic, by semitone (TD-006). */
export const JUST_RATIOS: Record<number, number> = {
  0: 1, 1: 16 / 15, 2: 9 / 8, 3: 6 / 5, 4: 5 / 4, 5: 4 / 3, 6: 45 / 32, 7: 3 / 2, 8: 8 / 5, 9: 5 / 3, 10: 9 / 5, 11: 15 / 8,
};

/** Just ratios for harmony intervals by size in semitones. Augmented 5th (8) stays equal-tempered. */
const INTERVAL_RATIOS: Record<number, number> = { 3: 6 / 5, 4: 5 / 4, 6: 64 / 45, 7: 3 / 2 };

export interface Target {
  /** Frequency the player should hit. */
  targetHz: number;
  /** Frequency the app sounds as reference, or null when it plays a drone instead. */
  referenceHz: number | null;
  /** Note to show on screen. */
  label: SpelledNote;
}

export interface TargetOptions {
  key: string;
  scale: ScaleName;
  startOctave: number;
  mode: ReferenceMode;
  referenceAHz: number;
}

export function targetFor(note: ScaleNote, o: TargetOptions): Target {
  const def: ScaleDef = SCALES[o.scale];
  const tonic = tonicMidi(o.key, o.startOctave);
  const unisonHz = midiToHz(note.midi, o.referenceAHz);
  if (o.mode === 'unison') return { targetHz: unisonHz, referenceHz: unisonHz, label: note };
  if (o.mode === 'drone') {
    const s = note.semitonesFromTonic;
    const ratio = JUST_RATIOS[((s % 12) + 12) % 12] * 2 ** Math.floor(s / 12);
    return { targetHz: midiToHz(tonic, o.referenceAHz) * ratio, referenceHz: null, label: note };
  }
  // Harmony: the app plays the scale note, the player plays a 3rd or 5th above it.
  const arr = note.form === 'desc' && def.desc ? def.desc : def.asc;
  const steps = o.mode === 'harmony-third' ? 2 : 4;
  const j = note.index + steps;
  const upperSemi = arr[j % arr.length] + 12 * Math.floor(j / arr.length);
  const interval = upperSemi - arr[note.index];
  const ratio = INTERVAL_RATIOS[interval] ?? 2 ** (interval / 12);
  return {
    targetHz: unisonHz * ratio,
    referenceHz: unisonHz,
    label: spellNote(o.key, o.scale, j % arr.length, note.midi + interval),
  };
}

/** Harmony modes need a 7-note scale so "a 3rd above" is well defined. */
export function supportsHarmony(scale: ScaleName): boolean {
  return SCALES[scale].asc.length === 7;
}
