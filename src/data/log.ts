/** The practice log: what was practised each day. Pure types + helpers (no storage). */
import type { NoteResult, ReferenceMode, ScaleName, Instrument, NoteSource } from '../core';

export interface ChallengeRecord {
  /** Epoch ms. */
  createdAt: number;
  instrument: Instrument;
  source: Exclude<NoteSource, 'single' | 'none'>;
  musicalKey: string;
  scale: ScaleName;
  octaves: number;
  mode: ReferenceMode;
  referenceAHz: number;
  toleranceCents: number;
  bpm: number;
  score: number | null;
  averageAbsCents: number | null;
  notes: NoteResult[];
}

export interface PracticeDay {
  /** Seconds with sound from the instrument while the app was listening. */
  practiceSec: number;
  challenges: ChallengeRecord[];
}

export interface PracticeLog {
  version: 1;
  days: Record<string, PracticeDay>;
}

export const emptyLog = (): PracticeLog => ({ version: 1, days: {} });

/** Local calendar date as YYYY-MM-DD. */
export function practiceDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function withChallenge(log: PracticeLog, record: ChallengeRecord): PracticeLog {
  const date = practiceDate(new Date(record.createdAt));
  const day = log.days[date] ?? { practiceSec: 0, challenges: [] };
  return { ...log, days: { ...log.days, [date]: { ...day, challenges: [...day.challenges, record] } } };
}

export function withPracticeSeconds(log: PracticeLog, date: string, seconds: number): PracticeLog {
  const day = log.days[date] ?? { practiceSec: 0, challenges: [] };
  return { ...log, days: { ...log.days, [date]: { ...day, practiceSec: day.practiceSec + seconds } } };
}

export function latestChallenge(log: PracticeLog): ChallengeRecord | null {
  const dates = Object.keys(log.days).sort().reverse();
  for (const d of dates) {
    const list = log.days[d].challenges;
    if (list.length) return list[list.length - 1];
  }
  return null;
}
