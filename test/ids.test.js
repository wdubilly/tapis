import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Un même id dans deux écrans fait que le code attache ses actions au mauvais élément.
test('index.html et views/*.html : aucun id en double', () => {
  const pages = ['index.html', ...readdirSync('views').map(f => 'views/' + f)], vus = new Map();
  for (const p of pages) for (const [, id] of readFileSync(p, 'utf8').matchAll(/\bid="([^"]+)"/g)) { assert.ok(!vus.has(id), `id « ${id} » en double : ${vus.get(id)} et ${p}`); vus.set(id, p); }
  assert.ok(vus.size > 100);
});
