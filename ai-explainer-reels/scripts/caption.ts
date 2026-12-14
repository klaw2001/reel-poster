// npm run caption -- --ep <episode>   ->  caption.txt (English: hook line, body, one ask, source named without a link, 3–5 hashtags)
import fs from 'node:fs';
import path from 'node:path';
import {arg, die, epDir, readJson} from './lib';

const ep = arg('ep');
const s = readJson(path.join(epDir(ep), 'script.json'));
const c = s.caption;
if (!c?.hook) die('caption.hook missing in script.json');
const tags: string[] = c.hashtags.map((t: string) => (t.startsWith('#') ? t : `#${t}`));
if (tags.length < 3 || tags.length > 5) die('need 3–5 hashtags');
const source = c.source ?? s.sources.map((x: any) => x.title).join('; ');
const parts = [c.hook, c.body, `Source: ${source}`, c.cta, tags.join(' ')].filter(Boolean);
fs.writeFileSync(path.join(epDir(ep), 'caption.txt'), parts.join('\n\n') + '\n');
console.log(parts.join('\n\n'));
