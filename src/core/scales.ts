/** Keys, scales, instrument ranges and note spelling. Ported from the web prototype. */

const LETTERS = 'CDEFGAB';
const LETTER_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

export const KEYS = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'] as const;
export type KeyName = (typeof KEYS)[number];

export interface ScaleDef {
  /** Ascending semitone offsets from the tonic. */
  asc: number[];
  /** Descending form, if different (melodic minor). */
  desc?: number[];
  /** Letter-degree for each note, for scales that are not 7-note. */
  deg?: number[];
}

export const SCALES = {
  'Major (Ionian)': { asc: [0, 2, 4, 5, 7, 9, 11] },
  'Natural minor (Aeolian)': { asc: [0, 2, 3, 5, 7, 8, 10] },
  'Harmonic minor': { asc: [0, 2, 3, 5, 7, 8, 11] },
  'Melodic minor': { asc: [0, 2, 3, 5, 7, 9, 11], desc: [0, 2, 3, 5, 7, 8, 10] },
  Dorian: { asc: [0, 2, 3, 5, 7, 9, 10] },
  Phrygian: { asc: [0, 1, 3, 5, 7, 8, 10] },
  Lydian: { asc: [0, 2, 4, 6, 7, 9, 11] },
  Mixolydian: { asc: [0, 2, 4, 5, 7, 9, 10] },
  Locrian: { asc: [0, 1, 3, 5, 6, 8, 10] },
  'Major pentatonic': { asc: [0, 2, 4, 7, 9], deg: [0, 1, 2, 4, 5] },
  'Minor pentatonic': { asc: [0, 3, 5, 7, 10], deg: [0, 2, 3, 4, 6] },
  'Whole tone': { asc: [0, 2, 4, 6, 8, 10] },
  Chromatic: { asc: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  'Major arpeggio': { asc: [0, 4, 7], deg: [0, 2, 4] },
  'Minor arpeggio': { asc: [0, 3, 7], deg: [0, 2, 4] },
  'Dominant 7th arpeggio': { asc: [0, 4, 7, 10], deg: [0, 2, 4, 6] },
  'Diminished 7th arpeggio': { asc: [0, 3, 6, 9], deg: [0, 2, 4, 6] },
} satisfies Record<string, ScaleDef>;
export type ScaleName = keyof typeof SCALES;

export type Instrument = 'Cello' | 'Violin' | 'Viola' | 'Double Bass';
/** Playable MIDI range per instrument: [lowest, highest]. */
export const INSTRUMENT_RANGES: Record<Instrument, [number, number]> = {
  Cello: [36, 81],
  Violin: [55, 100],
  Viola: [48, 88],
  'Double Bass': [28, 67],
};

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export interface ParsedKey {
  letterIndex: number;
  accidental: number;
  pitchClass: number;
}

export function parseKey(key: string): ParsedKey {
  const letterIndex = LETTERS.indexOf(key[0]);
  if (letterIndex < 0) throw new Error(`Unknown key: ${key}`);
  const accidental = key.length > 1 ? (key[1] === '#' ? 1 : -1) : 0;
  const pitchClass = (((LETTER_SEMITONES[letterIndex] + accidental) % 12) + 12) % 12;
  return { letterIndex, accidental, pitchClass };
}

const accidentalString = (a: number) => (a > 0 ? '#'.repeat(a) : 'b'.repeat(-a));

/** True if a key is written with flats (F and any key with 'b'). */
export function prefersFlats(key: string): boolean {
  return parseKey(key).accidental < 0 || key === 'F';
}

export interface SpelledNote {
  noteName: string;
  octave: number;
}

/** Spell `midi` as scale degree `index` of `key` + `scale` (e.g. E# in F# major, not F). */
export function spellNote(key: string, scale: ScaleName, index: number, midi: number): SpelledNote {
  const k = parseKey(key);
  const def: ScaleDef = SCALES[scale];
  const degree = def.deg ? def.deg[index] : def.asc.length === 7 ? index : null;
  let letter: number;
  let accidental: number;
  if (degree == null) {
    const name = (prefersFlats(key) ? FLAT_NAMES : SHARP_NAMES)[((midi % 12) + 12) % 12];
    letter = LETTERS.indexOf(name[0]);
    accidental = name.length > 1 ? (name[1] === '#' ? 1 : -1) : 0;
  } else {
    letter = (k.letterIndex + degree) % 7;
    accidental = (((((midi % 12) - LETTER_SEMITONES[letter]) % 12) + 18) % 12) - 6;
  }
  const octave = Math.floor((midi - accidental) / 12) - 1;
  return { noteName: LETTERS[letter] + accidentalString(accidental), octave };
}

/** Spell a lone MIDI note in the context of a key (used for custom notes / single pitch). */
export function spellChromatic(midi: number, key = 'C'): SpelledNote {
  const name = (prefersFlats(key) ? FLAT_NAMES : SHARP_NAMES)[((midi % 12) + 12) % 12];
  return { noteName: name, octave: Math.floor(midi / 12) - 1 };
}

export type Direction = 'up' | 'down' | 'up-down';

export interface ScaleNote extends SpelledNote {
  midi: number;
  /** Index into the scale's ascending/descending array. */
  index: number;
  /** Octave offset from the starting tonic. */
  octaveOffset: number;
  /** Which form this note came from. */
  form: 'asc' | 'desc';
  /** Semitones above the starting tonic. */
  semitonesFromTonic: number;
}

export interface ScaleSequenceOptions {
  key: string;
  scale: ScaleName;
  /** Octave number of the starting tonic (e.g. 2 for C2). */
  startOctave: number;
  octaves: number;
  direction: Direction;
}

export function tonicMidi(key: string, startOctave: number): number {
  return (startOctave + 1) * 12 + parseKey(key).pitchClass;
}

/** Build the list of notes to play for a scale run. */
export function buildScaleSequence(o: ScaleSequenceOptions): ScaleNote[] {
  const def: ScaleDef = SCALES[o.scale];
  const tonic = tonicMidi(o.key, o.startOctave);
  const asc = def.asc;
  const desc = def.desc ?? def.asc;
  const make = (arr: number[], index: number, octaveOffset: number, form: 'asc' | 'desc'): ScaleNote => {
    const midi = tonic + 12 * octaveOffset + arr[index];
    return { midi, index, octaveOffset, form, semitonesFromTonic: arr[index] + 12 * octaveOffset, ...spellNote(o.key, o.scale, index, midi) };
  };
  const up: ScaleNote[] = [];
  for (let oc = 0; oc < o.octaves; oc++) for (let i = 0; i < asc.length; i++) up.push(make(asc, i, oc, 'asc'));
  const top = make(asc, 0, o.octaves, 'asc');
  const down: ScaleNote[] = [];
  for (let oc = o.octaves - 1; oc >= 0; oc--) for (let i = desc.length - 1; i >= 0; i--) down.push(make(desc, i, oc, 'desc'));
  if (o.direction === 'up') return [...up, top];
  if (o.direction === 'down') return [top, ...down];
  return [...up, top, ...down];
}

/** Lowest starting octave so the whole run fits the instrument, or null if it cannot. */
export function lowestStartOctave(instrument: Instrument, key: string, octaves: number): number | null {
  const [lo, hi] = INSTRUMENT_RANGES[instrument];
  for (let o = 0; o <= 7; o++) {
    const t = tonicMidi(key, o);
    if (t >= lo && t + 12 * octaves <= hi) return o;
  }
  return null;
}
