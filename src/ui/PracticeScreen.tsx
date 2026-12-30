/**
 * Practice Mode (Figma Page 4, screen 1): tuner + bow wave, Scale / Custom Notes / Single Pitch,
 * and the metronome with the rotary knob. Play runs the metronome and the chosen notes together;
 * the tuner then measures against the note you should be playing.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PracticePlayerHandle, startPracticePlayer } from '../audio/practicePlayer';
import {
  customNotesFromScale,
  fitToRange,
  Direction,
  INSTRUMENT_RANGES,
  Instrument,
  maxOctaves,
  NoteSource,
  PitchFrame,
  planPractice,
  scoreRun,
  summarize,
  TimedStep,
  TOLERANCE_LEVELS,
  ToleranceLevel,
  PracticeStep,
  ReferenceMode,
  ScaleName,
  scaleChipLabel,
  spellChromatic,
  supportsHarmony,
} from '../core';
import { ChallengeRecord, latestChallenge, PracticeLog, practiceDate } from '../data/log';
import { defaultProfile, Profile } from '../data/profile';
import { addPracticeSeconds, appendChallenge, loadLog, loadProfile, saveProfile } from '../data/store';
import { HistoryScreen } from './HistoryScreen';
import { Card } from './components/Card';
import { Chip } from './components/Chip';
import { KeyScaleSheet } from './components/KeyScaleSheet';
import { MetronomeCard, TEMPO_MARKS } from './components/MetronomeCard';
import { AppMode, ModeSwitch } from './components/ModeSwitch';
import { PickerSheet } from './components/PickerSheet';
import { ResultCard } from './components/ResultCard';
import { ScoreBadge } from './components/ScoreBadge';
import { ScaleCard } from './components/ScaleCard';
import { TunerCard } from './components/TunerCard';
import { useTuner } from './hooks/useTuner';
import { color, type } from './theme/tokens';

const INSTRUMENTS = Object.keys(INSTRUMENT_RANGES) as Instrument[];
const A_OPTIONS = Array.from({ length: 21 }, (_, i) => 430 + i);
const TUNER_TOLERANCE_CENTS = 4;
/**
 * Mic frames arrive a little after the sound was made (analysis window + input latency).
 * Subtracted from the arrival time so frames line up with the notes. To be calibrated on devices (Phase 3).
 */
const INPUT_LAG_SEC = 0.1;
const LEVEL_NAME: Record<ToleranceLevel, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', pro: 'Pro' };
const MODE_LABEL: Record<ReferenceMode, string> = { unison: 'Unison', drone: 'Drone', 'harmony-third': '3rd above', 'harmony-fifth': '5th above' };
const TIME_SIGNATURES = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8'];
const SUBDIVISIONS = [
  { value: 1, label: '♩', name: '♩ quarter' },
  { value: 2, label: '♪', name: '♪ eighth' },
  { value: 3, label: '3', name: '♪ triplet' },
  { value: 4, label: '♬', name: '♬ sixteenth' },
];

type Sheet = 'instrument' | 'reference' | 'scale' | 'octaves' | 'mode' | 'ts' | 'sub' | 'tempo' | 'single' | 'level' | { cell: number } | null;

