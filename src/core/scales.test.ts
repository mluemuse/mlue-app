import { buildScaleSequence, KEYS, lowestStartOctave, SCALES, ScaleName, spellNote } from './scales';

const names = (key: string, scale: ScaleName) =>
  buildScaleSequence({ key, scale, startOctave: 3, octaves: 1, direction: 'up' }).map((n) => n.noteName);

describe('scales', () => {
  it('spells D major with F# and C#', () => {
    expect(names('D', 'Major (Ionian)')).toEqual(['D', 'E', 'F#', 'G', 'A', 'B', 'C#', 'D']);
  });
  it('spells F# major with E#, not F', () => {
    expect(names('F#', 'Major (Ionian)')).toEqual(['F#', 'G#', 'A#', 'B', 'C#', 'D#', 'E#', 'F#']);
  });
  it('spells Eb harmonic minor with D natural', () => {
    expect(names('Eb', 'Harmonic minor')).toEqual(['Eb', 'F', 'Gb', 'Ab', 'Bb', 'Cb', 'D', 'Eb']);
  });
  it('B# has the octave below its sounding C', () => {
    // C#3 major leading tone: B#2 sounds as C3 (midi 48)
    expect(spellNote('C#', 'Major (Ionian)', 6, 48)).toEqual({ noteName: 'B#', octave: 2 });
  });
  it('melodic minor descends with the natural form', () => {
    const seq = buildScaleSequence({ key: 'A', scale: 'Melodic minor', startOctave: 3, octaves: 1, direction: 'up-down' });
    expect(seq.map((n) => n.noteName)).toEqual(['A', 'B', 'C', 'D', 'E', 'F#', 'G#', 'A', 'G', 'F', 'E', 'D', 'C', 'B', 'A']);
  });
  it('2-octave up-down has 2n+1+2n notes', () => {
    const seq = buildScaleSequence({ key: 'C', scale: 'Major (Ionian)', startOctave: 2, octaves: 2, direction: 'up-down' });
    expect(seq).toHaveLength(29);
    expect(seq[0].midi).toBe(36);
    expect(seq[14].midi).toBe(60);
    expect(seq[28].midi).toBe(36);
  });
  it('every key and scale builds and stays ascending on the way up', () => {
    for (const key of KEYS)
      for (const scale of Object.keys(SCALES) as ScaleName[]) {
        const seq = buildScaleSequence({ key, scale, startOctave: 3, octaves: 2, direction: 'up' });
        for (let i = 1; i < seq.length; i++) expect(seq[i].midi).toBeGreaterThan(seq[i - 1].midi);
      }
  });
  it('fits a 2-octave D major on cello starting at D2', () => {
    expect(lowestStartOctave('Cello', 'D', 2)).toBe(2);
    expect(lowestStartOctave('Violin', 'C', 4)).toBeNull();
  });
});
