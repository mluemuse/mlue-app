import { Pressable, StyleSheet, Text, View } from 'react-native';
import { color, type } from '../theme/tokens';

export type AppMode = 'practice' | 'challenge' | 'history';
const ITEMS: { mode: AppMode; label: string }[] = [
  { mode: 'practice', label: 'PRACTICE\nMODE' },
  { mode: 'challenge', label: 'CHALLENGE\nMODE' },
  { mode: 'history', label: 'SCORE\nHISTORY' },
];

/** Bottom mode switch (Figma: ModeSwitch). */
export function ModeSwitch({ mode, onChange, bottomInset }: { mode: AppMode; onChange: (m: AppMode) => void; bottomInset: number }) {
  return (
    <View style={[styles.wrap, { bottom: bottomInset + 10 }]}>
      <View style={styles.track} accessibilityRole="tablist">
        {ITEMS.map((it) => {
          const on = it.mode === mode;
          return (
            <Pressable
              key={it.mode}
              testID={`mode-switch-${it.mode}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(it.mode)}
              style={[styles.item, on && styles.on]}
            >
              <Text style={[type.caption, styles.text]}>{it.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  track: { flexDirection: 'row', width: '90%', maxWidth: 400, padding: 4, borderRadius: 30, backgroundColor: color.brand[300] },
  item: { flex: 1, minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: color.surface.sunken, borderWidth: 2, borderColor: color.surface.card },
  text: { color: color.brand[500], textAlign: 'center', lineHeight: 14 },
});
