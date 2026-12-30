/**
 * Practice player: metronome clicks plus the reference tones of a practice plan, one note per beat,
 * scheduled ahead on the audio clock (look-ahead) so timing never depends on JS timers.
 */
import type { PracticeStep } from '../core';
import { Cancel, getAudioContext, playClick, playTone, startSustain } from './engine';

const LOOKAHEAD_SEC = 0.15;
const TICK_MS = 25;

export interface PracticePlayerOptions {
  bpm: number;
  beatsPerBar: number;
  /** Clicks per beat: 1 quarter, 2 eighths, 3 triplets, 4 sixteenths. */
  subdivision: number;
  steps: PracticeStep[];
  /** Continuous tone under the run (drone tonic / single pitch). */
  sustainHz: number | null;
  /** Mute the per-note reference tones (clicks and drone still sound). */
  isReferenceMuted?: boolean;
  /** Repeat the sequence forever (Practice) or play it once (Challenge). */
  shouldLoop: boolean;
  /** Bars of clicks before the first note (count-in), first pass only. */
  countInBars?: number;
  onBeat?: (beatIndex: number) => void;
  /** Called when a step starts sounding; index −1 = count-in / between passes. */
  onStep?: (step: PracticeStep | null, startSec: number, endSec: number) => void;
  /** Called once after the last step when not looping. */
  onFinish?: () => void;
}

export interface PracticePlayerHandle {
  stop: () => void;
  setBpm: (bpm: number) => void;
  /** Audio-clock time now, for matching microphone frames to steps. */
  nowSec: () => number;
}

export async function startPracticePlayer(o: PracticePlayerOptions): Promise<PracticePlayerHandle> {
  const ctx = await getAudioContext();
  let bpm = o.bpm;
  let nextSec = ctx.currentTime + 0.12;
  let beat = 0; // beats since start
  let sub = 0;
  const countIn = (o.countInBars ?? 0) * o.beatsPerBar;
  const hasSteps = o.steps.length > 0;
  let stopSustain: ((atSec?: number) => void) | null = null;
  let sustainPending = false;
  const timers: ReturnType<typeof setTimeout>[] = [];
  /** Sounds already queued on the audio clock, so Stop can silence them at once. */
  const queued: { endSec: number; cancel: Promise<Cancel> }[] = [];
  let finished = false;
  let stopped = false;
  const track = (cancel: Promise<Cancel>, endSec: number) => {
    queued.push({ endSec, cancel });
    while (queued.length && queued[0].endSec < ctx.currentTime - 0.5) queued.shift();
  };

  const at = (sec: number, fn: () => void) => {
    timers.push(setTimeout(fn, Math.max(0, (sec - ctx.currentTime) * 1000)));
    if (timers.length > 64) timers.shift();
  };

  const schedule = () => {
    while (!finished && nextSec < ctx.currentTime + LOOKAHEAD_SEC) {
      const beatSec = 60 / bpm;
      const subSec = beatSec / o.subdivision;
      if (sub === 0) {
        const inBar = beat % o.beatsPerBar;
        track(playClick(inBar === 0 ? 2 : 1, nextSec), nextSec + 0.06);
        // The drone / single pitch starts on the first note, whatever the tempo did during the count-in.
        if (o.sustainHz && !sustainPending && beat >= countIn) {
          sustainPending = true;
          void startSustain(o.sustainHz, nextSec).then((fn) => {
            if (stopped) fn();
            else stopSustain = fn;
          });
        }
        const b = inBar;
        if (o.onBeat) at(nextSec, () => o.onBeat?.(b));
        if (hasSteps && beat >= countIn) {
          const n = beat - countIn;
          if (!o.shouldLoop && n >= o.steps.length) {
            finished = true;
            const endSec = nextSec;
            at(endSec, () => {
              o.onStep?.(null, endSec, endSec);
              o.onFinish?.();
            });
            stopSustain?.(endSec);
            break;
          }
          const step = o.steps[n % o.steps.length];
          const startSec = nextSec;
          const endSec = nextSec + beatSec;
          if (step.referenceHz && !o.isReferenceMuted) track(playTone(step.referenceHz, beatSec * 0.96, startSec), endSec);
          at(startSec, () => o.onStep?.(step, startSec, endSec));
        }
      } else {
        track(playClick(0, nextSec), nextSec + 0.06);
      }
      nextSec += subSec;
      sub++;
      if (sub >= o.subdivision) {
        sub = 0;
        beat++;
      }
    }
  };
  schedule();
  const timer = setInterval(schedule, TICK_MS);

  return {
    stop: () => {
      finished = true;
      stopped = true;
      clearInterval(timer);
      timers.forEach(clearTimeout);
      stopSustain?.();
      const now = ctx.currentTime;
      for (const q of queued) if (q.endSec > now) void q.cancel.then((c) => c());
      queued.length = 0;
    },
    setBpm: (next) => {
      bpm = Math.min(300, Math.max(20, next));
    },
    nowSec: () => ctx.currentTime,
  };
}
