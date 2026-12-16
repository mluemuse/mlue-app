/**
 * Microphone → pitch + loudness for the Tuner and Bow stable cards.
 * React state updates are throttled; the raw level history lives in a ref for the wave.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { MicError, MicHandle, startMic } from '../../audio/mic';
import {
  BowSteadiness,
  hzToNearestMidi,
  INSTRUMENT_RANGES,
  Instrument,
  judgeBowSteadiness,
  LevelSample,
  midiToHz,
  PitchTracker,
  spellChromatic,
} from '../../core';

export interface TunerReading {
  noteName: string;
  octave: number;
  cents: number;
  freqHz: number;
}

const HOLD_MS = 600; // keep the last note on screen briefly after the sound stops
const UI_INTERVAL_MS = 66; // ≈15 screen updates per second
const HISTORY_SEC = 6;

export function useTuner(instrument: Instrument, referenceAHz: number) {
  const [isListening, setIsListening] = useState(false);
  const [reading, setReading] = useState<TunerReading | null>(null);
  const [isSounding, setIsSounding] = useState(false);
  const [steadiness, setSteadiness] = useState<BowSteadiness | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [frame, setFrame] = useState(0); // bumps to redraw the wave
  const levels = useRef<LevelSample[]>([]);
  const mic = useRef<MicHandle | null>(null);
  const tracker = useRef<PitchTracker | null>(null);
  const settings = useRef({ instrument, referenceAHz });
  settings.current = { instrument, referenceAHz };
  const lastUi = useRef(0);
  const lastHeard = useRef(0);
  const pending = useRef<TunerReading | null>(null);

  // A new instrument means a new search range.
  useEffect(() => {
    tracker.current = null;
  }, [instrument]);

  const handleChunk = useCallback((samples: Float32Array, sampleRate: number) => {
    const [lo, hi] = INSTRUMENT_RANGES[settings.current.instrument];
    if (!tracker.current) {
      tracker.current = new PitchTracker({
        sampleRate,
        minHz: midiToHz(lo, settings.current.referenceAHz) * 0.85,
        maxHz: Math.min(4000, midiToHz(hi, settings.current.referenceAHz) * 1.15),
      });
    }
    const r = tracker.current.push(samples);
    const now = Date.now();
    levels.current.push({ atSec: now / 1000, levelDb: r.levelDb });
    while (levels.current.length && levels.current[0].atSec < now / 1000 - HISTORY_SEC) levels.current.shift();
    if (r.freqHz) {
      const { midi, cents } = hzToNearestMidi(r.freqHz, settings.current.referenceAHz);
      const spelled = spellChromatic(midi);
      pending.current = { noteName: spelled.noteName, octave: spelled.octave, cents, freqHz: r.freqHz };
      lastHeard.current = now;
    }
    if (now - lastUi.current >= UI_INTERVAL_MS) {
      lastUi.current = now;
      const sounding = now - lastHeard.current < HOLD_MS;
      setIsSounding(sounding);
      if (sounding && pending.current) setReading(pending.current);
      setSteadiness(judgeBowSteadiness(levels.current, now / 1000));
      setFrame((f) => (f + 1) % 1_000_000);
    }
  }, []);

  const start = useCallback(async () => {
    if (mic.current) return;
    try {
      setError(null);
      mic.current = await startMic(handleChunk);
      setIsListening(true);
    } catch (e) {
      setError(e instanceof MicError && e.code === 'mic-permission-denied' ? 'Allow the microphone in Settings to use the tuner.' : String(e));
    }
  }, [handleChunk]);

  const stop = useCallback(async () => {
    const m = mic.current;
    mic.current = null;
    setIsListening(false);
    setIsSounding(false);
    await m?.stop();
  }, []);

  useEffect(() => () => void mic.current?.stop(), []);

  return { isListening, isSounding, reading, steadiness, error, levels, frame, start, stop };
}
