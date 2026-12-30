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
  planPractice,
  PracticeStep,
  ReferenceMode,
  ScaleName,
  scaleChipLabel,
  spellChromatic,
  supportsHarmony,
} from '../core';
import { Card } from './components/Card';
import { Chip } from './components/Chip';
import { KeyScaleSheet } from './components/KeyScaleSheet';
import { MetronomeCard, TEMPO_MARKS } from './components/MetronomeCard';
import { AppMode, ModeSwitch } from './components/ModeSwitch';
import { PickerSheet } from './components/PickerSheet';
import { ScaleCard } from './components/ScaleCard';
import { TunerCard } from './components/TunerCard';
import { useTuner } from './hooks/useTuner';
import { color, type } from './theme/tokens';

const INSTRUMENTS = Object.keys(INSTRUMENT_RANGES) as Instrument[];
const A_OPTIONS = Array.from({ length: 21 }, (_, i) => 430 + i);
const TUNER_TOLERANCE_CENTS = 4;
const MODE_LABEL: Record<ReferenceMode, string> = { unison: 'Unison', drone: 'Drone', 'harmony-third': '3rd above', 'harmony-fifth': '5th above' };
const TIME_SIGNATURES = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8'];
const SUBDIVISIONS = [
  { value: 1, label: '♩', name: '♩ quarter' },
  { value: 2, label: '♪', name: '♪ eighth' },
  { value: 3, label: '3', name: '♪ triplet' },
  { value: 4, label: '♬', name: '♬ sixteenth' },
];

type Sheet = 'instrument' | 'reference' | 'scale' | 'octaves' | 'mode' | 'ts' | 'sub' | 'tempo' | 'single' | { cell: number } | null;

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
  const player = useRef<PracticePlayerHandle | null>(null);
  /** Bumped on every start/stop so a start that resolves late can tell it is stale. */
  const generation = useRef(0);
  const isStarting = useRef(false);
  const micAutoStarted = useRef(false);
  const taps = useRef<number[]>([]);
  const tuner = useTuner(instrument, referenceAHz);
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

  // Keep notes inside the instrument's range when it changes.
  useEffect(() => {
    const [lo, hi] = INSTRUMENT_RANGES[instrument];
    setCustomNotes((cells) => cells.map((m) => (m == null ? null : fitToRange(m, lo, hi))));
    setSingleMidi((m) => fitToRange(m, lo, hi));
    setOctaves((n) => Math.max(1, Math.min(n, maxOctaves(instrument, musicalKey) || 1)));
  }, [instrument, musicalKey]);

  const { setTarget, start: startMicTuner, stop: stopMicTuner } = tuner;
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
      if (!keepMic && micAutoStarted.current) {
        micAutoStarted.current = false;
        void stopMicTuner();
      }
    },
    [setTarget, stopMicTuner],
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
      const handle = await startPracticePlayer({
        bpm,
        beatsPerBar,
        subdivision,
        steps: plan.steps,
        sustainHz: plan.sustainHz,
        shouldLoop: true,
        countInBars: plan.steps.length ? 1 : 0,
        onBeat: setBeat,
        onStep: (s) => {
          if (generation.current !== id) return;
          setStep(s);
          setTarget(s && s.targetHz && s.label ? { targetHz: s.targetHz, label: s.label } : null);
        },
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
  }, [plan, beatsPerBar, subdivision, setTarget, startMicTuner, stopPlayer]);

  // Restart with the new settings if they change while playing (BPM changes are live).
  const restartKey = `${JSON.stringify(plan)}|${beatsPerBar}|${subdivision}`;
  const lastKey = useRef(restartKey);
  useEffect(() => {
    if (lastKey.current === restartKey) return;
    lastKey.current = restartKey;
    if (player.current || isStarting.current) {
      stopPlayer(true);
      void startPlayer();
    }
  }, [restartKey, startPlayer, stopPlayer]);
  useEffect(() => player.current?.setBpm(bpm), [bpm]);
  useEffect(
    () => () => {
      generation.current++;
      player.current?.stop();
    },
    [],
  );

  const handlePlayPress = () => (player.current || isStarting.current ? stopPlayer() : void startPlayer());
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
        </View>

        {appMode === 'practice' ? (
          <>
            <TunerCard
              isListening={tuner.isListening}
              isSounding={tuner.isSounding}
              reading={tuner.reading}
              steadiness={tuner.steadiness}
              levels={tuner.levels}
              frame={tuner.frame}
              toleranceCents={TUNER_TOLERANCE_CENTS}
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
            {error && <Text style={[type.label, { color: color.status.sharp }]} testID="practice-error">{error}</Text>}
          </>
        ) : (
          <Card title={appMode === 'challenge' ? 'Challenge Mode' : 'Score History'} testID={`${appMode}-coming-soon`}>
            <Text style={[type.body, { color: color.text.muted, marginTop: 8 }]}>
              {appMode === 'challenge'
                ? 'Coming in the next update: play the scale once and get a live score.'
                : 'Coming soon: your scores, practice time, streak and progress by note.'}
            </Text>
          </Card>
        )}
      </ScrollView>

      <ModeSwitch
        mode={appMode}
        bottomInset={insets.bottom}
        onChange={(m) => {
          if (m !== 'practice') {
            stopPlayer();
            void stopMicTuner();
          }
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
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
});
