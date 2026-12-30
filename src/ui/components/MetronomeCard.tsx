import { StyleSheet, Text, View } from 'react-native';
import { color, type } from '../theme/tokens';
import { Card } from './Card';
import { Chip } from './Chip';
import { RoundButton } from './RoundButton';
import { TempoKnob } from './TempoKnob';

export const TEMPO_MARKS: { name: string; bpm: number; below: number }[] = [
  { name: 'Grave', bpm: 35, below: 40 },
  { name: 'Largo', bpm: 50, below: 60 },
  { name: 'Larghetto', bpm: 63, below: 66 },
  { name: 'Adagio', bpm: 70, below: 76 },
  { name: 'Andante', bpm: 92, below: 108 },
  { name: 'Moderato', bpm: 114, below: 120 },
  { name: 'Allegro', bpm: 132, below: 156 },
  { name: 'Vivace', bpm: 166, below: 176 },
  { name: 'Presto', bpm: 184, below: 200 },
  { name: 'Prestissimo', bpm: 210, below: 9999 },
];
export const tempoName = (bpm: number) => TEMPO_MARKS.find((t) => bpm < t.below)!.name;

interface MetronomeCardProps {
  bpm: number;
  onBpmChange: (bpm: number) => void;
  timeSignature: string;
  subdivisionLabel: string;
  beatsPerBar: number;
  beat: number;
  isPlaying: boolean;
  onTempoPress: () => void;
  onTimeSignaturePress: () => void;
  onSubdivisionPress: () => void;
  onTapPress: () => void;
  onPlayPress: () => void;
}

/** Metronome card from Figma Page 4: serif BPM, rotary knob, time signature, subdivision, TAP, Play. */
export function MetronomeCard(p: MetronomeCardProps) {
  return (
    <Card title="Metronome" right={<Chip label={tempoName(p.bpm)} onPress={p.onTempoPress} testID="metronome-tempo-chip" />} testID="metronome-card">
      <View style={styles.bpmRow}>
        <View style={styles.bpm}>
          <Text style={[type.numberXL, { color: color.text.display }]} testID="metronome-bpm-value">{p.bpm}</Text>
          <Text style={[type.unit, { color: color.text.ink }]}>BPM</Text>
        </View>
        <TempoKnob bpm={p.bpm} onChange={p.onBpmChange} size={88} testID="metronome-knob" />
      </View>
      <View style={styles.controls}>
        <View style={{ flex: 1 }}><Chip label={p.timeSignature} onPress={p.onTimeSignaturePress} testID="metronome-time-signature-chip" /></View>
        <View style={{ flex: 1 }}><Chip label={p.subdivisionLabel} onPress={p.onSubdivisionPress} testID="metronome-subdivision-chip" /></View>
        <RoundButton kind="tap" onPress={p.onTapPress} testID="metronome-tap-button" />
        <RoundButton kind={p.isPlaying ? 'stop' : 'play'} onPress={p.onPlayPress} testID="metronome-play-button" />
      </View>
      <View style={styles.dots} testID="metronome-beat-dots">
        {Array.from({ length: p.beatsPerBar }, (_, i) => (
          <View key={i} style={[styles.dot, p.isPlaying && p.beat === i && { backgroundColor: i === 0 ? color.status.sharp : color.brand[500] }]} />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  bpmRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  bpm: { flexDirection: 'row', alignItems: 'baseline', gap: 4, flexShrink: 1, marginRight: 8 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  dots: { flexDirection: 'row', gap: 8, marginTop: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.brand[200] },
});
