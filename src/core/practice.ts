/** Builds what the practice player sounds and what the tuner should compare against. */
import { midiToHz } from './pitch';
import {
  buildScaleSequence,
  Direction,
  Instrument,
  lowestStartOctave,
  ScaleName,
  SCALES,
  spellChromatic,
  SpelledNote,
  tonicMidi,
} from './scales';
import { ReferenceMode, supportsHarmony, targetFor } from './targets';

export type NoteSource = 'scale' | 'custom' | 'single' | 'none';

export interface PracticeStep {
  /** Position in the sequence (for highlighting chips). */
  index: number;
  /** True for a rest in Custom Notes: no tone, nothing to score. */
  isRest: boolean;
  /** Pitch the player should play. */
  targetHz: number | null;
  /** Tone the app sounds on this beat (null in drone mode / rests). */
  referenceHz: number | null;
  /** Note shown on the tuner. */
  label: SpelledNote | null;
}

export interface PracticeSetup {
  source: NoteSource;
  instrument: Instrument;
  referenceAHz: number;
  key: string;
  scale: ScaleName;
  octaves: number;
  direction: Direction;
  mode: ReferenceMode;
  /** 16 MIDI notes or null for a rest. */
  customNotes: (number | null)[];
  singleMidi: number;
}

export interface PracticePlan {
  steps: PracticeStep[];
  /** Continuous tone under the whole pass (drone tonic or single pitch), if any. */
  sustainHz: number | null;
  /** Mode actually used (harmony falls back to unison where it cannot apply). */
  mode: ReferenceMode;
}

export function planPractice(s: PracticeSetup): PracticePlan {
  if (s.source === 'none') return { steps: [], sustainHz: null, mode: s.mode };

  if (s.source === 'single') {
    const hz = midiToHz(s.singleMidi, s.referenceAHz);
    return {
      steps: [{ index: 0, isRest: false, targetHz: hz, referenceHz: null, label: spellChromatic(s.singleMidi, s.key) }],
      sustainHz: hz,
      mode: 'unison',
    };
  }

  if (s.source === 'custom') {
    return {
      steps: s.customNotes.map((midi, index) =>
        midi == null
          ? { index, isRest: true, targetHz: null, referenceHz: null, label: null }
          : {
              index,
              isRest: false,
              targetHz: midiToHz(midi, s.referenceAHz),
              referenceHz: midiToHz(midi, s.referenceAHz),
              label: spellChromatic(midi, s.key),
            },
      ),
      sustainHz: null,
      mode: 'unison',
    };
  }

  const startOctave = lowestStartOctave(s.instrument, s.key, s.octaves);
  if (startOctave == null) return { steps: [], sustainHz: null, mode: s.mode };
  const mode: ReferenceMode = s.mode.startsWith('harmony') && !supportsHarmony(s.scale) ? 'unison' : s.mode;
  const seq = buildScaleSequence({ key: s.key, scale: s.scale, startOctave, octaves: s.octaves, direction: s.direction });
  const steps = seq.map((note, index) => {
    const t = targetFor(note, { key: s.key, scale: s.scale, startOctave, mode, referenceAHz: s.referenceAHz });
    return { index, isRest: false, targetHz: t.targetHz, referenceHz: t.referenceHz, label: { noteName: t.label.noteName, octave: t.label.octave } };
  });
  return {
    steps,
    sustainHz: mode === 'drone' ? midiToHz(tonicMidi(s.key, startOctave), s.referenceAHz) : null,
    mode,
  };
}

/** Largest number of octaves a key fits on an instrument (1–4), or 0 if none. */
export function maxOctaves(instrument: Instrument, key: string): number {
  for (let n = 4; n >= 1; n--) if (lowestStartOctave(instrument, key, n) != null) return n;
  return 0;
}

/** Fill 16 custom-note cells from one octave of the chosen scale, repeating. */
export function customNotesFromScale(instrument: Instrument, key: string, scale: ScaleName): (number | null)[] {
  const startOctave = lowestStartOctave(instrument, key, 1);
  if (startOctave == null) return Array(16).fill(null);
  const seq = buildScaleSequence({ key, scale, startOctave, octaves: 1, direction: 'up-down' });
  return Array.from({ length: 16 }, (_, i) => seq[i % seq.length].midi);
}

/** Move a note by whole octaves until it fits [lo, hi]; clamp only if the range is under an octave. */
export function fitToRange(midi: number, lo: number, hi: number): number {
  let m = midi;
  while (m < lo) m += 12;
  while (m > hi) m -= 12;
  return Math.min(hi, Math.max(lo, m));
}

export const SCALE_NAMES = Object.keys(SCALES) as ScaleName[];

/** Short label for chips: "D major", "A harmonic minor". */
export function scaleChipLabel(key: string, scale: ScaleName): string {
  const short: Partial<Record<ScaleName, string>> = {
    'Major (Ionian)': 'major',
    'Natural minor (Aeolian)': 'minor',
  };
  return `${key} ${short[scale] ?? scale.toLowerCase()}`;
}
