import { Pressable, StyleSheet, Text } from 'react-native';
import { color, radius, type } from '../theme/tokens';

interface ChipProps {
  label: string;
  isSelected?: boolean;
  /** Header chips (Cello v, 440 hz v) are larger and show a caret. */
  variant?: 'option' | 'header';
  onPress?: () => void;
  testID: string;
}

export function Chip({ label, isSelected, variant = 'option', onPress, testID }: ChipProps) {
  const header = variant === 'header';
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!isSelected }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.chip,
        header && styles.header,
        isSelected && styles.selected,
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[header ? type.body : type.label, styles.text, isSelected && styles.selectedText]}>
        {label}
        {header ? '  v' : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { backgroundColor: color.surface.chip, borderRadius: radius.sm, paddingHorizontal: 16, paddingVertical: 4, alignItems: 'center' },
  header: { backgroundColor: color.surface.tint, paddingVertical: 8 },
  selected: { backgroundColor: color.brand[500] },
  text: { color: color.brand[500] },
  selectedText: { color: color.text.onBrand },
});
