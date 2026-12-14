import React from 'react';
import {AbsoluteFill, interpolate, interpolateColors, useCurrentFrame} from 'remotion';
import {ACT_BG, H, W} from './theme';

/** Vertical gradient + faint perspective grid floor + drifting light streaks.
 *  Colour crossfades between acts over ~0.6 s at each act boundary. */
export const Background: React.FC<{actAt: (frame: number) => {act: number; prev: number; t: number}}> = ({actAt}) => {
  const frame = useCurrentFrame();
  const {act, prev, t} = actAt(frame);
  const cols = [0, 1, 2].map((i) => interpolateColors(t, [0, 1], [ACT_BG[prev][i], ACT_BG[act][i]]));
  const gridColor = act === 3 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.10)';
  const horizon = 1080;
  const vLines = Array.from({length: 21}, (_, i) => i - 10);
  const hLines = Array.from({length: 12}, (_, i) => i);
  const scroll = (frame * 0.6) % 1;
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${cols[0]} 0%, ${cols[1]} 45%, ${cols[2]} 100%)`}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {vLines.map((i) => (
          <line key={`v${i}`} x1={W / 2 + i * 40} y1={horizon} x2={W / 2 + i * 260} y2={H} stroke={gridColor} strokeWidth={2} />
        ))}
        {hLines.map((i) => {
          const k = (i + scroll) / hLines.length;
          const y = horizon + (H - horizon) * k * k;
          return <line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} stroke={gridColor} strokeWidth={2} />;
        })}
        {Array.from({length: 14}, (_, i) => {
          const y = 80 + ((i * 137) % 1700);
          const len = 60 + ((i * 53) % 120);
          const speed = 0.6 + (i % 4) * 0.35;
          const x = ((i * 211 + frame * speed * 2) % (W + 300)) - 150;
          return <rect key={`s${i}`} x={x} y={y} width={len} height={4} rx={2} fill="rgba(255,255,255,0.10)" />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Sunburst rays used as the transition into Act 3. `p` goes 0 -> 1 over the transition. */
export const Sunburst: React.FC<{p: number}> = ({p}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(p, [0, 0.15, 0.7, 1], [0, 1, 1, 0]);
  const rays = 28;
  return (
    <AbsoluteFill style={{opacity}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <g transform={`translate(${W / 2} 760) rotate(${frame * 1.5}) scale(${0.6 + p * 1.2})`}>
          {Array.from({length: rays}, (_, i) => {
            const a0 = (i / rays) * Math.PI * 2;
            const a1 = ((i + 0.5) / rays) * Math.PI * 2;
            const R = 2400;
            return <path key={i} d={`M0 0 L${Math.cos(a0) * R} ${Math.sin(a0) * R} L${Math.cos(a1) * R} ${Math.sin(a1) * R} Z`} fill={i % 2 ? '#7FD6E2' : '#1E3E4E'} />;
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
