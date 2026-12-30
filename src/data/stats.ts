/** Numbers for the Score History screen, computed from the practice log. Pure functions. */
import { ChallengeRecord, PracticeLog, practiceDate } from './log';

/** A day counts towards the streak with at least this much practice. */
export const STREAK_MIN_SEC = 5 * 60;

const shiftDate = (date: string, days: number) => {
  const [y, m, d] = date.split('-').map(Number);
  return practiceDate(new Date(y, m - 1, d + days));
};

export function minutesOn(log: PracticeLog, date: string): number {
  return Math.round((log.days[date]?.practiceSec ?? 0) / 60);
}

/** Consecutive days with ≥5 minutes, ending today (or yesterday if today has not started yet). */
export function streakDays(log: PracticeLog, today: string): number {
  let day = (log.days[today]?.practiceSec ?? 0) >= STREAK_MIN_SEC ? today : shiftDate(today, -1);
  let n = 0;
  while ((log.days[day]?.practiceSec ?? 0) >= STREAK_MIN_SEC) {
    n++;
    day = shiftDate(day, -1);
  }
  return n;
}

const heardNotes = (records: ChallengeRecord[]) =>
  records.flatMap((r) => r.notes.filter((n) => n.state === 'ok' && n.noteName && n.cents != null));

export interface NoteDeviation {
  noteName: string;
  averageAbsCents: number;
  count: number;
}

/** Average |cents| per note name for the day's challenges, worst first. */
export function noteDeviations(log: PracticeLog, date: string): NoteDeviation[] {
  const groups = new Map<string, number[]>();
  for (const n of heardNotes(log.days[date]?.challenges ?? [])) {
    const list = groups.get(n.noteName!) ?? [];
    list.push(Math.abs(n.cents!));
    groups.set(n.noteName!, list);
  }
  return [...groups.entries()]
    .map(([noteName, xs]) => ({ noteName, averageAbsCents: xs.reduce((a, b) => a + b, 0) / xs.length, count: xs.length }))
    .sort((a, b) => b.averageAbsCents - a.averageAbsCents);
}

/** Average |cents| of every heard note on a day, or null. */
export function averageDeviation(log: PracticeLog, date: string): number | null {
  const xs = heardNotes(log.days[date]?.challenges ?? []).map((n) => Math.abs(n.cents!));
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

/** The most recent earlier day that has a deviation, for "x¢ more / less than last time". */
export function previousAverageDeviation(log: PracticeLog, date: string): number | null {
  const earlier = Object.keys(log.days).filter((d) => d < date).sort().reverse();
  for (const d of earlier) {
    const a = averageDeviation(log, d);
    if (a != null) return a;
  }
  return null;
}

export interface DayPoint {
  date: string;
  minutes: number;
  averageAbsCents: number | null;
}

export function lastDays(log: PracticeLog, today: string, count = 14): DayPoint[] {
  return Array.from({ length: count }, (_, i) => {
    const date = shiftDate(today, i - count + 1);
    return { date, minutes: minutesOn(log, date), averageAbsCents: averageDeviation(log, date) };
  });
}
