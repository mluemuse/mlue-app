import { centsBetween, midiToHz } from './pitch';
import { decimateByTwo, detectPitchYin } from './yin';

/** A string-like tone: fundamental plus decaying harmonics. */
function tone(freqHz: number, sampleRate: number, length: number, detuneCents = 0): Float32Array {
  const f = freqHz * 2 ** (detuneCents / 1200);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    out[i] = Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(4 * Math.PI * f * t) + 0.25 * Math.sin(6 * Math.PI * f * t);
  }
  return out;
}

describe('YIN', () => {
  const sr = 48000;
  it.each([
    ['C2', 36],
    ['A3', 57],
    ['A4', 69],
    ['E6', 88],
  ])('detects %s within 1 cent', (_name, midi) => {
    const f = midiToHz(midi);
    const low = f < 110;
    let buf = tone(f, sr, 4096);
    let rate = sr;
    if (low) {
      buf = decimateByTwo(buf);
      rate = sr / 2;
    }
    const got = detectPitchYin(buf, rate, f * 0.7, f * 1.4);
    expect(got).not.toBeNull();
    expect(Math.abs(centsBetween(got!, f))).toBeLessThan(1);
  });
  it('measures a 12-cent sharp A4', () => {
    const got = detectPitchYin(tone(440, sr, 4096, 12), sr, 300, 700)!;
    expect(centsBetween(got, 440)).toBeCloseTo(12, 0);
  });
  it('returns null for silence-like noise', () => {
    let seed = 1;
    const noise = new Float32Array(4096).map(() => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1);
    expect(detectPitchYin(noise, sr, 60, 1000)).toBeNull();
  });
});
