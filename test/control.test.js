import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { applyTarget, resend, nudge } from '../src/control.js';
import { ctx, set } from '../src/store.js';
import { run } from '../src/runstate.js';

const dev = () => { const calls = []; return {calls, setSpeed: async v => { calls.push(['s', v]); }, setIncline: async v => { calls.push(['i', v]); }}; };
test('applyTarget borne les consignes et les envoie seulement en séance', async () => {
  await setup(); ctx.dev = dev(); await applyTarget(50, 99); assert.deepEqual([run.s, run.i], [12, 15]); assert.deepEqual(ctx.dev.calls, []);
  run.on = true; await applyTarget(4.5, 6); assert.deepEqual(ctx.dev.calls, [['s', 4.5], ['i', 6]]);
  run.paused = true; await applyTarget(5, 7); assert.equal(ctx.dev.calls.length, 2); ctx.dev = null; run.paused = false; run.on = true; await applyTarget(5, 7); assert.equal(run.s, 5); done();
});
test('resend renvoie la consigne au bout de 3,5 s si la séance continue', async () => {
  await setup(); ctx.dev = dev(); run.on = true; run.s = 4; run.i = 3; resend(); tick(3500); await flush(); assert.deepEqual(ctx.dev.calls, [['s', 4], ['i', 3]]);
  run.paused = true; resend(); tick(3500); await flush(); assert.equal(ctx.dev.calls.length, 2); run.on = false; run.paused = false; resend(); tick(3500); assert.equal(ctx.dev.calls.length, 2); done();
});
test('nudge change la consigne seulement pendant la séance, hors pause', async () => {
  await setup(); ctx.dev = dev(); run.s = 4; run.i = 2; nudge(.5, 0); assert.equal(run.s, 4); run.on = true; run.paused = true; nudge(.5, 0); assert.equal(run.s, 4);
  run.paused = false; run.prog = ctx.progs[0]; nudge(.5, 1); await flush(); assert.deepEqual([run.s, run.i], [4.5, 3]); assert.equal(set.smax, 12); done();
});
