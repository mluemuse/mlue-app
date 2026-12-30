/**
 * Thin adapter over react-native-audio-api (TD-001). Screens talk to this module,
 * never to the library directly, so the engine can be swapped later.
 */
import { AudioContext, GainNode, PeriodicWave } from 'react-native-audio-api';
import { configureAudioSession } from './session';

let context: AudioContext | null = null;
let stringWave: PeriodicWave | null = null;
let output: GainNode | null = null;

export async function getAudioContext(): Promise<AudioContext> {
  if (!context) {
    configureAudioSession();
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = 0.25;
    output.connect(context.destination);
  }
  if (context.state === 'suspended') await context.resume();
  return context;
}

/** Soft string-like timbre: fundamental + a few decaying harmonics. */
function getStringWave(ctx: AudioContext): PeriodicWave {
  if (!stringWave) {
    const amps = [0, 1, 0.55, 0.3, 0.18, 0.1, 0.06];
    stringWave = ctx.createPeriodicWave(new Float32Array(amps.length), new Float32Array(amps));
  }
  return stringWave;
}

/** Play a reference tone at `freqHz`, starting at `startSec` on the audio clock (default: now). */
/** A cancel function: fades the sound out now (or at `atSec`) and stops it. */
export type Cancel = (atSec?: number) => void;

function makeCancel(ctx: AudioContext, env: GainNode, stopNode: { stop: (when?: number) => void }): Cancel {
  let done = false;
  return (atSec?: number) => {
    if (done) return;
    done = true;
    const t = Math.max(atSec ?? ctx.currentTime, ctx.currentTime);
    env.gain.cancelScheduledValues(t);
    env.gain.setValueAtTime(env.gain.value, t);
    env.gain.linearRampToValueAtTime(0, t + 0.03);
    try {
      stopNode.stop(t + 0.05);
    } catch {
      // already stopped
    }
  };
}

export async function playTone(freqHz: number, durationSec: number, startSec?: number): Promise<Cancel> {
  const ctx = await getAudioContext();
  const t0 = startSec ?? ctx.currentTime + 0.02;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.setPeriodicWave(getStringWave(ctx));
  osc.frequency.value = freqHz;
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(1, t0 + 0.03);
  env.gain.setValueAtTime(1, t0 + durationSec - 0.05);
  env.gain.linearRampToValueAtTime(0, t0 + durationSec);
  osc.connect(env);
  env.connect(output!);
  osc.start(t0);
  osc.stop(t0 + durationSec + 0.02);
  return makeCancel(ctx, env, osc);
}

/** Accent level: 2 = downbeat, 1 = beat, 0 = subdivision. */
export type ClickLevel = 0 | 1 | 2;

export async function playClick(level: ClickLevel, startSec?: number): Promise<Cancel> {
  const ctx = await getAudioContext();
  const t = startSec ?? ctx.currentTime + 0.02;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = level === 2 ? 2000 : level === 1 ? 1400 : 1100;
  const peak = level === 2 ? 1 : level === 1 ? 0.6 : 0.3;
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.002);
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
  osc.connect(env);
  env.connect(output!);
  osc.start(t);
  osc.stop(t + 0.05);
  return makeCancel(ctx, env, osc);
}

/** Start a continuous tone (drone or single pitch). Returns a function that fades it out. */
export async function startSustain(freqHz: number, startSec?: number): Promise<(atSec?: number) => void> {
  const ctx = await getAudioContext();
  const t0 = startSec ?? ctx.currentTime + 0.02;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.setPeriodicWave(getStringWave(ctx));
  osc.frequency.value = freqHz;
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(0.8, t0 + 0.08);
  osc.connect(env);
  env.connect(output!);
  osc.start(t0);
  let stopped = false;
  return (atSec?: number) => {
    if (stopped) return;
    stopped = true;
    const t = Math.max(atSec ?? ctx.currentTime, ctx.currentTime);
    env.gain.cancelScheduledValues(t);
    env.gain.setValueAtTime(env.gain.value, t);
    env.gain.linearRampToValueAtTime(0, t + 0.08);
    osc.stop(t + 0.1);
  };
}
