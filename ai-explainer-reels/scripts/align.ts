// npm run align -- --ep <episode>
// voice.mp3 + words.json (ElevenLabs Scribe word timestamps) + script.json  ->  timeline.json
// 1) If the voice runs over 99 s, speed it up (ffmpeg atempo, pitch kept) and scale timestamps;
//    normalise loudness to -14 LUFS (Instagram level).
// 2) Align transcript words to script words (edit-distance DP), so every line and caption chunk
//    starts exactly on a spoken word.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type {Chunk, Line, Timeline, TimedLine, Word} from '../src/types';
import {arg, die, epDir, readJson, writeJson} from './lib';

const MAX_SEC = Number(process.env.REEL_MAX_SEC ?? 99);
const ep = arg('ep');
const dir = epDir(ep);
const script = readJson(path.join(dir, 'script.json'));
const wj = readJson(path.join(dir, 'words.json'));
const src = path.join(dir, 'voice.mp3');
if (!fs.existsSync(src)) die('voice.mp3 missing');

const probe = (f: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
const rawDur = probe(src);
const tempo = rawDur > MAX_SEC ? Math.min(1.12, rawDur / MAX_SEC) : 1;
const out = path.join(dir, 'voice.final.mp3');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-filter:a', `atempo=${tempo.toFixed(4)},loudnorm=I=-14:TP=-1.5:LRA=11`, '-ar', '48000', '-b:a', '192k', out]);
const dur = probe(out);
console.log(`voice ${rawDur.toFixed(2)} s -> ${dur.toFixed(2)} s (tempo ${tempo.toFixed(3)})`);

// Scribe may write spoken numbers as digits ("2.2%", "1"); the script spells them in English.
// Expand digit tokens into English words, sharing the token's time span, so they align 1:1.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const intWords = (n: number): string[] => {
  if (n < 20) return [ONES[n]];
  if (n < 100) return [TENS[Math.floor(n / 10)], ...(n % 10 ? [ONES[n % 10]] : [])];
  if (n < 1000) return [ONES[Math.floor(n / 100)], 'hundred', ...(n % 100 ? intWords(n % 100) : [])];
  if (n < 1_000_000) return [...intWords(Math.floor(n / 1000)), 'thousand', ...(n % 1000 ? intWords(n % 1000) : [])];
  return String(n).split('').map((d) => ONES[+d]);
};
const spell = (tok: string): string[] => {
  const m = tok.match(/^([^\d]*?)(\d[\d,]*(?:\.\d+)?)(%?)([^\d]*)$/);
  if (!m) return [tok];
  const [, pre, num, pct, post] = m;
  const [int, dec] = num.replace(/,/g, '').split('.');
  const out = [...(pre.replace(/[-]/g, '') ? [pre.replace(/[-]/g, '')] : []), ...(int.length > 4 ? int.split('').map((d) => ONES[+d]) : intWords(+int))];
  if (dec) out.push('point', ...dec.split('').map((d) => ONES[+d]));
  if (pct) out.push('percent');
  if (post) out[out.length - 1] += post;
  return out;
};
const tw: Word[] = (wj.words as Word[])
  .filter((w: any) => !w.type || w.type === 'word')
  .flatMap((w) => {
    const parts = spell(w.text);
    const span = (w.end - w.start) / parts.length;
    return parts.map((text, k) => ({text, start: (w.start + k * span) / tempo, end: (w.start + (k + 1) * span) / tempo}));
  });

// --- normalisation (handles Devanagari output by crude transliteration) ---
const DEV: Record<string, string> = {अ:'a',आ:'aa',इ:'i',ई:'ee',उ:'u',ऊ:'oo',ए:'e',ऐ:'ai',ओ:'o',औ:'au',क:'k',ख:'kh',ग:'g',घ:'gh',च:'ch',छ:'chh',ज:'j',झ:'jh',ट:'t',ठ:'th',ड:'d',ढ:'dh',ण:'n',त:'t',थ:'th',द:'d',ध:'dh',न:'n',प:'p',फ:'ph',ब:'b',भ:'bh',म:'m',य:'y',र:'r',ल:'l',व:'v',श:'sh',ष:'sh',स:'s',ह:'h','ा':'aa','ि':'i','ी':'ee','ु':'u','ू':'oo','े':'e','ै':'ai','ो':'o','ौ':'au','ं':'n','ँ':'n','़':'','्':''};
const norm = (s: string) =>
  [...s.toLowerCase()].map((ch) => DEV[ch] ?? ch).join('').replace(/[^a-z0-9]/g, '')
    .replace(/(.)\1+/g, '$1').replace(/[aeiou]/g, (m, o) => (o === 0 ? m : ''));
