import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { HIKE, bestOf, hikeFilters, hikeKeep, hikeLvl, hikeTags } from '../src/hikelist.js';
import { ctx } from '../src/store.js';

test('randonnée : difficulté (100 m de montée comptent comme 1 km), terrain comme les villes, faite et meilleur temps', async () => {
  await setup(); ctx.hist = [];
  assert.equal(hikeLvl(3.1, 7), 0); assert.equal(hikeLvl(7.7, 155), 1); assert.equal(hikeLvl(11.7, 73), 2);
  assert.equal(hikeTags('Thoronet', 3.1, 7), '<div class="ftags"><span class="ftag">Plat</span><span class="ftag l0">Facile</span></div>');
  assert.match(hikeTags('Col', 7.7, 155), /<span class="ftag">Montagne<\/span><span class="ftag l1">Moyenne<\/span>/); assert.match(hikeTags('X', 10, 100), /Vallonné/);
  ctx.hist = [{name: 'Thoronet', dur: 3300}, {name: 'Thoronet', dur: 3000}, {name: 'Thoronet'}]; assert.equal(bestOf('Thoronet'), 0); ctx.hist.pop();
  assert.equal(bestOf('Thoronet'), 3000); assert.equal(bestOf('Col'), null); assert.match(hikeTags('Thoronet', 3.1, 7), /<span class="ftag done">Faite ✓ · 50 min<\/span>/); ctx.hist = []; done();
});
test('filtres des randonnées : toutes, 5 km ou moins, plates, vallonnées, pas encore faites ; un appui redessine', async () => {
  const e = await setup(); ctx.hist = [{name: 'A', dur: 60}]; let n = 0; HIKE.f = 'all'; hikeFilters(() => n++);
  assert.match(e.el('phfilt').innerHTML, /data-v="all" aria-pressed="true">Toutes<.*5 km ou moins.*Plates.*Vallonnées.*Pas encore faites/);
  const all = [['A', 3, 5], ['B', 8, 150], ['C', 12, 30]], pick = f => { e.el('phfilt').onchange({target: {value: f}}); return all.filter(([nm, k, m]) => hikeKeep(nm, k, m)).map(x => x[0]); };
  assert.deepEqual(pick('court'), ['A']); assert.deepEqual(pick('plat'), ['A', 'C']); assert.deepEqual(pick('vallon'), ['B']); assert.deepEqual(pick('neuf'), ['B', 'C']); assert.equal(pick('all').length, 3);
  assert.equal(n, 5); HIKE.f = 'all'; ctx.hist = []; done();
});
