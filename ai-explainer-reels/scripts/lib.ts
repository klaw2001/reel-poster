import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const epDir = (ep: string) => path.join(ROOT, 'episodes', ep);
export const readJson = <T = any>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8'));
export const writeJson = (p: string, d: unknown) => {
  fs.mkdirSync(path.dirname(p), {recursive: true});
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
};
export const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  if (def !== undefined) return def;
  throw new Error(`missing --${name}`);
};
export const die = (msg: string): never => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};
