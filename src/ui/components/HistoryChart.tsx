import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import type { DayPoint } from '../../data/stats';
import { color, font, type } from '../theme/tokens';

/** Practice History: orange bars = minutes, lime line = average deviation (lower = more in tune). */
export function HistoryChart({ days, testID }: { days: DayPoint[]; testID: string }) {
  const [width, setWidth] = useState(0);
  const height = 150;
  const bottom = height - 18;
  const top = 6;
  const bw = width / Math.max(1, days.length);
  const maxMin = Math.max(20, ...days.map((d) => d.minutes));
  const maxC = Math.max(15, ...days.map((d) => d.averageAbsCents ?? 0));
  const pts = days.map((d, i) => (d.averageAbsCents == null ? null : [i * bw + bw / 2, top + 8 + (bottom - top - 16) * (1 - d.averageAbsCents / maxC)] as const));
  const label = (date: string) => {
    const [, m, d] = date.split('-').map(Number);
    return `${d}/${m}`;
  };
  return (
    <View testID={testID} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} accessibilityLabel="Practice minutes and average deviation for the last 14 days">
      {width > 0 && (
        <Svg width={width} height={height}>
          {days.map((d, i) => {
            const h = ((bottom - top) * d.minutes) / maxMin;
            return <Rect key={d.date} x={i * bw + bw * 0.22} y={bottom - h} width={bw * 0.56} height={Math.max(0, h)} fill={color.chart.bar} />;
          })}
          {days.map((d, i) =>
            width >= 330 || i % 2 === 0 ? (
              <SvgText key={`l${d.date}`} x={i * bw + bw / 2} y={height - 4} fontSize={8} fontFamily={font.sans} fill={color.text.ink} textAnchor="middle">
                {label(d.date)}
              </SvgText>
            ) : null,
          )}
          {/* the line breaks on days without a challenge */}
          {pts
            .reduce<(readonly [number, number])[][]>((segs, p) => {
              if (!p) segs.push([]);
              else segs[segs.length - 1].push(p);
              return segs;
            }, [[]])
            .filter((seg) => seg.length > 1)
            .map((seg, i) => (
              <Polyline key={`s${i}`} points={seg.map((p) => p.join(',')).join(' ')} fill="none" stroke={color.chart.line} strokeWidth={1.5} />
            ))}
          {pts.map((p, i) => (p ? <Circle key={`c${i}`} cx={p[0]} cy={p[1]} r={2.6} fill={color.chart.line} /> : null))}
        </Svg>
      )}
      <View style={styles.legend}>
        <View style={styles.legendRow}>
          <View style={[styles.swatch, { backgroundColor: color.chart.bar }]} />
          <Text style={[type.micro, { color: color.text.ink }]}>Practice minutes</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.swatch, { backgroundColor: color.chart.line }]} />
          <Text style={[type.micro, { color: color.text.ink }]}>Avg. deviation (¢) — lower line = more in tune</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { marginTop: 6, gap: 2 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  swatch: { width: 26, height: 5 },
});
