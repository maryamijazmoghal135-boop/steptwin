import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg';
import { C } from './theme';

type Bar = { label: string; value: number; goal: number; highlight?: boolean };

export function BarChart({ data, width, height = 150, showLabels = true }: { data: Bar[]; width: number; height?: number; showLabels?: boolean }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.value, d.goal)));
  const gap = data.length > 14 ? 3 : 10;
  const barW = (width - gap * (data.length - 1)) / data.length;
  const goal = data.find((d) => d.goal > 0)?.goal ?? 0;
  const goalY = height - (goal / max) * height;
  return (
    <View>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="barHit" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.mint} />
            <Stop offset="1" stopColor={C.cyan} />
          </LinearGradient>
          <LinearGradient id="barMiss" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.orange} />
            <Stop offset="1" stopColor="#FF6B8B" />
          </LinearGradient>
        </Defs>
        {data.map((d, i) => {
          const h = Math.max(d.value > 0 ? 4 : 2, (d.value / max) * height);
          const isHit = d.goal > 0 && d.value >= d.goal;
          return (
            <Rect
              key={i}
              x={i * (barW + gap)}
              y={height - h}
              width={barW}
              height={h}
              rx={Math.min(6, barW / 2)}
              fill={d.value === 0 ? C.card2 : isHit ? 'url(#barHit)' : 'url(#barMiss)'}
              opacity={d.highlight === false ? 0.55 : 1}
            />
          );
        })}
        {goal > 0 && <Line x1={0} x2={width} y1={goalY} y2={goalY} stroke={C.sub} strokeDasharray="4 5" strokeWidth={1} opacity={0.6} />}
      </Svg>
      {showLabels && (
        <View style={[styles.labels, { width }]}>
          {data.map((d, i) => (
            <Text key={i} style={[styles.label, { width: barW, marginRight: i < data.length - 1 ? gap : 0 }, d.highlight && { color: C.text }]}>
              {d.label}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', marginTop: 6 },
  label: { color: C.dim, fontSize: 11, textAlign: 'center' },
});
