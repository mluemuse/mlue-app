import { StyleSheet, View } from 'react-native';
import { color } from '../theme/tokens';

interface CentsMeterProps {
  /** Signed cents, or null when nothing is heard. */
  cents: number | null;
  /** Half-width of the green in-tune band in cents. */
  toleranceCents: number;
  testID: string;
}

/** Pill meter from −50 to +50 cents with the in-tune band in the middle. */
export function CentsMeter({ cents, toleranceCents, testID }: CentsMeterProps) {
  const bandPct = Math.max(2, toleranceCents * 2);
  const needlePct = cents == null ? 50 : Math.max(2, Math.min(98, 50 + cents));
  return (
    <View style={styles.track} testID={testID} accessibilityLabel={cents == null ? 'No pitch' : `${cents.toFixed(1)} cents`}>
      <View style={[styles.band, { left: `${50 - bandPct / 2}%`, width: `${bandPct}%` }]} />
      <View style={styles.rule} />
      <View style={[styles.needle, { left: `${needlePct}%` }, cents == null && { opacity: 0.25 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 34, borderRadius: 17, backgroundColor: color.surface.sunken, overflow: 'hidden', justifyContent: 'center' },
  band: { position: 'absolute', top: 0, bottom: 0, backgroundColor: color.status.inTuneSoft },
  rule: { position: 'absolute', left: 12, right: 12, height: 1.5, backgroundColor: color.border.rule, opacity: 0.6 },
  needle: { position: 'absolute', top: 6, bottom: 6, width: 3, marginLeft: -1.5, borderRadius: 1.5, backgroundColor: color.brand[500] },
});
