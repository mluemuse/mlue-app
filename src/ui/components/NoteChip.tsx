import { Pressable, StyleSheet, Text } from 'react-native';
import { SpelledNote } from '../../core';
import { color, radius, type } from '../theme/tokens';

interface NoteChipProps {
  note: SpelledNote | null;
  isPlaying?: boolean;
  isDimmed?: boolean;
  onPress: () => void;
  testID: string;
}

const acc = (n: string) => n.slice(1).replace('##', '𝄪').replace('bb', '𝄫').replace('#', '♯').replace('b', '♭');

/** One cell of Custom Notes / Single Pitch. Rest = "–". */
export function NoteChip({ note, isPlaying, isDimmed, onPress, testID }: NoteChipProps) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={note ? `${note.noteName}${note.octave}` : 'Rest'}
      style={({ pressed }) => [styles.chip, isPlaying && styles.playing, isDimmed && { opacity: 0.55 }, pressed && { opacity: 0.7 }]}
    >
      <Text style={[type.label, styles.text, isPlaying && { color: color.text.onBrand }, !note && { color: color.text.muted }]} numberOfLines={1}>
        {note ? note.noteName[0] + acc(note.noteName) : '–'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flex: 1, aspectRatio: 1.1, maxWidth: 44, borderRadius: radius.sm, backgroundColor: color.surface.chip, alignItems: 'center', justifyContent: 'center' },
  playing: { backgroundColor: color.brand[500] },
  text: { color: color.brand[500] },
});
