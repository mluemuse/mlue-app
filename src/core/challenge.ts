/** Scoring a Challenge run: one pass of the scale (or custom notes), note by note (R9). */
import { centsBetween, foldCents } from './pitch';
import type { PracticeStep } from './practice';
import { medianCents, noteScore } from './scoring';

/** A step as it actually sounded, on the audio clock. */
export interface TimedStep {
  step: PracticeStep;
  startSec: number;
  endSec: number;
}

/** One detected pitch from the microphone, on the same audio clock. */
export interface PitchFrame {
  atSec: number;
  freqHz: number;
}

export type NoteState = 'ok' | 'wrong-note' | 'not-heard' | 'rest';

export interface NoteResult {
  index: number;
  noteName: string | null;
  octave: number | null;
  state: NoteState;
  /** Median cents vs the target (+ = sharp), when heard. */
  cents: number | null;
  score: number | null;
  /** Up or down half of a scale run (custom notes are all 'up'). */
  direction: 'up' | 'down';
}

/** Skip the attack: the first 150 ms (or 30 % of a short note) is not scored. */
const attackSec = (durationSec: number) => Math.min(0.15, durationSec * 0.3);
const RELEASE_SEC = 0.03;

export function scoreStep(t: TimedStep, frames: PitchFrame[], toleranceCents: number, direction: 'up' | 'down' = 'up'): NoteResult {
  const base = { index: t.step.index, noteName: t.step.label?.noteName ?? null, octave: t.step.label?.octave ?? null, direction };
  if (t.step.isRest || t.step.targetHz == null) return { ...base, state: 'rest', cents: null, score: null };
  const from = t.startSec + attackSec(t.endSec - t.startSec);
  const to = t.endSec - RELEASE_SEC;
  const inWindow = frames.filter((f) => f.atSec >= from && f.atSec <= to).map((f) => foldCents(centsBetween(f.freqHz, t.step.targetHz!)));
  const med = medianCents(inWindow);
  if (med == null) return { ...base, state: inWindow.length >= 3 ? 'wrong-note' : 'not-heard', cents: null, score: null };
  return { ...base, state: 'ok', cents: Math.round(med * 10) / 10, score: noteScore(med, toleranceCents) };
}

/** Score a whole run. For scale runs, notes after the top note count as "down". */
export function scoreRun(timed: TimedStep[], frames: PitchFrame[], toleranceCents: number, isScaleUpDown: boolean): NoteResult[] {
  const turn = isScaleUpDown ? Math.floor(timed.length / 2) : timed.length;
  return timed.map((t, i) => scoreStep(t, frames, toleranceCents, i > turn ? 'down' : 'up'));
}

export interface RunSummary {
  /** Average score of the notes that were heard, or null if none. */
  score: number | null;
  /** Average absolute deviation in cents of the heard notes. */
  averageAbsCents: number | null;
  heard: number;
  total: number;
}

export function summarize(results: NoteResult[]): RunSummary {
  const scored = results.filter((r) => r.state !== 'rest');
  const ok = scored.filter((r) => r.state === 'ok');
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const s = avg(ok.map((r) => r.score!));
  const c = avg(ok.map((r) => Math.abs(r.cents!)));
  return { score: s == null ? null : Math.round(s), averageAbsCents: c == null ? null : Math.round(c * 10) / 10, heard: ok.length, total: scored.length };
}
