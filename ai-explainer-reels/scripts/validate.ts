// npm run validate -- --ep <episode>
// Checks script.json against the schema and the style-spec rules before any credits are spent.
import fs from 'node:fs';
import path from 'node:path';
import {ScriptSchema} from '../src/types';
import {arg, die, epDir, readJson} from './lib';

const ep = arg('ep');
const file = path.join(epDir(ep), 'script.json');
if (!fs.existsSync(file)) die(`no ${file}`);
const parsed = ScriptSchema.safeParse(readJson(file));
if (!parsed.success) die(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n'));
const s = parsed.data!;
const errors: string[] = [];
const warn: string[] = [];
const srcIds = new Set(s.sources.map((x) => x.id));

const HINDI_NUM = /\b(ek|teen|char|chaar|paanch|panch|chhe|chhah|saat|aath|nau|das|gyarah|barah|baarah|pandrah|bees|tees|chalis|pachaas|pachas|sau|hazaar|hazar|lakh|crore|karod|pehla|pehli|pehle number|doosra|doosri|dusra|teesra|teesre|teesri|chautha|aadha|dedh|dhai|sava|saadhe)\b/;
const EN_NUM = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|percent|point|first|second|third)\b/i;

let prevAct = 1;
s.lines.forEach((l, i) => {
  const n = i + 1;
  const words = l.text.trim().split(/\s+/).length;
  const title = l.props.title as string;
  if (title.split(/\s+/).length > 3) errors.push(`line ${n}: title "${title}" is more than 3 words`);
  if (title !== title.toUpperCase() && !/[a-z]+ ?\d/.test(title)) warn.push(`line ${n}: title "${title}" is not all caps`);
  if (words > 14) warn.push(`line ${n}: ${words} words; keep lines short (it will be split into caption chunks)`);
  if (l.props.act < prevAct) errors.push(`line ${n}: act goes backwards (${prevAct} -> ${l.props.act})`);
  prevAct = l.props.act;
  // Numbers rule (user, Dec 11): in Hinglish voiceovers numbers are spoken ONLY in English.
  // The voice reads digits in Hindi or flatly ("Live 1" came out wrong, "2.2%" sounded dull),
  // so the spoken text spells numbers as English words: "Live One", "two point two percent".
  if (/\d/.test(l.text)) errors.push(`line ${n}: write numbers as English words for the voice ("two point two percent", "Live One"), not digits`);
  const hindiNum = l.text.toLowerCase().match(HINDI_NUM);
  if (hindiNum) errors.push(`line ${n}: Hindi number word "${hindiNum[1]}"; say numbers in English`);
  if (/\bdo\s+(naye|nayi|model|log|word|baar|din|ghante|minute|percent)/i.test(l.text)) errors.push(`line ${n}: "do" used as a number; say "two"`);
  // Fact rule: any line with a number must cite a source id (or say it is an illustrative example).
  if (EN_NUM.test(l.text)) {
    const src = (l.props as any).src as string | undefined;
    if (!src) errors.push(`line ${n}: has a number but no props.src (source id or "example")`);
    else if (src !== 'example' && !srcIds.has(src)) errors.push(`line ${n}: props.src "${src}" is not in sources`);
  }
});
const acts = new Set(s.lines.map((l) => l.props.act));
if (!acts.has(1) || !acts.has(2) || !acts.has(3)) errors.push('script needs all three acts (1 problem, 2 new thing, 3 recap)');
if (!/naya kya hai/i.test(s.lines.slice(0, 3).map((l) => l.text).join(' '))) warn.push('opening should ask "Ye naya kya hai?"');
const last = s.lines.slice(-3).map((l) => l.text).join(' ');
if (!/\?/.test(last)) errors.push('ending needs a question that makes the viewer decide');
if (!/follow/i.test(last)) errors.push('ending needs a follow CTA');
const totalWords = s.lines.reduce((a, l) => a + l.text.split(/\s+/).length, 0);
const estSec = totalWords / 2.45; // measured on the pilot: 256 words -> 104.9 s
if (estSec < 55 || estSec > 112) errors.push(`estimated ${estSec.toFixed(0)} s of voice; aim for 60–100 s (≈150–240 words)`);
const cap = (s as any).caption;
if (!cap?.hook) errors.push('caption.hook missing');
if (!Array.isArray(cap?.hashtags) || cap.hashtags.length < 3 || cap.hashtags.length > 5) errors.push('caption.hashtags must have 3–5 tags');
// Caption rules: English only, hook fits before Instagram's "more" cut, no links, no "#1" style numbers.
const capText = [cap?.hook, cap?.body, cap?.cta, cap?.source].filter(Boolean).join('\n');
if (cap?.hook && cap.hook.length > 125) errors.push(`caption.hook is ${cap.hook.length} chars; keep it within 125 so it shows before "more"`);
if (/https?:\/\/|www\./i.test(capText)) errors.push('caption has a link; links are not clickable on Instagram, name the source instead');
if (/#\d/.test(capText)) errors.push('caption has "#<number>"; write "number 1" so it is not read as a hashtag');
const HINGLISH = /\b(hai|hain|kya|kaunsa|kaun|mein|ke|ka|ki|ko|ne|aur|nahi|batao|karo|tum|tumhare|yeh|ye|wala|saath|baad|matlab|abhi|kyun)\b/i;
const hm = capText.match(HINGLISH);
if (hm) errors.push(`caption must be English only; found "${hm[0]}"`);
if (!cap?.source) errors.push('caption.source missing (name the publisher and post, no link)');

warn.forEach((w) => console.warn(`! ${w}`));
if (errors.length) die(errors.join('\n'));
console.log(`✓ ${ep}: ${s.lines.length} lines, ${totalWords} words, ~${estSec.toFixed(0)} s`);
