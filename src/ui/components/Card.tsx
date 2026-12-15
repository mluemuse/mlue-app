import { ReactNode } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { color, radius, space, type } from '../theme/tokens';

interface CardProps {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  style?: ViewStyle;
  testID?: string;
}

export function Card({ title, right, children, style, testID }: CardProps) {
  return (
    <View style={[styles.card, style]} testID={testID}>
      {(title || right) && (
        <View style={styles.head}>
          {title ? <Text style={styles.title}>{title}</Text> : <View />}
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.surface.card, borderRadius: radius.md, padding: space[5] - 4, marginBottom: 6 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 28 },
  title: { ...type.title, color: color.text.ink },
});
