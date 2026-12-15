import fc from 'fast-check';
import { centsBetween, foldCents, hzToNearestMidi, midiToHz } from './pitch';

describe('pitch', () => {
  it('A4 is the reference', () => {
    expect(midiToHz(69, 440)).toBe(440);
    expect(midiToHz(69, 442)).toBe(442);
  });
  it('C2 at A=440 is 65.41 Hz', () => {
    expect(midiToHz(36)).toBeCloseTo(65.406, 3);
  });
  it('an octave is 1200 cents', () => {
    expect(centsBetween(880, 440)).toBeCloseTo(1200, 9);
  });
  it('round-trips MIDI through Hz', () => {
    fc.assert(
      fc.property(fc.integer({ min: 20, max: 110 }), fc.double({ min: 430, max: 450, noNaN: true }), (m, a) => {
        const r = hzToNearestMidi(midiToHz(m, a), a);
        return r.midi === m && Math.abs(r.cents) < 1e-6;
      }),
    );
  });
  it('folds octave errors away', () => {
    fc.assert(
      fc.property(fc.double({ min: -49, max: 49, noNaN: true }), fc.integer({ min: -3, max: 3 }), (c, oct) =>
        Math.abs(foldCents(c + 1200 * oct) - c) < 1e-6,
      ),
    );
  });
});
