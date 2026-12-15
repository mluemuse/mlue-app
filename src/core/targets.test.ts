import { centsBetween, midiToHz } from './pitch';
import { buildScaleSequence } from './scales';
import { targetFor, TargetOptions } from './targets';

const base: Omit<TargetOptions, 'mode'> = { key: 'C', scale: 'Major (Ionian)', startOctave: 3, referenceAHz: 440 };
const seq = buildScaleSequence({ key: 'C', scale: 'Major (Ionian)', startOctave: 3, octaves: 1, direction: 'up' });

describe('targets', () => {
  it('unison targets are equal-tempered', () => {
    const t = targetFor(seq[2], { ...base, mode: 'unison' });
    expect(t.targetHz).toBeCloseTo(midiToHz(52), 9);
    expect(t.referenceHz).toBe(t.targetHz);
  });
  it('drone: major 3rd is 13.7 cents flat of ET, 5th is 2.0 cents sharp', () => {
    const third = targetFor(seq[2], { ...base, mode: 'drone' });
    const fifth = targetFor(seq[4], { ...base, mode: 'drone' });
    expect(centsBetween(third.targetHz, midiToHz(52))).toBeCloseTo(-13.69, 1);
    expect(centsBetween(fifth.targetHz, midiToHz(55))).toBeCloseTo(1.96, 1);
    expect(third.referenceHz).toBeNull();
  });
  it('harmony third above C is a just major third, labelled E', () => {
    const t = targetFor(seq[0], { ...base, mode: 'harmony-third' });
    expect(t.targetHz / midiToHz(48)).toBeCloseTo(5 / 4, 9);
    expect(t.label.noteName).toBe('E');
  });
  it('harmony fifth above B is a diminished fifth 64/45', () => {
    const t = targetFor(seq[6], { ...base, mode: 'harmony-fifth' });
    expect(t.targetHz / midiToHz(59)).toBeCloseTo(64 / 45, 9);
    expect(t.label.noteName).toBe('F');
  });
});
