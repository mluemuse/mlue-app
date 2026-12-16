import { judgeBowSteadiness, levelToBar } from './bowSteadiness';
import { centsBetween, midiToHz } from './pitch';
import { PitchTracker } from './pitchTracker';

function stringTone(freqHz: number, sampleRate: number, seconds: number, amp = 0.3): Float32Array {
  const n = Math.round(sampleRate * seconds);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    out[i] = amp * (Math.sin(2 * Math.PI * freqHz * t) + 0.6 * Math.sin(4 * Math.PI * freqHz * t) + 0.3 * Math.sin(6 * Math.PI * freqHz * t));
  }
  return out;
}

function feed(tracker: PitchTracker, signal: Float32Array, chunk = 2048) {
  let last = tracker.push(signal.subarray(0, chunk));
  for (let i = chunk; i + chunk <= signal.length; i += chunk) last = tracker.push(signal.subarray(i, i + chunk));
  return last;
}

describe('PitchTracker', () => {
  const sr = 48000;
  it('tracks cello C2 within 1 cent (low range, decimated)', () => {
    const t = new PitchTracker({ sampleRate: sr, minHz: 55, maxHz: 1000 });
    const r = feed(t, stringTone(midiToHz(36), sr, 0.5));
    expect(r.freqHz).not.toBeNull();
    expect(Math.abs(centsBetween(r.freqHz!, midiToHz(36)))).toBeLessThan(1);
  });
  it('tracks violin E5 +12 cents', () => {
    const t = new PitchTracker({ sampleRate: sr, minHz: 166, maxHz: 3000 });
    const f = midiToHz(76) * 2 ** (12 / 1200);
    const r = feed(t, stringTone(f, sr, 0.4));
    expect(centsBetween(r.freqHz!, midiToHz(76))).toBeCloseTo(12, 0);
  });
  it('reports silence below the gate', () => {
    const t = new PitchTracker({ sampleRate: sr, minHz: 55, maxHz: 1000 });
    const r = feed(t, stringTone(220, sr, 0.3, 0.0005));
    expect(r.freqHz).toBeNull();
    expect(r.levelDb).toBeLessThan(-52);
  });
});

describe('bow steadiness', () => {
  const series = (f: (i: number) => number) => Array.from({ length: 40 }, (_, i) => ({ atSec: i * 0.04, levelDb: f(i) }));
  it('steady when loudness barely moves', () => {
    expect(judgeBowSteadiness(series(() => -20), 1.6)).toBe('steady');
  });
  it('unsteady when loudness swings', () => {
    expect(judgeBowSteadiness(series((i) => (i % 2 ? -14 : -26)), 1.6)).toBe('unsteady');
  });
  it('needs enough sound to judge', () => {
    expect(judgeBowSteadiness(series(() => -70), 1.6)).toBeNull();
  });
  it('maps levels to bar heights', () => {
    expect(levelToBar(-55)).toBe(0);
    expect(levelToBar(-10)).toBe(1);
  });
});
