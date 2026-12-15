/**
 * Phase 1 “hello sound” screen: proves the native audio engine works on a real phone.
 * Reference tone (A = 430–450 Hz) + a look-ahead metronome. Styled with the Figma tokens.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { playTone } from '../audio/engine';
import { MetronomeHandle, startMetronome } from '../audio/metronome';
import { midiToHz } from '../core';
import { Card } from './components/Card';
import { Chip } from './components/Chip';
import { RoundButton } from './components/RoundButton';
import { color, radius, type } from './theme/tokens';

const TEMPO_NAMES: [number, string][] = [
  [40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'], [108, 'Andante'],
  [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [999, 'Prestissimo'],
];
const tempoName = (bpm: number) => TEMPO_NAMES.find(([max]) => bpm < max)![1];

export function SoundTestScreen() {
  const insets = useSafeAreaInsets();
  const [referenceAHz, setReferenceAHz] = useState(440);
  const [bpm, setBpm] = useState(120);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const metronome = useRef<MetronomeHandle | null>(null);
  const taps = useRef<number[]>([]);

  useEffect(() => () => metronome.current?.stop(), []);
  useEffect(() => metronome.current?.setBpm(bpm), [bpm]);

  const changeBpm = (next: number) => setBpm(Math.min(300, Math.max(20, Math.round(next))));

  const handlePlayPress = async () => {
    try {
      setError(null);
      if (metronome.current) {
        metronome.current.stop();
        metronome.current = null;
        setIsPlaying(false);
        setBeat(-1);
        return;
      }
      metronome.current = await startMetronome({ bpm, beatsPerBar, subdivision: 1, onBeat: setBeat });
      setIsPlaying(true);
    } catch (e) {
      setError(String(e));
    }
  };

  const handleTapPress = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    const n = Math.min(taps.current.length, 5);
    if (n > 1) {
      const recent = taps.current.slice(-n);
      changeBpm(60000 / ((recent[n - 1] - recent[0]) / (n - 1)));
    }
  };

  const handleTonePress = async () => {
    try {
      setError(null);
      await playTone(midiToHz(69, referenceAHz), 2);
    } catch (e) {
      setError(String(e));
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
      <View style={styles.top}>
        <Chip variant="header" label="Cello" testID="sound-test-instrument-chip" />
        <View style={styles.row}>
          <Chip label="−" onPress={() => setReferenceAHz((a) => Math.max(430, a - 1))} testID="sound-test-reference-down" />
          <Chip variant="header" label={`${referenceAHz} hz`} testID="sound-test-reference-chip" />
          <Chip label="+" onPress={() => setReferenceAHz((a) => Math.min(450, a + 1))} testID="sound-test-reference-up" />
        </View>
      </View>

      <Card title="Tuner" testID="sound-test-tone-card">
        <View style={styles.toneRow}>
          <Text style={[type.noteHero, styles.display]}>A</Text>
          <View style={{ flex: 1, gap: 10 }}>
            <Text style={[type.label, { color: color.text.muted }]}>Reference tone · {referenceAHz} Hz</Text>
            <Pressable testID="sound-test-play-a-button" onPress={handleTonePress} style={({ pressed }) => [styles.primary, pressed && { opacity: 0.8 }]}>
              <Text style={[type.body, { color: color.text.onBrand }]}>Play A</Text>
            </Pressable>
          </View>
        </View>
      </Card>

      <Card title="Metronome" right={<Chip label={tempoName(bpm)} testID="sound-test-tempo-name" />} testID="sound-test-metronome-card">
        <View style={styles.bpmRow}>
          <Text style={[type.numberXL, styles.display]} testID="sound-test-bpm-value">{bpm}</Text>
          <Text style={[type.unit, { color: color.text.ink }]}>BPM</Text>
        </View>
        <View style={styles.row}>
          <Chip label="−10" onPress={() => changeBpm(bpm - 10)} testID="sound-test-bpm-down10" />
          <Chip label="−1" onPress={() => changeBpm(bpm - 1)} testID="sound-test-bpm-down" />
          <Chip label="+1" onPress={() => changeBpm(bpm + 1)} testID="sound-test-bpm-up" />
          <Chip label="+10" onPress={() => changeBpm(bpm + 10)} testID="sound-test-bpm-up10" />
        </View>
        <View style={[styles.row, { marginTop: 14, alignItems: 'center', flexWrap: 'nowrap' }]}>
          {[2, 3, 4].map((n) => (
            <Chip key={n} label={`${n}/4`} isSelected={beatsPerBar === n} onPress={() => !isPlaying && setBeatsPerBar(n)} testID={`sound-test-time-signature-${n}`} />
          ))}
          <View style={{ flex: 1 }} />
          <RoundButton kind="tap" onPress={handleTapPress} testID="sound-test-tap-button" />
          <RoundButton kind={isPlaying ? 'stop' : 'play'} onPress={handlePlayPress} testID="sound-test-play-button" />
        </View>
        <View style={styles.dots} testID="sound-test-beat-dots">
          {Array.from({ length: beatsPerBar }, (_, i) => (
            <View key={i} style={[styles.dot, beat === i && { backgroundColor: i === 0 ? color.status.sharp : color.brand[500] }]} />
          ))}
        </View>
      </Card>

      {error && <Text style={[type.label, { color: color.status.sharp }]} testID="sound-test-error">{error}</Text>}
      <Text style={[type.micro, styles.footer]}>MLUE · Phase 1 sound test</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.surface.page },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  toneRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  display: { color: color.text.display },
  primary: { backgroundColor: color.brand[500], borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center' },
  bpmRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginVertical: 6 },
  dots: { flexDirection: 'row', gap: 8, marginTop: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.brand[200] },
  footer: { color: color.text.muted, textAlign: 'center', marginTop: 16 },
});
