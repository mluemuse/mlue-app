import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BowSteadiness, LevelSample, SpelledNote } from '../../core';
import { color, type } from '../theme/tokens';
import { BowWave } from './BowWave';
import { Card } from './Card';
import { CentsMeter } from './CentsMeter';
import { MutableRefObject } from 'react';
import { TunerReading } from '../hooks/useTuner';

interface TunerCardProps {
  isListening: boolean;
  isSounding: boolean;
  reading: TunerReading | null;
  steadiness: BowSteadiness | null;
  levels: MutableRefObject<LevelSample[]>;
  frame: number;
  toleranceCents: number;
  error: string | null;
  /** Note the player should play now (practice run), shown even before sound arrives. */
  targetLabel?: SpelledNote | null;
  onStart: () => void;
}

const STEADY_LABEL: Record<BowSteadiness, string> = { steady: 'steady', uneven: 'a little uneven', unsteady: 'unsteady' };

export function TunerCard({ isListening, isSounding, reading, steadiness, levels, frame, toleranceCents, error, targetLabel, onStart }: TunerCardProps) {
  const cents = isSounding && reading ? reading.cents : null;
  const inTune = cents != null && Math.abs(cents) <= toleranceCents;
  const shown: SpelledNote | null = targetLabel ?? (reading ? { noteName: reading.noteName, octave: reading.octave } : null);
  const accidental = shown?.noteName.slice(1) ?? '';
  return (
    <Card title="Tuner" testID="practice-tuner-card">
      <Pressable onPress={onStart} disabled={isListening} testID="practice-tuner-start" accessibilityRole="button" accessibilityLabel={isListening ? 'Tuner listening' : 'Start the microphone'}>
        <View style={styles.row}>
          <View style={styles.noteBox}>
            <Text style={[type.noteHero, styles.note, !shown && styles.idle]} testID="practice-tuner-note">
              {shown ? shown.noteName[0] : 'A'}
            </Text>
            {shown && (
              <View style={styles.noteSide}>
                <Text style={[type.unit, styles.note]}>{accidental === '#' ? '♯' : accidental === 'b' ? '♭' : accidental === '##' ? '𝄪' : accidental === 'bb' ? '𝄫' : ' '}</Text>
                <Text style={[type.label, { color: color.text.muted }]}>{shown.octave}</Text>
              </View>
            )}
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <Text
              style={[type.cents, styles.cents, { color: cents == null ? color.text.muted : inTune ? color.status.inTune : color.status.sharp }, !isListening && type.label]}
              testID="practice-tuner-cents"
            >
              {!isListening ? 'Tap to start mic' : cents == null ? 'Play a note' : `${cents >= 0 ? '+' : '−'}${Math.abs(cents).toFixed(1)} ¢`}
            </Text>
            <CentsMeter cents={cents} toleranceCents={toleranceCents} testID="practice-tuner-meter" />
            <Text style={[type.micro, { color: color.text.muted, textAlign: 'center' }]} testID="practice-tuner-hz">
              {isSounding && reading ? `${reading.freqHz.toFixed(1)} Hz` : ' '}
            </Text>
          </View>
        </View>
      </Pressable>
      <View style={styles.bowHead}>
        <Text style={[type.title, { color: color.text.ink }]}>Bow stable</Text>
        <Text
          testID="practice-bow-status"
          style={[type.label, { color: steadiness === 'steady' ? color.status.inTune : steadiness ? color.status.sharp : color.text.muted }]}
        >
          {steadiness ? STEADY_LABEL[steadiness] : ''}
        </Text>
      </View>
      <BowWave levels={levels} frame={frame} testID="practice-bow-wave" />
      {error && <Text style={[type.label, { color: color.status.sharp, marginTop: 6 }]} testID="practice-tuner-error">{error}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  noteBox: { width: 104, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  noteSide: { marginTop: 14 },
  note: { color: color.text.display },
  idle: { color: color.border.line },
  cents: { textAlign: 'center' },
  bowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 14 },
});
