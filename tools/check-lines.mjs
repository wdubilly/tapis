// Vérifie qu'aucun fichier de code ou de documentation ne dépasse 200 lignes.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MAX = 200;
const EXT = /\.(js|mjs|ts|css|html|md|json|webmanifest)$/;
const SKIP = new Set(['node_modules', '.git', 'coverage', 'dist', 'package-lock.json']);

export const walk = dir => readdirSync(dir).flatMap(n => {
  if (SKIP.has(n)) return [];
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : EXT.test(n) ? [p] : [];
});
export const countLines = text => text.replace(/\n$/, '').split('\n').length;

const tooLong = walk('.').map(f => [f, countLines(readFileSync(f, 'utf8'))]).filter(([, n]) => n > MAX);
for (const [f, n] of tooLong) console.log(`${f} : ${n} lignes (max ${MAX})`);
if (tooLong.length) process.exit(1);
console.log(`Tous les fichiers font ${MAX} lignes ou moins.`);
