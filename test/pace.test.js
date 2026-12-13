import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { paced } from '../src/pace.js';
import { set } from '../src/store.js';

const prog = () => ({id: 'x', name: 'Côtes', steps: [{d: 300, s: 4, i: 0}, {d: 600, s: 5.5, i: 3}, {d: 60, s: 0, i: 0}, {d: 300, s: 3.5, i: 0}]});
test('vitesse de départ : le parcours part à cette vitesse, ses étapes gardent leurs écarts, l\'arrêt reste un arrêt', async () => {
  await setup(); const p = prog(); set.smin = 1; set.smax = 12;
  const q = paced(p, 5); assert.deepEqual(q.steps.map(s => s.s), [5, 6.5, 0, 4.5]); assert.equal(q.name, 'Côtes'); assert.equal(p.steps[0].s, 4);   // l'enregistré n'est pas touché
  assert.deepEqual(paced(p, 3).steps.map(s => s.s), [3, 4.5, 0, 2.5]); done();
});
test('vitesse de départ : bornée par les limites du tapis ; sans réglage, le parcours tel quel', async () => {
  await setup(); set.smin = 2; set.smax = 6; const p = prog();
  assert.deepEqual(paced(p, 5.5).steps.map(s => s.s), [5.5, 6, 0, 5]);
  assert.deepEqual(paced(p, 1.5).steps.map(s => s.s), [2, 3, 0, 2]);
  assert.equal(paced(p, ''), p); assert.equal(paced(p, 0), p); assert.equal(paced(null, 5), null); assert.equal(paced({steps: []}, 5).steps.length, 0);
  set.vdep = 4.5; assert.equal(paced(p).steps[0].s, 4.5); done();
});
