import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { KEYS, SCALE_NAMES, ScaleName } from '../../core';
import { color, radius, type } from '../theme/tokens';

interface KeyScaleSheetProps {
  visible: boolean;
  musicalKey: string;
  scale: ScaleName;
  onClose: () => void;
  onSubmit: (value: { musicalKey: string; scale: ScaleName }) => void;
}

/** Bottom sheet: every key and every scale. */
export function KeyScaleSheet({ visible, musicalKey, scale, onClose, onSubmit }: KeyScaleSheetProps) {
  const [k, setK] = useState(musicalKey);
  const [s, setS] = useState<ScaleName>(scale);
  useEffect(() => {
    if (visible) {
      setK(musicalKey);
      setS(scale);
    }
  }, [visible, musicalKey, scale]);
  const slug = (v: string) => v.toLowerCase().replace(/#/g, 'sharp').replace(/[^a-z0-9]+/g, '-');
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} testID="scale-sheet-backdrop">
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <ScrollView style={{ maxHeight: 520 }}>
            <Text style={[type.headline, styles.h]}>Key</Text>
            <View style={styles.grid}>
              {KEYS.map((key) => (
                <Pressable key={key} testID={`scale-sheet-key-${slug(key)}`} onPress={() => setK(key)} style={[styles.cell, { width: '15%' }, k === key && styles.on]}>
                  <Text style={[type.body, { color: k === key ? color.text.onBrand : color.brand[500] }]}>{key}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={[type.headline, styles.h, { marginTop: 16 }]}>Scale</Text>
            <View style={styles.grid}>
              {SCALE_NAMES.map((name) => (
                <Pressable key={name} testID={`scale-sheet-scale-${slug(name)}`} onPress={() => setS(name)} style={[styles.cell, { width: '48%' }, s === name && styles.on]}>
                  <Text style={[type.label, { color: s === name ? color.text.onBrand : color.brand[500] }]}>{name}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <Pressable
            testID="scale-sheet-done"
            onPress={() => {
              onSubmit({ musicalKey: k, scale: s });
              onClose();
            }}
            style={styles.done}
          >
            <Text style={[type.body, { color: color.text.onBrand }]}>Done</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,30,50,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: color.surface.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 32 },
  h: { color: color.text.ink, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { minHeight: 44, borderRadius: radius.sm, backgroundColor: color.surface.chip, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  on: { backgroundColor: color.brand[500] },
  done: { marginTop: 14, minHeight: 48, borderRadius: radius.md, backgroundColor: color.brand[500], alignItems: 'center', justifyContent: 'center' },
});
