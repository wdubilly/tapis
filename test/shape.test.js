import test from 'node:test';
import assert from 'node:assert/strict';
import { profD, startOf, stepsEl, traceD } from '../src/shape.js';

test('traceD : tracé dans un carré 100 × 100, nord en haut, centré ; un seul point ne casse rien', () => {
  const d = traceD([[45, 6], [45.01, 6]]), xs = d.match(/-?\d+ -?\d+/g).map(s => s.split(' ').map(Number));
  assert.deepEqual(xs[0], [50, 100]); assert.deepEqual(xs.at(-1), [50, 0]); assert.equal(xs.length, 65);   // vers le nord : de bas en haut
  assert.deepEqual(startOf(d), ['50', '100']); assert.match(traceD([[45, 6]]), /^M50 50/);
});
test('profD : profil fermé, 40 m d\'amplitude au moins ; stepsEl : altitudes au fil des étapes', () => {
  assert.equal(profD([0, 0]), 'M0 30L0 30L100 30L100 30Z'); assert.equal(profD([0, 100]), 'M0 30L0 30L100 4L100 30Z'); assert.equal(profD([0, 20]), 'M0 30L0 30L100 17L100 30Z');
  const el = stepsEl({steps: [{d: 60, s: 3.6, i: 10}, {d: 60, s: 3.6, i: 0}]}); assert.equal(el.length, 65); assert.equal(el[0], 0); assert.equal(el[32], 6); assert.equal(el[64], 6);
  assert.deepEqual(stepsEl({steps: []}), Array(65).fill(0));
});
