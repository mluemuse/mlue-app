import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, type } from '../theme/tokens';

interface RoundButtonProps {
  kind: 'tap' | 'play' | 'stop';
  onPress: () => void;
  testID: string;
}

/** 34pt circle drawn at 44pt touch size (WCAG). */
export function RoundButton({ kind, onPress, testID }: RoundButtonProps) {
  const solid = kind !== 'tap';
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={kind === 'tap' ? 'Tap tempo' : kind === 'play' ? 'Play' : 'Stop'}
      hitSlop={5}
      style={({ pressed }) => [styles.circle, solid ? styles.solid : styles.tap, pressed && { transform: [{ scale: 0.94 }] }]}
    >
      {kind === 'tap' && <Text style={[type.caption, styles.tapText]}>Tap</Text>}
      {kind === 'play' && <View style={styles.triangle} />}
      {kind === 'stop' && (
        <View style={styles.pause}>
          <View style={styles.bar} />
          <View style={styles.bar} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tap: { backgroundColor: color.brand[100] },
  solid: { backgroundColor: color.brand[500] },
  tapText: { color: color.brand[600], fontSize: 10 },
  triangle: {
    marginLeft: 3,
    width: 0,
    height: 0,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderLeftWidth: 12,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: color.text.onBrand,
  },
  pause: { flexDirection: 'row', gap: 4 },
  bar: { width: 4, height: 14, borderRadius: 1, backgroundColor: color.text.onBrand },
});
