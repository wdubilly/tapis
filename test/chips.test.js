import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { chips } from '../src/chips.js';

test('pastilles : la valeur choisie enfoncée (la première si elle manque), un appui change la valeur et prévient comme une liste', async () => {
  const e = await setup(), el = e.el('cx'), P = [['a', 'Un & deux'], [2, 'Deux']];
  chips('cx', P, 'zz'); assert.equal(el.value, 'a'); assert.match(el.innerHTML, /^<button type="button" class="chip" data-v="a" aria-pressed="true">Un &amp; deux<\/button><button[^>]*data-v="2" aria-pressed="false">Deux</);
  chips('cx', P, 2); assert.equal(el.value, '2');
  const tap = v => el.onclick({target: {closest: () => (v == null ? null : {dataset: {v}})}});
  tap('a'); assert.equal(el.value, 'a', 'sans onchange : la valeur change quand même');
  const seen = []; el.onchange = ev => seen.push(ev.target.value);
  tap('a'); tap(null); el.onclick({target: {}}); assert.deepEqual(seen, [], 'même choix, ou à côté : rien');
  tap('2'); assert.deepEqual(seen, ['2']); assert.match(el.innerHTML, /data-v="2" aria-pressed="true"/); done();
});
