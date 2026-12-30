import { StyleSheet, Text, View } from 'react-native';
import { color, radius, type } from '../theme/tokens';

/** Live score badge at the top of Challenge Mode (Figma: ScoreBadge). */
export function ScoreBadge({ score, testID }: { score: number | null; testID: string }) {
  return (
    <View style={styles.badge} testID={testID} accessibilityLabel={score == null ? 'Score not yet' : `Score ${score}`}>
      <Text style={[type.body, { color: color.text.onBrand }]}>Score</Text>
      <Text style={[type.numberLG, { color: color.text.onBrand, lineHeight: 56 }]}>{score ?? '–'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { width: 140, height: 76, borderRadius: radius.lg, backgroundColor: color.brand[500], alignItems: 'center', justifyContent: 'center', paddingTop: 2 },
});
