import { useRef } from 'react';
import { AccessibilityActionEvent, PanResponder, StyleSheet, View } from 'react-native';
import { color } from '../theme/tokens';

interface TempoKnobProps {
  bpm: number;
  /** Called continuously while turning. */
  onChange: (bpm: number) => void;
  size?: number;
  testID: string;
}

const DEG_PER_BPM = 6;

/** Rotary BPM knob: drag around the dial, 6° = 1 BPM. No shadow (Figma Page 4). */
export function TempoKnob({ bpm, onChange, size = 96, testID }: TempoKnobProps) {
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const center = useRef({ x: 0, y: 0 });
  const lastAngle = useRef<number | null>(null);
  const acc = useRef(0);
  const current = useRef(bpm);
  current.current = bpm;

  const angleOf = (x: number, y: number) => (Math.atan2(y - center.current.y, x - center.current.x) * 180) / Math.PI;

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        // locationX/Y are relative to the knob face (the dot ignores touches), so the centre in page
        // coordinates is the touch point minus that offset plus half the size.
        const { pageX, pageY, locationX, locationY } = e.nativeEvent;
        center.current = { x: pageX - locationX + sizeRef.current / 2, y: pageY - locationY + sizeRef.current / 2 };
        lastAngle.current = angleOf(pageX, pageY);
      },
      onPanResponderMove: (e) => {
        if (lastAngle.current == null) return;
        const a = angleOf(e.nativeEvent.pageX, e.nativeEvent.pageY);
        let d = a - lastAngle.current;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        lastAngle.current = a;
        acc.current += d;
        const steps = Math.trunc(acc.current / DEG_PER_BPM);
        if (steps !== 0) {
          acc.current -= steps * DEG_PER_BPM;
          const next = Math.min(300, Math.max(20, current.current + steps));
          current.current = next;
          onChange(next);
        }
      },
      onPanResponderRelease: () => {
        lastAngle.current = null;
        acc.current = 0;
      },
    }),
  ).current;

  // The dot follows the BPM so it also moves after Tap or the tempo picker.
  const dotAngle = ((135 + (bpm - 120) * DEG_PER_BPM) * Math.PI) / 180;
  const r = size / 2 - 14;
  const dot = 20;
  const handleAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'increment') onChange(Math.min(300, bpm + 1));
    if (e.nativeEvent.actionName === 'decrement') onChange(Math.max(20, bpm - 1));
  };

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Tempo"
      accessibilityValue={{ min: 20, max: 300, now: bpm, text: `${bpm} BPM` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAction}
      style={[styles.face, { width: size, height: size, borderRadius: size / 2 }]}
      {...responder.panHandlers}
    >
      <View
        pointerEvents="none"
        style={[
          styles.dot,
          { width: dot, height: dot, borderRadius: dot / 2, left: size / 2 + Math.cos(dotAngle) * r - dot / 2, top: size / 2 + Math.sin(dotAngle) * r - dot / 2 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  face: { backgroundColor: color.knob.face },
  dot: { position: 'absolute', backgroundColor: color.knob.dot },
});
