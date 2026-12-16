/**
 * Practice Mode (step 1 of the native app): instrument + reference A, live tuner with
 * bow-stability wave, and the metronome. Layout follows the owner's Figma Page 4.
 */
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playTone } from '../audio/engine';
import { INSTRUMENT_RANGES, Instrument, midiToHz } from '../core';
import { Chip } from './components/Chip';
import { MetronomeCard } from './components/MetronomeCard';
import { PickerSheet } from './components/PickerSheet';
import { TunerCard } from './components/TunerCard';
import { useTuner } from './hooks/useTuner';
import { color, type } from './theme/tokens';

const INSTRUMENTS = Object.keys(INSTRUMENT_RANGES) as Instrument[];
const A_OPTIONS = Array.from({ length: 21 }, (_, i) => 430 + i);
/** Practice-mode tuner band: ±4 cents counts as in tune. */
const TUNER_TOLERANCE_CENTS = 4;

export function PracticeScreen() {
  const insets = useSafeAreaInsets();
  const [instrument, setInstrument] = useState<Instrument>('Cello');
  const [referenceAHz, setReferenceAHz] = useState(440);
  const [sheet, setSheet] = useState<'instrument' | 'reference' | null>(null);
  const tuner = useTuner(instrument, referenceAHz);

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
        <View style={styles.top}>
          <Chip variant="header" label={instrument} onPress={() => setSheet('instrument')} testID="practice-instrument-chip" />
          <Chip variant="header" label={`${referenceAHz} hz`} onPress={() => setSheet('reference')} testID="practice-reference-chip" />
        </View>

        <TunerCard
          isListening={tuner.isListening}
          isSounding={tuner.isSounding}
          reading={tuner.reading}
          steadiness={tuner.steadiness}
          levels={tuner.levels}
          frame={tuner.frame}
          toleranceCents={TUNER_TOLERANCE_CENTS}
          error={tuner.error}
          onStart={tuner.start}
        />
        <View style={styles.refRow}>
          <Text style={[type.label, { color: color.text.muted }]}>Reference A = {referenceAHz} Hz</Text>
          <Chip label="Play A" onPress={() => void playTone(midiToHz(69, referenceAHz), 2)} testID="practice-play-a-button" />
        </View>

        <MetronomeCard />
        <Text style={[type.micro, styles.footer]}>MLUE · step 1: tuner & bow</Text>
      </ScrollView>

      <PickerSheet
        visible={sheet === 'instrument'}
        title="Instrument"
        options={INSTRUMENTS.map((i) => ({ value: i, label: i }))}
        selected={instrument}
        columns={2}
        onClose={() => setSheet(null)}
        onSubmit={setInstrument}
        testID="practice-instrument-sheet"
      />
      <PickerSheet
        visible={sheet === 'reference'}
        title="Reference A"
        options={A_OPTIONS.map((a) => ({ value: a, label: `${a} hz` }))}
        selected={referenceAHz}
        columns={4}
        onClose={() => setSheet(null)}
        onSubmit={setReferenceAHz}
        testID="practice-reference-sheet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.surface.page },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  refRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, marginBottom: 8 },
  footer: { color: color.text.muted, textAlign: 'center', marginTop: 16 },
});
