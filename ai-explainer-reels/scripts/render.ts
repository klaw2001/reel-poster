// npm run render -- --ep <episode> [--frames 0-90]
import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {ROOT, arg, epDir, readJson} from './lib';

const ep = arg('ep');
const dir = epDir(ep);
const timeline = readJson(path.join(dir, 'timeline.json'));
fs.mkdirSync(path.join(ROOT, 'public', 'audio'), {recursive: true});
fs.copyFileSync(path.join(dir, 'voice.final.mp3'), path.join(ROOT, 'public', 'audio', `${ep}.mp3`));

const stills = process.argv.includes('--stills');
const frames = process.argv.includes('--frames') ? arg('frames').split('-').map(Number) : null;

(async () => {
  const serveUrl = await bundle({entryPoint: path.join(ROOT, 'src', 'index.ts'), publicDir: path.join(ROOT, 'public')});
  const inputProps = {timeline};
  const composition = await selectComposition({serveUrl, id: 'Reel', inputProps});
  if (stills) {
    // one still per line (mid-line) for a quick visual check
    const sd = path.join(dir, 'stills');
    fs.mkdirSync(sd, {recursive: true});
    for (const [i, l] of timeline.lines.entries()) {
      const f = Math.round(((l.start + l.end) / 2) * composition.fps);
      await renderStill({serveUrl, composition, inputProps, frame: f, output: path.join(sd, `${String(i + 1).padStart(2, '0')}.jpg`), imageFormat: 'jpeg', jpegQuality: 80});
    }
    console.log(`✓ stills in ${sd}`);
    return;
  }
  const out = path.join(dir, `${ep}.mp4`);
  let last = -1;
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: 'h264',
    crf: 20,
    audioBitrate: '192k',
    outputLocation: out,
    concurrency: Number(process.env.REEL_CONCURRENCY ?? 4),
    frameRange: frames ? [frames[0], frames[1]] : undefined,
    onProgress: ({progress}) => {
      const p = Math.floor(progress * 10);
      if (p !== last) (last = p), console.log(`render ${p * 10}%`);
    },
  });
  console.log(`✓ ${out}`);
})();
