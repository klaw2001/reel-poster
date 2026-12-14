import React from 'react';
import {Composition, staticFile} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Reel} from './Reel';
import {FPS, H, W, FONT} from './theme';
import type {Timeline} from './types';

for (const w of ['600', '700', '800', '900'] as const) {
  for (const subset of ['latin', 'latin-ext', 'devanagari']) {
    loadFont({family: FONT, url: staticFile(`fonts/poppins-${subset}-${w}-normal.woff2`), weight: w}).catch(() => undefined);
  }
}

const placeholder: Timeline = {
  episode: 'placeholder',
  audio: 'silence.mp3',
  audioDuration: 3,
  lines: [
    {text: 'Ye naya kya hai?', sceneType: 'title', props: {act: 1, title: 'PREVIEW', chips: ['A', 'B']}, start: 0, end: 3, chunks: [{text: 'Ye naya kya hai?', start: 0, end: 3}], words: []},
  ],
};

export const Root: React.FC = () => (
  <Composition
    id="Reel"
    component={Reel}
    width={W}
    height={H}
    fps={FPS}
    durationInFrames={90}
    defaultProps={{timeline: placeholder}}
    calculateMetadata={({props}) => ({durationInFrames: Math.ceil((props.timeline.audioDuration + 0.7) * FPS)})}
  />
);
