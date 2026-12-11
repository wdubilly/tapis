import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { live, okHr, heart, setHrT } from '../src/live.js';

test('okHr accepte 35 à 230', () => { assert.equal(okHr(34), false); assert.equal(okHr(35), true); assert.equal(okHr(230), true); assert.equal(okHr(231), false); });
test('heart : ceinture d\'abord, puis tapis, ignorés au-delà de 6 s', async () => {
  await setup(); assert.equal(heart(), null);
  setHrT(100); assert.deepEqual(heart(), {v: 100, src: 'tapis'});
  live.hrS = 120; live.hrSAt = Date.now(); assert.deepEqual(heart(), {v: 120, src: 'ceinture'});
  tick(6000); assert.equal(heart(), null); done();
});
test('setHrT ignore les valeurs impossibles', async () => { await setup(); setHrT(10); assert.equal(live.hrT, null); setHrT(90); assert.equal(live.hrT, 90); done(); });
