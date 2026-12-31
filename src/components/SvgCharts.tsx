import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Polyline, Rect, Text as SvgText } from 'react-native-svg';

export const SparklineSvg: React.FC<{ points: number[]; width?: number; height?: number }> = ({
  points,
  width = 240,
  height = 46,
}) => {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = Math.max(1, max - min);
  const coords = points
    .map((v, i) => {
      const x = (i / Math.max(1, points.length - 1)) * (width - 12) + 6;
      const y = height - 8 - ((v - min) / span) * (height - 16);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <Svg width={width} height={height}>
      <Polyline points={coords} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};

export const BarOrLineChartSvg: React.FC<{
  mode: 'bar' | 'line';
  income: number;
  expense: number;
  width?: number;
  height?: number;
}> = ({ mode, income, expense, width = 310, height = 136 }) => {
  const labels = ['W1', 'W2', 'W3', 'W4'];
  const incVals = [income * 0.25, income * 0.2, income * 0.15, income * 0.4];
  const expVals = [expense * 0.22, expense * 0.3, expense * 0.18, expense * 0.3];
  const max = Math.max(...incVals, ...expVals, 100);

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={width} height={height}>
        {mode === 'bar'
          ? labels.map((lb, i) => {
              const xBase = 24 + i * 74;
              const hInc = Math.max(4, (incVals[i] / max) * 92);
              const hExp = Math.max(4, (expVals[i] / max) * 92);
              return (
                <React.Fragment key={lb}>
                  <Rect x={xBase} y={108 - hInc} width={20} height={hInc} rx={6} fill="#0F7653" />
                  <Rect x={xBase + 24} y={108 - hExp} width={20} height={hExp} rx={6} fill="#F43F5E" />
                  <SvgText x={xBase + 22} y={128} fontSize={11} fill="#64748B" textAnchor="middle">
                    {lb}
                  </SvgText>
                </React.Fragment>
              );
            })
          : (() => {
              const toPts = (arr: number[]) =>
                arr
                  .map((v, i) => `${(34 + i * 80).toFixed(1)},${(108 - (v / max) * 92).toFixed(1)}`)
                  .join(' ');
              return (
                <>
                  <Polyline points={toPts(incVals)} fill="none" stroke="#0F7653" strokeWidth={3} strokeLinecap="round" />
                  <Polyline points={toPts(expVals)} fill="none" stroke="#F43F5E" strokeWidth={3} strokeLinecap="round" />
                  {labels.map((lb, i) => (
                    <SvgText key={lb} x={34 + i * 80} y={128} fontSize={11} fill="#64748B" textAnchor="middle">
                      {lb}
                    </SvgText>
                  ))}
                </>
              );
            })()}
      </Svg>
    </View>
  );
};

export const DonutSvg: React.FC<{
  slices: { pct: number; color: string }[];
  size?: number;
}> = ({ slices, size = 128 }) => {
  const stroke = 16;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="#E2E8F0" strokeWidth={stroke} fill="none" />
      {slices.map((s, idx) => {
        const dash = (Math.max(0, s.pct) / 100) * circ;
        const curOffset = offset;
        offset += dash;
        return (
          <Circle
            key={idx}
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={s.color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${dash} ${circ - dash}`}
            strokeDashoffset={-curOffset}
            rotation={-90}
            origin={`${size / 2}, ${size / 2}`}
          />
        );
      })}
    </Svg>
  );
};
