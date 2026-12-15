import { averageScore, medianCents, noteScore } from './scoring';

describe('scoring', () => {
  it('is 100 when exact, 0 at 50 cents off', () => {
    expect(noteScore(0)).toBe(100);
    expect(noteScore(50)).toBe(0);
    expect(noteScore(-25)).toBe(50);
  });
  it('tolerance gives full marks inside the window', () => {
    expect(noteScore(7.9, 8)).toBe(100);
    expect(noteScore(-13, 8)).toBe(90);
  });
  it('median ignores wild frames and needs enough frames', () => {
    expect(medianCents([2, 3, 4, 900])).toBe(3);
    expect(medianCents([1, 2])).toBeNull();
  });
  it('averages', () => {
    expect(averageScore([100, 50])).toBe(75);
    expect(averageScore([])).toBeNull();
  });
});
