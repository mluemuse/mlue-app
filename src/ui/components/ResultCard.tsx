import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NoteResult } from '../../core';
import type { ChallengeRecord } from '../../data/log';
import { color, radius, type } from '../theme/tokens';
import { Card } from './Card';

const MODE: Record<string, string> = { unison: 'Unison', drone: 'Drone', 'harmony-third': '3rd above', 'harmony-fifth': '5th above' };
const LEVEL: Record<number, string> = { 15: 'Beginner', 8: 'Intermediate', 3: 'Advanced', 1: 'Pro' };
const acc = (n: string) => n[0] + n.slice(1).replace('##', '𝄪').replace('bb', '𝄫').replace('#', '♯').replace('b', '♭');

function Row({ r }: { r: NoteResult }) {
  const name = r.noteName ? acc(r.noteName) : '–';
  const id = `score-result-row-${(r.noteName ?? 'rest').toLowerCase().replace(/#/g, 'sharp').replace(/b$/, 'flat')}${r.octave ?? ''}-${r.index}`;
  if (r.state !== 'ok') {
    return (
      <View style={styles.row} testID={id}>
        <Text style={[type.micro, styles.note]}>{name}</Text>
        <Text style={[type.micro, { color: color.text.muted, flex: 1 }]}>{r.state === 'rest' ? 'rest' : r.state === 'wrong-note' ? 'other note?' : 'not heard'}</Text>
      </View>
    );
  }
  const c = r.cents!;
  const w = Math.min(50, Math.abs(c));
  const off = c < 0;
  return (
    <View style={styles.row} testID={id}>
      <Text style={[type.micro, styles.note]}>{name}</Text>
      <View style={styles.bar}>
        <View style={styles.rule} />
        <View style={[styles.dev, off ? { right: '50%', backgroundColor: color.status.sharp } : { left: '50%', backgroundColor: color.status.inTune }, { width: `${w}%` }]} />
        <View style={styles.zero} />
      </View>
      <Text style={[type.micro, styles.cents, { color: off ? color.status.sharp : color.status.inTune }]}>
        {c >= 0 ? '+' : '−'}
        {Math.abs(c).toFixed(1)}¢
      </Text>
      <Text style={[type.micro, styles.score]}>{r.score}</Text>
    </View>
  );
}

function Column({ title, rows }: { title: string; rows: NoteResult[] }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.pill}>
        <Text style={[type.label, { color: color.text.onBrand }]}>{title}</Text>
      </View>
      <Text style={[type.micro, styles.scoreHead]}>Score</Text>
      {rows.map((r) => (
        <Row key={r.index} r={r} />
      ))}
    </View>
  );
}

/** Result of one Challenge (also used on Score History). */
export function ResultCard({ record, onRetry }: { record: ChallengeRecord; onRetry?: () => void }) {
  const up = record.notes.filter((n) => n.direction === 'up');
  const down = record.notes.filter((n) => n.direction === 'down');
  const tags =
    record.source === 'custom'
      ? ['Custom notes', `${record.notes.length} beats`]
      : [`${record.musicalKey} ${record.scale === 'Major (Ionian)' ? 'major' : record.scale === 'Natural minor (Aeolian)' ? 'minor' : record.scale.toLowerCase()}`, `${record.octaves} Octave`];
  tags.push(MODE[record.mode], `${LEVEL[record.toleranceCents] ?? 'Custom'} (±${record.toleranceCents} ¢)`);
  return (
    <Card testID="score-result-card">
      <View style={styles.head}>
        <View>
          <Text style={[type.headline, { color: color.text.ink }]}>Score</Text>
          <Text style={[type.numberXL, { color: color.text.display, fontSize: 84, lineHeight: 84 }]} testID="score-result-value">{record.score ?? '–'}</Text>
        </View>
        <View style={styles.tags}>
          {tags.map((t) => (
            <View key={t} style={styles.tag}>
              <Text style={[type.label, { color: color.brand[500] }]} numberOfLines={1}>{t}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.cols}>
        {down.length ? (
          <>
            <Column title="Scale Up" rows={up} />
            <View style={styles.sep} />
            <Column title="Scale Down" rows={down} />
          </>
        ) : (
          <Column title="Notes" rows={up} />
        )}
      </View>
      {record.averageAbsCents != null && (
        <Text style={[type.label, { color: color.text.muted, marginTop: 10 }]} testID="score-result-average">
          Average deviation {record.averageAbsCents.toFixed(1)}¢ · {record.notes.filter((n) => n.state === 'ok').length}/{record.notes.filter((n) => n.state !== 'rest').length} notes heard
        </Text>
      )}
      {onRetry && (
        <Pressable onPress={onRetry} testID="score-result-retry" style={styles.retry}>
          <Text style={[type.body, { color: color.text.onBrand }]}>Try again</Text>
        </Pressable>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tags: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { backgroundColor: color.surface.chip, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 3, maxWidth: '100%' },
  cols: { flexDirection: 'row', gap: 10, marginTop: 16 },
  sep: { width: 1, backgroundColor: color.border.rule, opacity: 0.6 },
  pill: { alignSelf: 'flex-start', backgroundColor: color.brand[500], borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 2 },
  scoreHead: { color: color.brand[500], textAlign: 'right', marginTop: 8, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 20 },
  note: { width: 22, textAlign: 'center', color: color.brand[500], backgroundColor: color.surface.chip, borderRadius: 4, overflow: 'hidden', lineHeight: 16 },
  bar: { flex: 1, height: 6, justifyContent: 'center' },
  rule: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: color.border.rule, opacity: 0.6 },
  zero: { position: 'absolute', left: '50%', width: 1, height: 8, backgroundColor: color.text.ink },
  dev: { position: 'absolute', height: 6, borderRadius: 1 },
  cents: { width: 40, textAlign: 'right' },
  score: { width: 20, textAlign: 'right', color: color.text.muted },
  retry: { marginTop: 14, minHeight: 44, borderRadius: radius.md, backgroundColor: color.brand[500], alignItems: 'center', justifyContent: 'center' },
});
