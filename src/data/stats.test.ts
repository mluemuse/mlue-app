import { emptyLog, PracticeLog, withChallenge, withPracticeSeconds, ChallengeRecord } from './log';
import { averageDeviation, lastDays, minutesOn, noteDeviations, previousAverageDeviation, streakDays } from './stats';

const rec = (createdAt: number, notes: [string, number][]): ChallengeRecord => ({
  createdAt, instrument: 'Cello', source: 'scale', musicalKey: 'D', scale: 'Major (Ionian)', octaves: 1, mode: 'unison',
  referenceAHz: 440, toleranceCents: 8, bpm: 60, score: 80, averageAbsCents: null,
  notes: notes.map(([n, c], index) => ({ index, noteName: n, octave: 3, state: 'ok', cents: c, score: 90, direction: 'up' })),
});

describe('history stats', () => {
  let log: PracticeLog = emptyLog();
  beforeAll(() => {
    log = withPracticeSeconds(log, '2026-12-28', 600);
    log = withPracticeSeconds(log, '2026-12-29', 400);
    log = withPracticeSeconds(log, '2026-12-30', 4200);
    log = withChallenge(log, rec(new Date(2026, 11, 29, 10).getTime(), [['A', 4], ['C', 2]]));
    log = withChallenge(log, rec(new Date(2026, 11, 30, 10).getTime(), [['A', 20], ['A', -10], ['C', 1], ['E', -6]]));
  });
  it('minutes and streak', () => {
    expect(minutesOn(log, '2026-12-30')).toBe(70);
    expect(streakDays(log, '2026-12-30')).toBe(3);
    expect(streakDays(log, '2026-12-31')).toBe(3); // today not started yet
    expect(streakDays(log, '2027-01-02')).toBe(0);
  });
  it('worst and best notes today', () => {
    const d = noteDeviations(log, '2026-12-30');
    expect(d[0]).toMatchObject({ noteName: 'A', averageAbsCents: 15, count: 2 });
    expect(d[d.length - 1].noteName).toBe('C');
  });
  it('average deviation vs last time', () => {
    expect(averageDeviation(log, '2026-12-30')).toBeCloseTo(9.25, 6);
    expect(previousAverageDeviation(log, '2026-12-30')).toBeCloseTo(3, 6);
  });
  it('14-day series ends today', () => {
    const s = lastDays(log, '2026-12-30');
    expect(s).toHaveLength(14);
    expect(s[13]).toMatchObject({ date: '2026-12-30', minutes: 70 });
    expect(s[0].date).toBe('2026-12-17');
  });
});
