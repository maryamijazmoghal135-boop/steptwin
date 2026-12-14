import React from 'react';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** A drawn stand-in "twin" for friends (and anyone who hides their photo). */
export function Silhouette({ level, color, size = 120 }: { level: number; color: string; size?: number }) {
  const w = size * 0.6;
  const h = size;
  const cx = w / 2;
  const grow = 1 + level * 0.8;
  const bodyW = w * 0.22 * grow;
  const hipW = w * 0.19 * grow;
  const head = w * 0.13 * (1 + level * 0.25);
  const id = `g${color.replace('#', '')}`;
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="1" />
          <Stop offset="1" stopColor={color} stopOpacity="0.55" />
        </LinearGradient>
      </Defs>
      <Circle cx={cx} cy={h * 0.12} r={head} fill={`url(#${id})`} />
      {/* arms */}
      <Path
        d={`M ${cx - bodyW * 0.9} ${h * 0.3} Q ${cx - bodyW * 1.35} ${h * 0.45} ${cx - bodyW * 1.15} ${h * 0.56}`}
        stroke={color}
        strokeWidth={w * 0.07}
        strokeLinecap="round"
        fill="none"
        opacity={0.85}
      />
      <Path
        d={`M ${cx + bodyW * 0.9} ${h * 0.3} Q ${cx + bodyW * 1.35} ${h * 0.45} ${cx + bodyW * 1.15} ${h * 0.56}`}
        stroke={color}
        strokeWidth={w * 0.07}
        strokeLinecap="round"
        fill="none"
        opacity={0.85}
      />
      <Ellipse cx={cx} cy={h * 0.4} rx={bodyW} ry={h * 0.17} fill={`url(#${id})`} />
      <Ellipse cx={cx} cy={h * 0.55} rx={hipW} ry={h * 0.09} fill={`url(#${id})`} />
      <Rect x={cx - hipW * 0.85} y={h * 0.58} width={w * 0.1 * (1 + level * 0.4)} height={h * 0.36} rx={w * 0.05} fill={color} opacity={0.8} />
      <Rect x={cx + hipW * 0.85 - w * 0.1 * (1 + level * 0.4)} y={h * 0.58} width={w * 0.1 * (1 + level * 0.4)} height={h * 0.36} rx={w * 0.05} fill={color} opacity={0.8} />
    </Svg>
  );
}
