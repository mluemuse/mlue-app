import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MetronomeHandle, startMetronome } from '../../audio/metronome';
import { color, type } from '../theme/tokens';
import { Card } from './Card';
import { Chip } from './Chip';
import { RoundButton } from './RoundButton';

const TEMPO_NAMES: [number, string][] = [
  [40, 'Grave'], [60, 'Largo'], [66, 'Larghetto'], [76, 'Adagio'], [108, 'Andante'],
  [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [999, 'Prestissimo'],
];
export const tempoName = (bpm: number) => TEMPO_NAMES.find(([max]) => bpm < max)![1];

/** Metronome card (knob comes in the Practice Mode step). */
export function MetronomeCard() {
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

  return (
    <Card title="Metronome" right={<Chip label={tempoName(bpm)} testID="metronome-tempo-name" />} testID="metronome-card">
      <View style={styles.bpmRow}>
        <Text style={[type.numberXL, { color: color.text.display }]} testID="metronome-bpm-value">{bpm}</Text>
        <Text style={[type.unit, { color: color.text.ink }]}>BPM</Text>
      </View>
      <View style={styles.row}>
        <Chip label="−10" onPress={() => changeBpm(bpm - 10)} testID="metronome-bpm-down10" />
        <Chip label="−1" onPress={() => changeBpm(bpm - 1)} testID="metronome-bpm-down" />
        <Chip label="+1" onPress={() => changeBpm(bpm + 1)} testID="metronome-bpm-up" />
        <Chip label="+10" onPress={() => changeBpm(bpm + 10)} testID="metronome-bpm-up10" />
      </View>
      <View style={[styles.row, { marginTop: 14, alignItems: 'center', flexWrap: 'nowrap' }]}>
        {[2, 3, 4].map((n) => (
          <Chip key={n} label={`${n}/4`} isSelected={beatsPerBar === n} onPress={() => !isPlaying && setBeatsPerBar(n)} testID={`metronome-time-signature-${n}`} />
        ))}
        <View style={{ flex: 1 }} />
        <RoundButton kind="tap" onPress={handleTapPress} testID="metronome-tap-button" />
        <RoundButton kind={isPlaying ? 'stop' : 'play'} onPress={handlePlayPress} testID="metronome-play-button" />
      </View>
      <View style={styles.dots} testID="metronome-beat-dots">
        {Array.from({ length: beatsPerBar }, (_, i) => (
          <View key={i} style={[styles.dot, beat === i && { backgroundColor: i === 0 ? color.status.sharp : color.brand[500] }]} />
        ))}
      </View>
      {error && <Text style={[type.label, { color: color.status.sharp }]} testID="metronome-error">{error}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  bpmRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginVertical: 6 },
  dots: { flexDirection: 'row', gap: 8, marginTop: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.brand[200] },
});
