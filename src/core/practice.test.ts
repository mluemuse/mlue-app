import { centsBetween, midiToHz } from './pitch';
import { customNotesFromScale, fitToRange, maxOctaves, planPractice, PracticeSetup, scaleChipLabel } from './practice';

const base: PracticeSetup = {
  source: 'scale', instrument: 'Cello', referenceAHz: 440, key: 'D', scale: 'Major (Ionian)', octaves: 2,
  direction: 'up-down', mode: 'unison', customNotes: Array(16).fill(null), singleMidi: 50,
};

describe('planPractice', () => {
  it('2-octave D major on cello starts on D2 with unison references', () => {
    const p = planPractice(base);
    expect(p.steps).toHaveLength(29);
    expect(p.steps[0].label).toEqual({ noteName: 'D', octave: 2 });
    expect(p.steps[2].label?.noteName).toBe('F#');
    expect(p.steps[0].referenceHz).toBeCloseTo(midiToHz(38), 6);
    expect(p.sustainHz).toBeNull();
  });
  it('drone mode sounds the tonic underneath and no per-note reference', () => {
    const p = planPractice({ ...base, mode: 'drone' });
    expect(p.sustainHz).toBeCloseTo(midiToHz(38), 6);
    expect(p.steps.every((s) => s.referenceHz === null)).toBe(true);
    expect(centsBetween(p.steps[2].targetHz!, midiToHz(42))).toBeCloseTo(-13.7, 1);
  });
  it('harmony falls back to unison on a pentatonic scale', () => {
    expect(planPractice({ ...base, scale: 'Major pentatonic', mode: 'harmony-third' }).mode).toBe('unison');
  });
  it('custom notes keep rests', () => {
    const notes = [50, null, 52, ...Array(13).fill(null)];
    const p = planPractice({ ...base, source: 'custom', customNotes: notes });
    expect(p.steps).toHaveLength(16);
    expect(p.steps[1].isRest).toBe(true);
    expect(p.steps[2].label?.noteName).toBe('E');
  });
  it('single pitch is one sustained target', () => {
    const p = planPractice({ ...base, source: 'single', singleMidi: 50 });
    expect(p.steps).toHaveLength(1);
    expect(p.sustainHz).toBeCloseTo(midiToHz(50), 6);
  });
  it('returns nothing when the scale does not fit the instrument', () => {
    expect(planPractice({ ...base, instrument: 'Violin', key: 'C', octaves: 4 }).steps).toHaveLength(0);
  });
});

describe('helpers', () => {
  it('max octaves per instrument', () => {
    expect(maxOctaves('Cello', 'D')).toBe(3);
    expect(maxOctaves('Violin', 'G')).toBe(3);
  });
  it('fills 16 cells from a scale', () => {
    const cells = customNotesFromScale('Cello', 'D', 'Major (Ionian)');
    expect(cells).toHaveLength(16);
    expect(cells[0]).toBe(38);
    expect(cells[7]).toBe(50); // up to the octave…
    expect(cells[8]).toBe(49); // …then back down (C#), no jump
  });
  it('fits notes into range by octaves', () => {
    expect(fitToRange(100, 28, 67)).toBe(64);
    expect(fitToRange(20, 36, 81)).toBe(44);
  });
  it('chip labels', () => {
    expect(scaleChipLabel('D', 'Major (Ionian)')).toBe('D major');
    expect(scaleChipLabel('A', 'Harmonic minor')).toBe('A harmonic minor');
  });
});
