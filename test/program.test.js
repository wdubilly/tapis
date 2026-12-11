import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import * as P from '../src/program.js';
import { set } from '../src/store.js';

const prog = {steps: [{d: 600, s: 4, i: 0}, {d: 1800, s: 5, i: 10}]};
test('bornes de vitesse et de pente', async () => {
  await setup(); set.smin = 1; set.smax = 12; set.imax = 15;
  assert.equal(P.clampS(20), 12); assert.equal(P.clampS(0.2), 1); assert.equal(P.clampS('x'), 1); assert.equal(P.clampS(5), 5);
  assert.equal(P.clampI(30), 15); assert.equal(P.clampI(-3), 0); assert.equal(P.clampI(7), 7); done();
});
test('durée, distance et dénivelé d\'un parcours', () => {
  assert.equal(P.total(prog), 2400); assert.ok(Math.abs(P.km(prog) - (4 * 600 + 5 * 1800) / 3600) < 1e-9);
  assert.ok(Math.abs(P.rise(prog.steps[1]) - 5 / 3.6 * 1800 * 0.1) < 1e-9); assert.equal(Math.round(P.dplus(prog)), 250);
});
test('info résume le parcours', () => assert.equal(P.info(prog), '40:00 · 3,2 km · D+ 250 m'));
