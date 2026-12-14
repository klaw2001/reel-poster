import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {C, FONT, accent} from '../theme';

/** 0 -> 1 entrance spring, starting `delay` frames into the scene. */
export const useEnter = (delay = 0, damping = 14) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping, stiffness: 160, mass: 0.7}});
};

/** Linear 0 -> 1 progress between two frames. */
export const useProgress = (from: number, to: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
};

export const Card: React.FC<{
  children: React.ReactNode;
  width?: number;
  fill?: string;
  border?: string;
  padding?: number;
  style?: React.CSSProperties;
  tilt?: number;
}> = ({children, width = 640, fill = C.cream, border, padding = 36, style, tilt = 0}) => (
  <div
    style={{
      width,
      background: fill,
      borderRadius: 30,
      padding,
      boxSizing: 'border-box',
      boxShadow: '0 18px 0 rgba(0,0,0,0.10), 0 28px 60px rgba(20,10,40,0.28)',
      border: border ? `4px solid ${border}` : undefined,
      transform: `rotate(${tilt}deg)`,
      fontFamily: FONT,
      color: C.ink,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Kicker: React.FC<{children: React.ReactNode; color?: string; dot?: boolean}> = ({
  children,
  color = C.inkSoft,
  dot,
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      fontSize: 26,
      fontWeight: 700,
      letterSpacing: 1.5,
      color,
      textTransform: 'uppercase',
    }}
  >
    {dot ? <span style={{width: 20, height: 20, borderRadius: 10, background: C.red, display: 'inline-block'}} /> : null}
    {children}
  </div>
);

export const Dashed: React.FC = () => (
  <div style={{borderTop: `3px dashed ${C.creamDeep}`, margin: '18px 0'}} />
);

export const Pill: React.FC<{children: React.ReactNode; color?: string; bg?: string; size?: number}> = ({
  children,
  color = C.ink,
  bg = C.amberSoft,
  size = 26,
}) => (
  <span
    style={{
      display: 'inline-block',
      padding: '8px 20px',
      borderRadius: 14,
      background: bg,
      color,
      fontSize: size,
      fontWeight: 800,
      letterSpacing: 1,
      fontFamily: FONT,
    }}
  >
    {children}
  </span>
);

export const Badge: React.FC<{label: string; a?: string}> = ({label, a}) => {
  const ac = accent(a);
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 24px',
        background: C.white,
        borderRadius: 14,
        fontSize: 26,
        fontWeight: 700,
        color: C.ink,
        fontFamily: FONT,
        boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
      }}
    >
      <span style={{color: ac.main, fontSize: 28}}>✦</span>
      {label}
    </div>
  );
};

export const Check: React.FC<{on: number; color?: string; size?: number}> = ({on, color = C.purple, size = 44}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 10,
      border: `4px solid ${on > 0.5 ? color : '#CFC6D8'}`,
      background: on > 0.5 ? color : C.white,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxSizing: 'border-box',
    }}
  >
    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24">
      <path
        d="M4 12.5 L10 18 L20 6"
        fill="none"
        stroke="#fff"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={30}
        strokeDashoffset={30 * (1 - on)}
      />
    </svg>
  </div>
);
