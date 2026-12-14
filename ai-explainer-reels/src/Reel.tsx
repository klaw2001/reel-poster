import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Background, Sunburst} from './Background';
import {SCENES} from './scenes/Scenes';
import {C, FONT, LAYOUT, W} from './theme';
import type {Timeline, TimedLine} from './types';

const ACT_FADE = 18; // frames for the act colour crossfade
const SUNBURST = 22; // frames for the act-3 sunburst

export const Reel: React.FC<{timeline: Timeline}> = ({timeline}) => {
  const {fps} = useVideoConfig();
  const lines = timeline.lines;
  const startF = (l: TimedLine) => Math.round(l.start * fps);

  // act boundaries (frame where each act starts)
  const actStarts: {act: number; f: number}[] = [];
  lines.forEach((l, i) => {
    const act = l.props.act;
    if (i === 0 || lines[i - 1].props.act !== act) actStarts.push({act, f: i === 0 ? 0 : startF(l)});
  });
  const actAt = (frame: number) => {
    let cur = actStarts[0];
    let prev = actStarts[0];
    for (const s of actStarts) if (frame >= s.f) {
      prev = cur;
      cur = s;
    }
    const t = cur === prev ? 1 : interpolate(frame, [cur.f, cur.f + ACT_FADE], [0, 1], {extrapolateRight: 'clamp'});
    return {act: cur.act, prev: prev.act, t};
  };
  const act3 = actStarts.find((s) => s.act === 3);

  return (
    <AbsoluteFill style={{fontFamily: FONT}}>
      <Background actAt={actAt} />
      {lines.map((l, i) => {
        const from = i === 0 ? 0 : startF(l);
        const to = i === lines.length - 1 ? Math.round(timeline.audioDuration * fps) + 20 : startF(lines[i + 1]);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)} layout="none">
            <LineFrame line={l} dur={Math.max(1, to - from)} offset={from} prevTitle={i > 0 ? lines[i - 1].props.title : undefined} />
          </Sequence>
        );
      })}
      {act3 ? (
        <Sequence from={act3.f - 6} durationInFrames={SUNBURST} layout="none">
          <SunburstSeq />
        </Sequence>
      ) : null}
      <Audio src={staticFile(`audio/${timeline.audio}`)} />
    </AbsoluteFill>
  );
};

const SunburstSeq: React.FC = () => {
  const f = useCurrentFrame();
  return <Sunburst p={f / SUNBURST} />;
};

const LineFrame: React.FC<{line: TimedLine; dur: number; offset: number; prevTitle?: string}> = ({line, dur, offset, prevTitle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const Scene = SCENES[line.sceneType];
  const enter = spring({frame, fps, config: {damping: 14, stiffness: 170, mass: 0.7}});
  const sameTitle = prevTitle === line.props.title;
  const titleIn = sameTitle ? 1 : spring({frame, fps, config: {damping: 16, stiffness: 180}});
  // floating idle motion
  const float = Math.sin((frame + offset) / 22) * 6;
  // caption chunk on word timestamps (absolute seconds -> local frames)
  const now = (frame + offset) / fps;
  const chunk = [...line.chunks].reverse().find((c) => now >= c.start - 0.02) ?? line.chunks[0];
  const chunkIdx = line.chunks.indexOf(chunk);
  const chunkStartF = Math.round(chunk.start * fps) - offset;
  const chipIn = spring({frame: frame - Math.max(0, chunkStartF), fps, config: {damping: 15, stiffness: 220}});

  return (
    <AbsoluteFill>
      {/* top third: bold all-caps title */}
      <div
        style={{
          position: 'absolute',
          top: LAYOUT.titleY - 70,
          width: W,
          textAlign: 'center',
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: line.props.title.length > 16 ? 68 : 80,
          lineHeight: 1.05,
          letterSpacing: 2,
          color: line.props.act === 3 ? C.ink : C.white,
          textTransform: 'uppercase',
          textShadow: line.props.act === 3 ? '0 5px 0 rgba(255,255,255,0.45)' : '0 6px 0 rgba(0,0,0,0.18)',
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * -24}px)`,
          padding: '0 60px',
          boxSizing: 'border-box',
        }}
      >
        {line.props.title}
      </div>
      {/* middle: the card / object */}
      <div
        style={{
          position: 'absolute',
          top: LAYOUT.cardTop,
          height: LAYOUT.cardBottom - LAYOUT.cardTop,
          width: W,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: enter,
          transform: `translateY(${(1 - enter) * 50 + float}px) scale(${0.88 + 0.12 * enter})`,
        }}
      >
        {/* soft floor shadow */}
        <div style={{position: 'absolute', bottom: -30, width: 560, height: 60, borderRadius: '50%', background: 'rgba(0,0,0,0.16)', filter: 'blur(6px)'}} />
        <Scene p={line.props} dur={dur} />
      </div>
      {/* caption chip: exact spoken words, changes on word timestamps */}
      <div style={{position: 'absolute', top: LAYOUT.captionY - 40, width: W, display: 'flex', justifyContent: 'center'}}>
        <div
          key={chunkIdx}
          style={{
            maxWidth: 900,
            background: C.chip,
            color: C.white,
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: 46,
            lineHeight: 1.25,
            textAlign: 'center',
            padding: '14px 30px',
            borderRadius: 18,
            boxShadow: '0 10px 24px rgba(0,0,0,0.25)',
            opacity: chipIn,
            transform: `scale(${0.92 + 0.08 * chipIn})`,
          }}
        >
          {chunk.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