export function PracticeScreen() {
  const insets = useSafeAreaInsets();
  const [appMode, setAppMode] = useState<AppMode>('practice');
  const [instrument, setInstrument] = useState<Instrument>('Cello');
  const [referenceAHz, setReferenceAHz] = useState(440);
  const [source, setSource] = useState<NoteSource>('scale');
  const [musicalKey, setMusicalKey] = useState('D');
  const [scale, setScale] = useState<ScaleName>('Major (Ionian)');
  const [octaves, setOctaves] = useState(2);
  const [direction] = useState<Direction>('up-down');
  const [mode, setMode] = useState<ReferenceMode>('unison');
  const [customNotes, setCustomNotes] = useState<(number | null)[]>(() => customNotesFromScale('Cello', 'D', 'Major (Ionian)'));
  const [singleMidi, setSingleMidi] = useState(50);
  const [bpm, setBpm] = useState(120);
  const [timeSignature, setTimeSignature] = useState('4/4');
  const [subdivision, setSubdivision] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [step, setStep] = useState<PracticeStep | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<ToleranceLevel>('intermediate');
  const [liveScore, setLiveScore] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<ChallengeRecord | null>(null);
  const [log, setLog] = useState<PracticeLog | null>(null);
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const frames = useRef<PitchFrame[]>([]);
  const timed = useRef<TimedStep[]>([]);
  const player = useRef<PracticePlayerHandle | null>(null);
  /** Bumped on every start/stop so a start that resolves late can tell it is stale. */
  const generation = useRef(0);
  const isStarting = useRef(false);
  const micAutoStarted = useRef(false);
  /** True between the last note and the saved result, so a quick Play/Retry can't drop the result. */
  const isFinishing = useRef(false);
  const taps = useRef<number[]>([]);
  const tuner = useTuner(instrument, referenceAHz);
  const isChallenge = appMode === 'challenge';
  const toleranceCents = TOLERANCE_LEVELS[level];
  useEffect(() => {
    void loadLog().then((l) => {
      if (!l) return;
      setLog(l);
      setLastResult((cur) => cur ?? latestChallenge(l));
    });
    void loadProfile().then(setProfile);
  }, []);

  // Practice time: seconds in which the mic heard the instrument, saved every 15 s.
  // While reference tones or a drone play, the mic would also hear the speaker, so only count
  // when nothing audible is playing (or in a Unison challenge, where the reference is muted).
  const sounding = useRef(false);

  const unsaved = useRef(0);
  useEffect(() => {
    const flush = () => {
      const sec = Math.round(unsaved.current);
      if (sec <= 0) return;
      unsaved.current -= sec;
      addPracticeSeconds(practiceDate(), sec).then(setLog).catch(() => undefined);
    };
    const tick = setInterval(() => {
      if (sounding.current) unsaved.current += 1;
    }, 1000);
    const save = setInterval(flush, 15000);
    return () => {
      clearInterval(tick);
      clearInterval(save);
      flush();
    };
  }, []);
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;
  const beatsPerBar = Number(timeSignature.split('/')[0]);

  const octaveLimit = maxOctaves(instrument, musicalKey);
  // Never ask for more octaves than fit, even for the one render before the clamp effect runs.
  const effectiveOctaves = Math.max(1, Math.min(octaves, octaveLimit || 1));
  const plan = useMemo(
    () => planPractice({ source, instrument, referenceAHz, key: musicalKey, scale, octaves: effectiveOctaves, direction, mode, customNotes, singleMidi }),
    [source, instrument, referenceAHz, musicalKey, scale, effectiveOctaves, direction, mode, customNotes, singleMidi],
  );
  const fitWarning = source === 'scale' && octaveLimit === 0 ? `${musicalKey} doesn't fit the ${instrument.toLowerCase()} range.` : null;
  const referenceAudible = isPlaying && !(isChallenge && plan.mode === 'unison') && (plan.steps.length > 0 || plan.sustainHz != null);
  sounding.current = tuner.isListening && tuner.isSounding && !referenceAudible;

  // Keep notes inside the instrument's range when it changes.
  useEffect(() => {
    const [lo, hi] = INSTRUMENT_RANGES[instrument];
    setCustomNotes((cells) => cells.map((m) => (m == null ? null : fitToRange(m, lo, hi))));
    setSingleMidi((m) => fitToRange(m, lo, hi));
    setOctaves((n) => Math.max(1, Math.min(n, maxOctaves(instrument, musicalKey) || 1)));
  }, [instrument, musicalKey]);

  const { setTarget, start: startMicTuner, stop: stopMicTuner, setFrameSink } = tuner;
  const stopPlayer = useCallback(
    (keepMic = false) => {
      generation.current++;
      isStarting.current = false;
      player.current?.stop();
      player.current = null;
      setIsPlaying(false);
      setBeat(-1);
      setStep(null);
      setTarget(null);
      setFrameSink(null);
      if (!keepMic && micAutoStarted.current) {
        micAutoStarted.current = false;
        void stopMicTuner();
      }
    },
    [setTarget, setFrameSink, stopMicTuner],
  );

  /** Score the finished Challenge, save it, and show the result. */
  const finishChallenge = useCallback(
    (meta: Omit<ChallengeRecord, 'createdAt' | 'score' | 'averageAbsCents' | 'notes'>, isUpDown: boolean) => {
      const notes = scoreRun(timed.current, frames.current, meta.toleranceCents, isUpDown);
      const summary = summarize(notes);
      const record: ChallengeRecord = { ...meta, bpm: bpmRef.current, createdAt: Date.now(), score: summary.score, averageAbsCents: summary.averageAbsCents, notes };
      setLastResult(record);
      setLiveScore(summary.score);
      appendChallenge(record)
        .then(setLog)
        .catch(() => setError('Could not save this result on the phone.'));
    },
    [],
  );

  const startPlayer = useCallback(async () => {
    const id = ++generation.current;
    isStarting.current = true;
    try {
      setError(null);
      if (plan.steps.length && !tuner.isListening && !micAutoStarted.current) {
        // Listen automatically when there are notes to play; remember so Stop can turn it off again.
        micAutoStarted.current = true;
        void startMicTuner();
      }
      const challenge = isChallenge;
      frames.current = [];
      timed.current = [];
      if (challenge) {
        setLiveScore(null);
        setFrameSink((freqHz) => {
          const h = player.current;
          if (h) frames.current.push({ atSec: h.nowSec() - INPUT_LAG_SEC, freqHz });
        });
      }
      const meta = {
        instrument,
        source: source === 'custom' ? ('custom' as const) : ('scale' as const),
        musicalKey,
        scale,
        octaves: effectiveOctaves,
        mode: plan.mode,
        referenceAHz,
        toleranceCents,
        bpm: bpmRef.current,
      };
      const handle = await startPracticePlayer({
        bpm,
        beatsPerBar,
        subdivision,
        steps: plan.steps,
        sustainHz: plan.sustainHz,
        shouldLoop: !challenge,
        countInBars: plan.steps.length ? 1 : 0,
        onBeat: setBeat,
        onStep: (s, startSec, endSec) => {
          if (generation.current !== id) return;
          setStep(s);
          setTarget(s && s.targetHz && s.label ? { targetHz: s.targetHz, label: s.label } : null);
          if (challenge && s) {
            // Live score from the notes already finished.
            const done = timed.current;
            if (done.length) setLiveScore(summarize(scoreRun(done, frames.current, toleranceCents, false)).score);
            timed.current = [...done, { step: s, startSec, endSec }];
          }
        },
        // In Unison the reference is the exact target; muting it stops the mic from scoring the speaker.
        isReferenceMuted: challenge && plan.mode === 'unison',
        onFinish: challenge
          ? () => {
              if (generation.current !== id) return;
              isFinishing.current = true;
              // Wait for the last note's frames (input lag) before scoring.
              setTimeout(() => {
                isFinishing.current = false;
                if (generation.current !== id) return;
                finishChallenge(meta, source === 'scale' && direction === 'up-down');
                stopPlayer();
              }, (INPUT_LAG_SEC + 0.25) * 1000);
            }
          : undefined,
      });
      if (generation.current !== id) {
        handle.stop(); // stopped, restarted or unmounted while starting
        return;
      }
      isStarting.current = false;
      player.current = handle;
      handle.setBpm(bpmRef.current);
      setIsPlaying(true);
    } catch (e) {
      if (generation.current !== id) return;
      setError(String(e));
      stopPlayer();
    }
    // bpm is read through bpmRef; tuner.isListening only decides whether to auto-start the mic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, beatsPerBar, subdivision, setTarget, setFrameSink, startMicTuner, stopPlayer, isChallenge, toleranceCents, finishChallenge, instrument, source, musicalKey, scale, effectiveOctaves, referenceAHz, direction]);

  // Restart with the new settings if they change while playing (BPM changes are live).
  const restartKey = `${JSON.stringify(plan)}|${beatsPerBar}|${subdivision}`;
  const lastKey = useRef(restartKey);
  useEffect(() => {
    if (lastKey.current === restartKey) return;
    lastKey.current = restartKey;
    if (player.current || isStarting.current) {
      if (isChallenge) {
        stopPlayer(); // changing settings mid-challenge cancels the run
        return;
      }
      stopPlayer(true);
      void startPlayer();
    }
  }, [restartKey, startPlayer, stopPlayer, isChallenge]);
  useEffect(() => player.current?.setBpm(bpm), [bpm]);
  useEffect(
    () => () => {
      generation.current++;
      player.current?.stop();
    },
    [],
  );

  const handlePlayPress = () => {
    if (isFinishing.current) return; // result is being scored
    if (player.current || isStarting.current) return stopPlayer();
    if (isChallenge && (source === 'single' || source === 'none' || plan.steps.length === 0 || plan.steps.every((s) => s.isRest))) {
      setError('Choose Scale or Custom Notes to start a challenge.');
      return;
    }
    void startPlayer();
  };
  const handleTapPress = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    const n = Math.min(taps.current.length, 5);
    if (n > 1) {
      const recent = taps.current.slice(-n);
      setBpm(Math.min(300, Math.max(20, Math.round(60000 / ((recent[n - 1] - recent[0]) / (n - 1))))));
    }
  };

  const noteOptions = (withRest: boolean) => {
    const [lo, hi] = INSTRUMENT_RANGES[instrument];
    const opts: { value: number; label: string }[] = withRest ? [{ value: -1, label: '– rest' }] : [];
    for (let m = lo; m <= hi; m++) {
      const n = spellChromatic(m, musicalKey);
      opts.push({ value: m, label: `${n.noteName}${n.octave}` });
    }
    return opts;
  };

  const customLabels = customNotes.map((m) => (m == null ? null : spellChromatic(m, musicalKey)));
  const modeOptions = (Object.keys(MODE_LABEL) as ReferenceMode[]).filter((m) => !m.startsWith('harmony') || supportsHarmony(scale));

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 100, paddingHorizontal: 24 }}>
        <View style={styles.top}>
          <Chip variant="header" label={instrument} onPress={() => setSheet('instrument')} testID="practice-instrument-chip" />
          <Chip variant="header" label={`${referenceAHz} hz`} onPress={() => setSheet('reference')} testID="practice-reference-chip" />
          {isChallenge && (
            <View style={styles.badge} pointerEvents="none">
              <ScoreBadge score={liveScore} testID="challenge-score-badge" />
            </View>
          )}
        </View>

        {appMode !== 'history' ? (
          <>
            {isChallenge && !isPlaying && lastResult && <ResultCard record={lastResult} onRetry={handlePlayPress} />}
            <TunerCard
              isListening={tuner.isListening}
              isSounding={tuner.isSounding}
              reading={tuner.reading}
              steadiness={tuner.steadiness}
              levels={tuner.levels}
              frame={tuner.frame}
              toleranceCents={isChallenge ? Math.max(1, toleranceCents) : TUNER_TOLERANCE_CENTS}
              error={tuner.error}
              targetLabel={isPlaying ? (step?.isRest ? null : step?.label ?? null) : null}
              onStart={tuner.start}
            />
            <ScaleCard
              source={source}
              onSourcePress={(s) => setSource((cur) => (cur === s ? 'none' : s))}
              scaleLabel={scaleChipLabel(musicalKey, scale)}
              octavesLabel={`${effectiveOctaves} Octave`}
              modeLabel={MODE_LABEL[source === 'scale' ? plan.mode : mode]}
              customNotes={customLabels}
              singleNote={spellChromatic(singleMidi, musicalKey)}
              playingIndex={isPlaying && step ? step.index : -1}
              warning={fitWarning}
              right={
                isChallenge ? (
                  <Chip label={`${LEVEL_NAME[level]} (±${toleranceCents} ¢)  v`} isSelected onPress={() => setSheet('level')} testID="challenge-level-chip" />
                ) : undefined
              }
              onScalePress={() => setSheet('scale')}
              onOctavesPress={() => setSheet('octaves')}
              onModePress={() => setSheet('mode')}
              onCustomPress={(i) => setSheet({ cell: i })}
              onSinglePress={() => setSheet('single')}
              onFillPress={() => {
                setCustomNotes(customNotesFromScale(instrument, musicalKey, scale));
                setSource('custom');
              }}
            />
            <MetronomeCard
              bpm={bpm}
              onBpmChange={setBpm}
              timeSignature={timeSignature}
              subdivisionLabel={SUBDIVISIONS.find((s) => s.value === subdivision)!.label}
              beatsPerBar={beatsPerBar}
              beat={beat}
              isPlaying={isPlaying}
              onTempoPress={() => setSheet('tempo')}
              onTimeSignaturePress={() => setSheet('ts')}
              onSubdivisionPress={() => setSheet('sub')}
              onTapPress={handleTapPress}
              onPlayPress={handlePlayPress}
            />
            {isChallenge && plan.mode !== 'unison' && (
              <Text style={[type.label, { color: color.text.muted, marginBottom: 8 }]} testID="challenge-headphones-hint">
                Tip: use headphones for {plan.mode === 'drone' ? 'Drone' : 'harmony'} challenges, so the mic hears only you.
              </Text>
            )}
            {isChallenge && plan.mode === 'unison' && (
              <Text style={[type.label, { color: color.text.muted, marginBottom: 8 }]} testID="challenge-unison-hint">
                In a Unison challenge only the click plays — the reference note is muted so the mic scores you.
              </Text>
            )}
            {error && <Text style={[type.label, { color: color.status.sharp }]} testID="practice-error">{error}</Text>}
          </>
        ) : (
          <HistoryScreen
            log={log}
            latest={lastResult}
            instrument={instrument}
            profile={profile}
            onProfileChange={(p) => {
              setProfile(p);
              void saveProfile(p);
            }}
          />
        )}
      </ScrollView>

      <ModeSwitch
        mode={appMode}
        bottomInset={insets.bottom}
        onChange={(m) => {
          stopPlayer();
          if (m === 'history') void stopMicTuner();
          setError(null);
          setAppMode(m);
        }}
      />

      <PickerSheet visible={sheet === 'instrument'} title="Instrument" options={INSTRUMENTS.map((i) => ({ value: i, label: i }))} selected={instrument} columns={2} onClose={() => setSheet(null)} onSubmit={setInstrument} testID="practice-instrument-sheet" />
      <PickerSheet visible={sheet === 'reference'} title="Reference A" options={A_OPTIONS.map((a) => ({ value: a, label: `${a} hz` }))} selected={referenceAHz} columns={4} onClose={() => setSheet(null)} onSubmit={setReferenceAHz} testID="practice-reference-sheet" />
      <KeyScaleSheet
        visible={sheet === 'scale'}
        musicalKey={musicalKey}
        scale={scale}
        onClose={() => setSheet(null)}
        onSubmit={({ musicalKey: k, scale: s }) => {
          setMusicalKey(k);
          setScale(s);
          if (!supportsHarmony(s) && mode.startsWith('harmony')) setMode('unison');
          setSource('scale');
        }}
      />
      <PickerSheet
        visible={sheet === 'octaves'}
        title="Octaves"
        options={[1, 2, 3, 4].filter((n) => n <= Math.max(1, octaveLimit)).map((n) => ({ value: n, label: `${n} Octave` }))}
        selected={effectiveOctaves}
        columns={2}
        onClose={() => setSheet(null)}
        onSubmit={setOctaves}
        testID="scale-octaves-sheet"
      />
      <PickerSheet
        visible={sheet === 'level'}
        title="Level"
        options={(Object.keys(TOLERANCE_LEVELS) as ToleranceLevel[]).map((l) => ({ value: l, label: `${LEVEL_NAME[l]} ±${TOLERANCE_LEVELS[l]} ¢` }))}
        selected={level}
        columns={2}
        onClose={() => setSheet(null)}
        onSubmit={setLevel}
        testID="challenge-level-sheet"
      />
      <PickerSheet visible={sheet === 'mode'} title="Reference sound" options={modeOptions.map((m) => ({ value: m, label: MODE_LABEL[m] }))} selected={mode} columns={2} onClose={() => setSheet(null)} onSubmit={setMode} testID="scale-mode-sheet" />
      <PickerSheet visible={sheet === 'ts'} title="Time signature" options={TIME_SIGNATURES.map((t) => ({ value: t, label: t }))} selected={timeSignature} columns={3} onClose={() => setSheet(null)} onSubmit={setTimeSignature} testID="metronome-time-signature-sheet" />
      <PickerSheet visible={sheet === 'sub'} title="Subdivision" options={SUBDIVISIONS.map((s) => ({ value: s.value, label: s.name }))} selected={subdivision} columns={2} onClose={() => setSheet(null)} onSubmit={setSubdivision} testID="metronome-subdivision-sheet" />
      <PickerSheet visible={sheet === 'tempo'} title="Tempo" options={TEMPO_MARKS.map((t) => ({ value: t.bpm, label: `${t.name} · ${t.bpm}` }))} selected={TEMPO_MARKS.find((t) => bpm < t.below)!.bpm} columns={2} onClose={() => setSheet(null)} onSubmit={setBpm} testID="metronome-tempo-sheet" />
      <PickerSheet
        visible={typeof sheet === 'object' && sheet !== null}
        title={typeof sheet === 'object' && sheet ? `Note ${sheet.cell + 1}` : 'Note'}
        options={noteOptions(true)}
        selected={typeof sheet === 'object' && sheet ? customNotes[sheet.cell] ?? -1 : -1}
        columns={4}
        onClose={() => setSheet(null)}
        onSubmit={(m) => {
          if (typeof sheet !== 'object' || !sheet) return;
          const cell = sheet.cell;
          setCustomNotes((cells) => cells.map((v, i) => (i === cell ? (m < 0 ? null : m) : v)));
          setSource('custom');
        }}
        testID="scale-custom-sheet"
      />
      <PickerSheet
        visible={sheet === 'single'}
        title="Single pitch"
        options={noteOptions(false)}
        selected={singleMidi}
        columns={4}
        onClose={() => setSheet(null)}
        onSubmit={(m) => {
          setSingleMidi(m);
          setSource('single');
        }}
        testID="scale-single-sheet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.surface.page },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, minHeight: 44 },
  badge: { position: 'absolute', left: 0, right: 0, top: -6, alignItems: 'center', zIndex: 2 },
});
