import { MutableRefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { LevelSample, levelToBar } from '../../core';
import { color } from '../theme/tokens';

interface BowWaveProps {
  levels: MutableRefObject<LevelSample[]>;
  /** Changes whenever the wave should redraw. */
  frame: number;
  height?: number;
  bars?: number;
  windowSec?: number;
  testID: string;
}

/** Mirrored loudness bars over the last few seconds (newest on the right). */
export function BowWave({ levels, frame, height = 64, bars = 64, windowSec = 6, testID }: BowWaveProps) {
  void frame;
  const now = Date.now() / 1000;
  const data = levels.current;
  const heights: number[] = [];
  let j = 0;
  for (let b = 0; b < bars; b++) {
    const t = now - windowSec + ((b + 1) / bars) * windowSec;
    while (j < data.length - 1 && data[j + 1].atSec <= t) j++;
    const s = data[j];
    heights.push(s && Math.abs(s.atSec - t) < 0.15 ? levelToBar(s.levelDb) : 0);
  }
  return (
    <View style={[styles.wrap, { height }]} testID={testID}>
      <View style={styles.baseline} />
      <View style={styles.row}>
        {heights.map((h, i) => (
          <View key={i} style={[styles.bar, { height: Math.max(1, h * (height - 4)) }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { justifyContent: 'center' },
  baseline: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: color.border.rule, opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { width: 2, borderRadius: 1, backgroundColor: color.wave },
});
