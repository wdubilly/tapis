import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { FIT, doneOf, fitFilters, keep, lvlOf, tagsOf, typeOf } from '../src/fitlist.js';
import { ctx } from '../src/store.js';

const P = (steps, name = 'S') => ({id: name, name, theme: 'foret', steps: steps.map(([m, s, i]) => ({d: m * 60, s, i}))});
const douce = P([[5, 3.5, 0], [20, 4.5, 2], [5, 3.5, 0]], 'Douce');
const col = P([[4, 3.8, 1], [6, 4.2, 5], [6, 4, 8], [5, 4.5, 3], [6, 3.8, 11], [6, 3.8, 13], [4, 4, 6], [3, 4, 0]], 'Col');
const prog = P([[3, 4, 0], [5, 4.5, 2], [5, 4.5, 4], [5, 4.5, 6], [3, 4, 0]], 'Prog');
const inter = P([[3, 4, 0], [2, 5.5, 0], [2, 4.2, 0], [2, 5.5, 1], [2, 4.2, 0], [2, 5.5, 0], [3, 3.8, 0]], 'Inter');
const douces = P([[5, 4, 0], [10, 4.5, 4], [5, 4, 0]], 'Douces');

test('difficulté lue dans les étapes : la vitesse, majorée par la pente', async () => {
  await setup(); assert.equal(lvlOf(douce), 0); assert.equal(lvlOf(P([[30, 5, 2]])), 1); assert.equal(lvlOf(col), 2); assert.equal(lvlOf({steps: []}), 0); done();
});
test('type : montée progressive, côtes, intervalles, côtes douces ou plat', async () => {
  await setup(); assert.equal(typeOf(prog), 'prog'); assert.equal(typeOf(col), 'cotes'); assert.equal(typeOf(inter), 'inter'); assert.equal(typeOf(douces), 'cotes'); assert.equal(typeOf(douce), 'plat');
  assert.equal(typeOf(P([[3, 4, 0], [5, 4, 6], [5, 4, 2], [3, 4, 0]])), 'cotes', 'la pente redescend : pas progressive'); done();
});
test('étiquettes : difficulté, type, et « Faite ✓ » avec le nombre de fois', async () => {
  await setup(); ctx.hist = [];
  assert.equal(tagsOf(douce), '<div class="ftags"><span class="ftag l0">Facile</span><span class="ftag">Plat</span></div>');
  ctx.hist = [{name: 'Col'}]; assert.equal(doneOf(col), 1); assert.match(tagsOf(col), /<span class="ftag l2">Soutenue<\/span><span class="ftag">Côtes<\/span><span class="ftag done">Faite ✓<\/span>/);
  ctx.hist.push({name: 'Col'}); assert.match(tagsOf(col), /Faite ✓ ×2/); ctx.hist = []; done();
});
test('filtres : toutes, 30 min ou moins, facile, côtes, pas encore faites ; un appui redessine', async () => {
  const e = await setup(); ctx.hist = [{name: 'Douce'}]; let n = 0; FIT.f = 'all'; fitFilters(() => n++);
  assert.match(e.el('pfilt').innerHTML, /data-v="all" aria-pressed="true">Toutes<.*data-v="neuf"[^>]*>Pas encore faites</);
  const all = [douce, col, prog, inter, douces], pick = f => { e.el('pfilt').onchange({target: {value: f}}); return all.filter(keep).map(p => p.name); };
  assert.deepEqual(pick('court'), ['Douce', 'Prog', 'Inter', 'Douces']); assert.deepEqual(pick('facile'), all.filter(p => !lvlOf(p)).map(p => p.name));
  assert.deepEqual(pick('cotes'), ['Col', 'Prog', 'Douces']); assert.deepEqual(pick('neuf'), ['Col', 'Prog', 'Inter', 'Douces']); assert.equal(pick('all').length, 5);
  assert.equal(n, 5); ctx.hist = []; FIT.f = 'all'; done();
});
