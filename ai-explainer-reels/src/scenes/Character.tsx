import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C} from '../theme';

// Recurring flat cartoon cast. Reuse across every episode:
//  a = "Asha"  (long hair, purple top)   b = "Kabir" (short hair, blue jacket)   c = "Meera" (bun, green top)
export type Who = 'a' | 'b' | 'c';
const CAST: Record<Who, {top: string; topShade: string; skin: string; hair: 'long' | 'short' | 'bun'}> = {
  a: {top: '#9A62B8', topShade: '#7E4D99', skin: '#C98E6B', hair: 'long'},
  b: {top: '#3E63A8', topShade: '#2F4E88', skin: '#B9805E', hair: 'short'},
  c: {top: '#2E9E7E', topShade: '#22806A', skin: '#8E5B3E', hair: 'bun'},
};

export const Person: React.FC<{who: Who; size?: number; blink?: boolean}> = ({who, size = 300, blink = true}) => {
  const f = useCurrentFrame();
  const p = CAST[who];
  const eyesClosed = blink && f % 96 > 90;
  const bob = Math.sin(f / 18) * 2;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{overflow: 'visible'}}>
      <g transform={`translate(0 ${bob})`}>
        {p.hair === 'long' && <path d="M52 86 C48 40 152 40 148 86 L152 150 L48 150 Z" fill={C.hair} />}
        {/* body */}
        <path d="M40 200 C40 150 70 136 100 136 C130 136 160 150 160 200 Z" fill={p.top} />
        <path d="M100 136 C88 136 80 140 78 150 L100 168 L122 150 C120 140 112 136 100 136 Z" fill={p.topShade} />
        <rect x="90" y="118" width="20" height="24" rx="8" fill={p.skin} />
        {/* head */}
        <ellipse cx="100" cy="88" rx="38" ry="42" fill={p.skin} />
        <ellipse cx="62" cy="92" rx="7" ry="10" fill={p.skin} />
        <ellipse cx="138" cy="92" rx="7" ry="10" fill={p.skin} />
        {/* hair */}
        {p.hair === 'long' && <path d="M60 80 C60 44 140 40 142 80 C128 66 96 60 70 74 Z" fill={C.hair} />}
        {p.hair === 'short' && <path d="M60 82 C58 44 142 40 140 80 C132 64 104 58 84 66 C74 70 66 76 60 82 Z" fill={C.hair} />}
        {p.hair === 'bun' && (
          <>
            <circle cx="100" cy="40" r="16" fill={C.hair} />
            <path d="M60 82 C60 46 140 44 140 82 C126 64 76 62 60 82 Z" fill={C.hair} />
          </>
        )}
        {/* face */}
        {eyesClosed ? (
          <>
            <path d="M80 92 h12" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
            <path d="M108 92 h12" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="86" cy="92" r="5.5" fill={C.ink} />
            <circle cx="114" cy="92" r="5.5" fill={C.ink} />
            <circle cx="87.5" cy="90.5" r="1.6" fill="#fff" />
            <circle cx="115.5" cy="90.5" r="1.6" fill="#fff" />
          </>
        )}
        <path d="M78 80 q8 -5 16 0" stroke={C.hair} strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M106 80 q8 -5 16 0" stroke={C.hair} strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M90 108 q10 8 20 0" stroke="#8A4B3A" strokeWidth={4} fill="none" strokeLinecap="round" />
        <circle cx="76" cy="104" r="6" fill="#E59A8A" opacity={0.45} />
        <circle cx="124" cy="104" r="6" fill="#E59A8A" opacity={0.45} />
      </g>
    </svg>
  );
};

/** Desk + window scene with one character and an optional held prop. */
export const DeskScene: React.FC<{who: Who; hold?: string; accentColor?: string}> = ({who, hold, accentColor = C.purple}) => {
  const f = useCurrentFrame();
  return (
    <div style={{position: 'relative', width: 900, height: 620}}>
      {/* window */}
      <div
        style={{
          position: 'absolute',
          left: 90,
          top: 0,
          width: 720,
          height: 420,
          borderRadius: 18,
          background: 'linear-gradient(180deg,#BFD9E8,#93BCD3)',
          border: '14px solid #F3E6DA',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              bottom: 0,
              left: i * 105 - 10,
              width: 80,
              height: 140 + ((i * 53) % 120),
              background: i % 2 ? '#7FA6BF' : '#6E95AF',
              borderRadius: '6px 6px 0 0',
            }}
          />
        ))}
        <div style={{position: 'absolute', left: '50%', top: 0, bottom: 0, width: 12, background: '#F3E6DA'}} />
        <div
          style={{
            position: 'absolute',
            left: -200 + ((f * 2) % 1100),
            top: 0,
            width: 90,
            height: 500,
            background: 'rgba(255,255,255,0.18)',
            transform: 'rotate(20deg)',
          }}
        />
      </div>
      {/* desk */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, height: 40, background: '#E9C9A9', borderRadius: 10}} />
      <div style={{position: 'absolute', left: 30, right: 30, top: 510, height: 110, background: '#C99E7E', borderRadius: '0 0 16px 16px'}} />
      {/* plant */}
      <div style={{position: 'absolute', right: 40, top: 380}}>
        <svg width="110" height="100" viewBox="0 0 110 100">
          <path d="M30 60 h50 l-8 40 h-34 z" fill="#D9776A" />
          <path d="M55 60 C40 20 15 30 12 22 C30 18 50 30 55 60 C60 20 85 10 98 20 C80 26 66 34 55 60" fill="#5BB08F" />
        </svg>
      </div>
      {/* person */}
      <div style={{position: 'absolute', left: 150, top: 175}}>
        <Person who={who} size={330} />
      </div>
      {/* held prop */}
      {hold === 'notepad' && (
        <div
          style={{
            position: 'absolute',
            left: 470,
            top: 230,
            width: 230,
            height: 290,
            background: C.cream,
            borderRadius: 16,
            transform: 'rotate(-6deg)',
            boxShadow: '0 14px 30px rgba(0,0,0,0.25)',
            padding: 26,
            boxSizing: 'border-box',
          }}
        >
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const w = Math.max(0, Math.min(1, (f - 6 - i * 8) / 10));
            return (
              <div
                key={i}
                style={{height: 10, borderRadius: 5, margin: '14px 0', background: i % 3 === 0 ? accentColor : '#B9A8B8', width: `${(i === 5 ? 50 : 90) * w}%`}}
              />
            );
          })}
        </div>
      )}
      {hold === 'headset' && (
        <div style={{position: 'absolute', left: 470, top: 250}}>
          <svg width="230" height="230" viewBox="0 0 100 100">
            <path d="M20 55 C20 20 80 20 80 55" stroke={C.ink} strokeWidth={7} fill="none" strokeLinecap="round" />
            <rect x="12" y="50" width="18" height="28" rx="8" fill={accentColor} />
            <rect x="70" y="50" width="18" height="28" rx="8" fill={accentColor} />
            <path d="M79 76 C79 90 60 92 52 90" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
            <circle cx="50" cy="90" r="6" fill={C.ink} />
          </svg>
        </div>
      )}
      {hold === 'phone' && (
        <div
          style={{
            position: 'absolute',
            left: 500,
            top: 240,
            width: 160,
            height: 280,
            background: C.navy,
            borderRadius: 28,
            padding: 12,
            boxSizing: 'border-box',
            transform: 'rotate(8deg)',
          }}
        >
          <div style={{width: '100%', height: '100%', background: C.cream, borderRadius: 18}} />
        </div>
      )}
    </div>
  );
};
