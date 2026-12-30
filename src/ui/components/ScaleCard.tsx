import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NoteSource, SpelledNote } from '../../core';
import { color, type } from '../theme/tokens';
import { Card } from './Card';
import { Chip } from './Chip';
import { NoteChip } from './NoteChip';

interface ScaleCardProps {
  source: NoteSource;
  onSourcePress: (source: Exclude<NoteSource, 'none'>) => void;
  scaleLabel: string;
  octavesLabel: string;
  modeLabel: string;
  customNotes: (SpelledNote | null)[];
  singleNote: SpelledNote;
  /** Index of the custom cell sounding now, or −1. */
  playingIndex: number;
  /** Shown when the scale doesn't fit the instrument. */
  warning?: string | null;
  right?: React.ReactNode;
  onScalePress: () => void;
  onOctavesPress: () => void;
  onModePress: () => void;
  onCustomPress: (index: number) => void;
  onSinglePress: () => void;
  onFillPress: () => void;
}

function SourceTitle({ label, isOn, onPress, testID, italic }: { label: string; isOn: boolean; onPress: () => void; testID: string; italic?: boolean }) {
  return (
    <Pressable onPress={onPress} testID={testID} hitSlop={10} accessibilityRole="radio" accessibilityState={{ checked: isOn }} style={styles.src}>
      <View style={[styles.dot, isOn && styles.dotOn]} />
      <Text style={[italic ? type.title : type.headline, { color: color.text.ink, opacity: isOn ? 1 : 0.55 }]}>{label}</Text>
    </Pressable>
  );
}

/** Scale / Custom Notes / Single Pitch — tap a title to choose what plays with the metronome. */
export function ScaleCard(p: ScaleCardProps) {
  const rows = [p.customNotes.slice(0, 8), p.customNotes.slice(8, 16)];
  return (
    <Card testID="scale-card">
      <View style={styles.head}>
        <SourceTitle label="Scale" italic isOn={p.source === 'scale'} onPress={() => p.onSourcePress('scale')} testID="scale-source-scale" />
        {p.right}
      </View>
      <View style={[styles.row, p.source !== 'scale' && styles.dim]}>
        <Chip label={p.scaleLabel} onPress={p.onScalePress} testID="scale-key-chip" />
        <Chip label={p.octavesLabel} onPress={p.onOctavesPress} testID="scale-octaves-chip" />
        <Chip label={p.modeLabel} onPress={p.onModePress} testID="scale-mode-chip" />
      </View>
      {p.warning ? <Text style={[type.label, { color: color.status.sharp, marginTop: 6 }]} testID="scale-warning">{p.warning}</Text> : null}

      <View style={[styles.head, { marginTop: 18 }]}>
        <SourceTitle label="Custom Notes" isOn={p.source === 'custom'} onPress={() => p.onSourcePress('custom')} testID="scale-source-custom" />
        <Pressable onPress={p.onFillPress} hitSlop={10} testID="scale-custom-fill">
          <Text style={[type.label, { color: color.brand[500] }]}>Fill from scale</Text>
        </Pressable>
      </View>
      {rows.map((row, r) => (
        <View key={r} style={[styles.notes, p.source !== 'custom' && styles.dim]}>
          {row.map((note, i) => {
            const index = r * 8 + i;
            return (
              <NoteChip
                key={index}
                note={note}
                isPlaying={p.source === 'custom' && p.playingIndex === index}
                onPress={() => p.onCustomPress(index)}
                testID={`scale-custom-note-${index + 1}`}
              />
            );
          })}
        </View>
      ))}

      <View style={[styles.head, { marginTop: 18 }]}>
        <SourceTitle label="Single Pitch" isOn={p.source === 'single'} onPress={() => p.onSourcePress('single')} testID="scale-source-single" />
      </View>
      <View style={[styles.notes, p.source !== 'single' && styles.dim]}>
        <NoteChip note={p.singleNote} onPress={p.onSinglePress} testID="scale-single-note" />
        {Array.from({ length: 7 }, (_, i) => (
          <View key={i} style={{ flex: 1, maxWidth: 44 }} />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 30 },
  src: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: color.border.line },
  dotOn: { backgroundColor: color.brand[500], borderColor: color.brand[500] },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  notes: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 10 },
  dim: { opacity: 0.5 },
});
