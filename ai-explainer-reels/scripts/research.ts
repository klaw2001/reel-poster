// npm run research -- --ep <episode> [--hours 48]
// Pulls fresh AI items from public feeds into episodes/<ep>/candidates.json.
// Any source that can't be reached is listed under "unreachable"; the skill then covers those
// sources with web search / web fetch instead. Nothing here is a fact for the script until a
// human-readable source page has been read.
import path from 'node:path';
import {XMLParser} from 'fast-xml-parser';
import {arg, epDir, writeJson} from './lib';

type Item = {source: string; title: string; url: string; published?: string; score?: number};
const ep = arg('ep');
const hours = Number(arg('hours', '48'));
const since = Date.now() - hours * 3600_000;
const UA = {'user-agent': 'ai-explainer-reels/1.0 (+research script)'};
const xml = new XMLParser({ignoreAttributes: false});

const get = async (url: string) => {
  const r = await fetch(url, {headers: UA, signal: AbortSignal.timeout(20000)});
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
};
const rss = (source: string, url: string) => async (): Promise<Item[]> => {
  const doc = xml.parse(await get(url));
  const entries = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? [];
  return (Array.isArray(entries) ? entries : [entries]).map((e: any) => ({
    source,
    title: String(e.title?.['#text'] ?? e.title ?? '').trim(),
    url: String(e.link?.['@_href'] ?? e.link ?? e.guid?.['#text'] ?? e.guid ?? ''),
    published: e.pubDate ?? e.published ?? e.updated,
  }));
};

const SOURCES: Record<string, () => Promise<Item[]>> = {
  'anthropic-news': rss('anthropic-news', 'https://www.anthropic.com/news/rss.xml'),
  'openai-news': rss('openai-news', 'https://openai.com/news/rss.xml'),
  'google-ai-blog': rss('google-ai-blog', 'https://blog.google/technology/ai/rss/'),
  'deepmind-blog': rss('deepmind-blog', 'https://deepmind.google/blog/rss.xml'),
  'hacker-news': async () => {
    const q = `https://hn.algolia.com/api/v1/search?tags=story&numericFilters=created_at_i>${Math.floor(since / 1000)},points>80&query=AI&hitsPerPage=40`;
    const j = JSON.parse(await get(q));
    return j.hits.map((h: any) => ({source: 'hacker-news', title: h.title, url: h.url ?? `https://news.ycombinator.com/item?id=${h.objectID}`, published: h.created_at, score: h.points}));
  },
  'hf-papers': async () => {
    const j = JSON.parse(await get('https://huggingface.co/api/daily_papers?limit=30'));
    return j.map((p: any) => ({source: 'hf-papers', title: p.title ?? p.paper?.title, url: `https://huggingface.co/papers/${p.paper?.id}`, published: p.publishedAt, score: p.paper?.upvotes}));
  },
  'github-trending': async () => {
    const html = await get('https://github.com/trending?since=daily');
    const repos = [...html.matchAll(/<h2 class="h3 lh-condensed">\s*<a href="\/([^"]+)"/g)].map((m) => m[1]);
    return repos.slice(0, 20).map((r) => ({source: 'github-trending', title: r, url: `https://github.com/${r}`}));
  },
  reddit: async () => {
    const j = JSON.parse(await get('https://www.reddit.com/r/LocalLLaMA+MachineLearning+OpenAI+singularity/top.json?t=day&limit=30'));
    return j.data.children.map((c: any) => ({source: 'reddit', title: c.data.title, url: c.data.url, published: new Date(c.data.created_utc * 1000).toISOString(), score: c.data.score}));
  },
};

(async () => {
  const items: Item[] = [];
  const unreachable: Record<string, string> = {};
  await Promise.all(
    Object.entries(SOURCES).map(async ([name, fn]) => {
      try {
        items.push(...(await fn()));
      } catch (e: any) {
        unreachable[name] = String(e.message ?? e).slice(0, 120);
      }
    }),
  );
  const fresh = items.filter((i) => !i.published || Date.parse(i.published) >= since);
  writeJson(path.join(epDir(ep), 'candidates.json'), {generatedAt: new Date().toISOString(), hours, unreachable, items: fresh});
  console.log(`✓ ${fresh.length} candidates; unreachable: ${Object.keys(unreachable).join(', ') || 'none'}`);
})();
