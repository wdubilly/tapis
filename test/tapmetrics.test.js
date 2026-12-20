import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { tapTotals, tapTrack } from '../src/tapmetrics.js';
import { live } from '../src/live.js';
import { run } from '../src/runstate.js';

test('ce que le tapis a compté : seulement ce que ses compteurs ont avancé, même s\'ils repartent à 0 en cours de séance', async () => {
  await setup(); delete run.tap; assert.equal(tapTotals(), null);
  Object.assign(live, {dist: 12.5, kcal: null, time: 300}); tapTrack(); live.dist = 13.5; live.time = 900; tapTrack();
  live.dist = 0.2; live.time = 10; tapTrack(); live.dist = 0.7; live.time = 70; tapTrack();
  assert.deepEqual(tapTotals(), {km: 1.5, dur: 660}); assert.equal('kcal' in tapTotals(), false);
  live.kcal = 30; tapTrack(); live.kcal = 95; tapTrack(); assert.equal(tapTotals().kcal, 65);
  run.tap = {}; assert.equal(tapTotals(), null); Object.assign(live, {dist: null, kcal: null, time: null}); done();
});
