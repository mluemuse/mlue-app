/**
 * Look-ahead metronome scheduler: clicks are placed on the audio clock a little
 * ahead of time, so JavaScript timer jitter never shifts the beat (R20.1, P8).
 */
import { getAudioContext, playClick } from './engine';

const LOOKAHEAD_SEC = 0.12;
const TICK_MS = 25;

export interface MetronomeOptions {
  bpm: number;
  beatsPerBar: number;
  /** Clicks per beat: 1 quarter, 2 eighths, 3 triplets, 4 sixteenths. */
  subdivision: number;
  /** Called (roughly on time) with the beat index inside the bar, for the UI. */
  onBeat?: (beatIndex: number) => void;
}

export interface MetronomeHandle {
  stop: () => void;
  setBpm: (bpm: number) => void;
}

export async function startMetronome(options: MetronomeOptions): Promise<MetronomeHandle> {
  const ctx = await getAudioContext();
  let bpm = options.bpm;
  let nextSec = ctx.currentTime + 0.1;
  let tick = 0; // counts subdivisions
  const uiTimers: ReturnType<typeof setTimeout>[] = [];

  const schedule = () => {
    while (nextSec < ctx.currentTime + LOOKAHEAD_SEC) {
      const sub = tick % options.subdivision;
      const beat = Math.floor(tick / options.subdivision) % options.beatsPerBar;
      void playClick(sub !== 0 ? 0 : beat === 0 ? 2 : 1, nextSec);
      if (sub === 0 && options.onBeat) {
        const delayMs = Math.max(0, (nextSec - ctx.currentTime) * 1000);
        uiTimers.push(setTimeout(() => options.onBeat?.(beat), delayMs));
      }
      nextSec += 60 / bpm / options.subdivision;
      tick++;
    }
    while (uiTimers.length > 32) uiTimers.shift();
  };
  schedule();
  const timer = setInterval(schedule, TICK_MS);
  return {
    stop: () => {
      clearInterval(timer);
      uiTimers.forEach(clearTimeout);
    },
    setBpm: (next) => {
      bpm = Math.min(300, Math.max(20, next));
    },
  };
}
