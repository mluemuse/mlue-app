import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { color, radius, type } from '../theme/tokens';

interface PickerSheetProps<T extends string | number> {
  visible: boolean;
  title: string;
  options: { value: T; label: string }[];
  selected: T;
  onClose: () => void;
  onSubmit: (value: T) => void;
  testID: string;
  /** Columns in the grid (default 3). */
  columns?: number;
}

/** Bottom sheet with a grid of choices. */
export function PickerSheet<T extends string | number>({ visible, title, options, selected, onClose, onSubmit, testID, columns = 3 }: PickerSheetProps<T>) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} testID={`${testID}-backdrop`}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <Text style={[type.headline, { color: color.text.ink, marginBottom: 12 }]}>{title}</Text>
          <ScrollView style={{ maxHeight: 360 }}>
            <View style={styles.grid}>
              {options.map((o) => {
                const on = o.value === selected;
                return (
                  <Pressable
                    key={String(o.value)}
                    testID={`${testID}-option-${String(o.value).toLowerCase().replace(/\s+/g, '-')}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => {
                      onSubmit(o.value);
                      onClose();
                    }}
                    style={[styles.cell, { width: `${100 / columns - 2}%` }, on && styles.cellOn]}
                  >
                    <Text style={[type.body, { color: on ? color.text.onBrand : color.brand[500] }]}>{o.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,30,50,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: color.surface.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 36 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { minHeight: 44, borderRadius: radius.sm, backgroundColor: color.surface.chip, alignItems: 'center', justifyContent: 'center' },
  cellOn: { backgroundColor: color.brand[500] },
});