const lev = (a: string, b: string) => {
  const d = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const sim = (a: string, b: string) => {
  const x = norm(a), y = norm(b);
  if (!x && !y) return 1;
  return 1 - lev(x, y) / Math.max(x.length, y.length, 1);
};

// script tokens
const lines: Line[] = script.lines;
const toks: {line: number; text: string}[] = [];
lines.forEach((l, li) => l.text.trim().split(/\s+/).forEach((t) => toks.push({line: li, text: t})));

// Needleman–Wunsch alignment
const n = toks.length, m = tw.length, GAP = -0.6;
const S = Array.from({length: n + 1}, () => new Float64Array(m + 1));
const B = Array.from({length: n + 1}, () => new Uint8Array(m + 1));
for (let i = 1; i <= n; i++) (S[i][0] = i * GAP), (B[i][0] = 1);
for (let j = 1; j <= m; j++) (S[0][j] = j * GAP), (B[0][j] = 2);
for (let i = 1; i <= n; i++)
  for (let j = 1; j <= m; j++) {
    const diag = S[i - 1][j - 1] + (sim(toks[i - 1].text, tw[j - 1].text) * 2 - 1);
    const up = S[i - 1][j] + GAP, left = S[i][j - 1] + GAP;
    if (diag >= up && diag >= left) (S[i][j] = diag), (B[i][j] = 0);
    else if (up >= left) (S[i][j] = up), (B[i][j] = 1);
    else (S[i][j] = left), (B[i][j] = 2);
  }
const timeOf: (Word | null)[] = Array(n).fill(null);
for (let i = n, j = m; i > 0 || j > 0; ) {
  if (i > 0 && j > 0 && B[i][j] === 0) (timeOf[i - 1] = tw[j - 1]), i--, j--;
  else if (i > 0 && (j === 0 || B[i][j] === 1)) i--;
  else j--;
}
// interpolate unmatched tokens
let matched = 0;
for (let i = 0; i < n; i++) {
  if (timeOf[i]) { matched++; continue; }
  let a = i - 1; while (a >= 0 && !timeOf[a]) a--;
  let b = i + 1; while (b < n && !timeOf[b]) b++;
  const t0 = a >= 0 ? timeOf[a]!.end : 0, t1 = b < n ? timeOf[b]!.start : dur;
  const k = (i - a) / (b - a);
  const t = t0 + (t1 - t0) * k;
  timeOf[i] = {text: toks[i].text, start: t, end: t};
}
console.log(`aligned ${matched}/${n} script words to the transcript`);
if (matched / n < 0.6) die('alignment too weak (<60%); check words.json belongs to this voice.mp3');

// lines + caption chunks (new caption at commas/full stops, max 5 words, ≤ ~2.5 s each)
const timed: TimedLine[] = lines.map((l, li) => {
  const idx = toks.map((t, k) => (t.line === li ? k : -1)).filter((k) => k >= 0);
  const words: Word[] = idx.map((k) => ({text: toks[k].text, start: timeOf[k]!.start, end: timeOf[k]!.end}));
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    chunks.push({text: cur.map((w) => w.text).join(' '), start: cur[0].start, end: cur[cur.length - 1].end});
    cur = [];
  };
  words.forEach((w, k) => {
    cur.push(w);
    const rest = words.length - k - 1;
    const span = w.end - cur[0].start;
    const punct = /[,.?!]$/.test(w.text) && span > 0.8;
    // keep every caption beat under ~2.5 s so something new lands at least every 3 s
    if (((punct || cur.length >= 5) && rest >= 2) || (span > 2.2 && rest >= 1)) flush();
  });
  flush();
  return {...l, start: words[0].start, end: words[words.length - 1].end, words, chunks};
});
// line i ends where line i+1 starts (scene cut on the first word of the next line)
timed.forEach((l, i) => (l.end = i < timed.length - 1 ? timed[i + 1].start : dur));
timed[0].start = 0;

const tl: Timeline = {episode: ep, audio: `${ep}.mp3`, audioDuration: dur, lines: timed};
writeJson(path.join(dir, 'timeline.json'), tl);
const gaps = timed.map((l) => l.end - l.start);
console.log(`✓ timeline.json: ${timed.length} lines, ${timed.reduce((a, l) => a + l.chunks.length, 0)} caption chunks, scene length ${Math.min(...gaps).toFixed(1)}–${Math.max(...gaps).toFixed(1)} s`);
