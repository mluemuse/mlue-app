import { PitchFrame, scoreRun, scoreStep, summarize, TimedStep } from './challenge';
import { midiToHz } from './pitch';
import { planPractice } from './practice';

const step = (index: number, midi: number | null): TimedStep => ({
  step: { index, isRest: midi == null, targetHz: midi == null ? null : midiToHz(midi), referenceHz: null, label: midi == null ? null : { noteName: 'D', octave: 3 } },
  startSec: index * 0.5,
  endSec: index * 0.5 + 0.5,
});
const framesFor = (t: TimedStep, cents: number, every = 0.02): PitchFrame[] => {
  const out: PitchFrame[] = [];
  for (let s = t.startSec; s < t.endSec; s += every) out.push({ atSec: s, freqHz: t.step.targetHz! * 2 ** (cents / 1200) });
  return out;
};

describe('challenge scoring', () => {
  it('scores an in-tune note 100 and a 12-cent sharp note with Pro tolerance', () => {
    const a = step(0, 50);
    const b = step(1, 52);
    expect(scoreStep(a, framesFor(a, 0.5), 1).score).toBe(100);
    const r = scoreStep(b, framesFor(b, 12), 1);
    expect(r.cents).toBeCloseTo(12, 1);
    expect(r.score).toBe(78);
  });
  it('ignores the attack (a scoop into the note)', () => {
    const a = step(0, 50);
    const scoop = framesFor(a, 0).map((f) => (f.atSec < a.startSec + 0.1 ? { ...f, freqHz: f.freqHz * 0.97 } : f));
    expect(scoreStep(a, scoop, 1).score).toBe(100);
  });
  it('marks silence as not heard and an octave error as fine (octave folded)', () => {
    const a = step(0, 50);
    expect(scoreStep(a, [], 1).state).toBe('not-heard');
    const octave = framesFor(a, 0).map((f) => ({ ...f, freqHz: f.freqHz * 2 }));
    expect(scoreStep(a, octave, 1).score).toBe(100);
  });
  it('a wrong note (a semitone off and more) is reported, not scored', () => {
    const a = step(0, 50);
    expect(scoreStep(a, framesFor(a, 300), 1).state).toBe('wrong-note');
  });
  it('rests are skipped in the summary', () => {
    const run = [step(0, 50), step(1, null), step(2, 52)];
    const frames = [...framesFor(run[0], 0), ...framesFor(run[2], -10)];
    const s = summarize(scoreRun(run, frames, 0, false));
    expect(s.total).toBe(2);
    expect(s.heard).toBe(2);
    expect(s.score).toBe(90);
    expect(s.averageAbsCents).toBe(5);
  });
  it('splits a scale run into up and down', () => {
    const plan = planPractice({ source: 'scale', instrument: 'Cello', referenceAHz: 440, key: 'D', scale: 'Major (Ionian)', octaves: 1, direction: 'up-down', mode: 'unison', customNotes: [], singleMidi: 50 });
    const timed = plan.steps.map((s, i) => ({ step: s, startSec: i, endSec: i + 1 }));
    const res = scoreRun(timed, [], 1, true);
    expect(res.filter((r) => r.direction === 'up')).toHaveLength(8);
    expect(res.filter((r) => r.direction === 'down')).toHaveLength(7);
  });
});
