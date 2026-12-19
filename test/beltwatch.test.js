import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { beltWatch, STOP_MS } from '../src/beltwatch.js';
import { adoptTreadmill, ADOPT_MIN, SETTLE_MS, STEADY_MS } from '../src/adopt.js';
import { initVoice } from '../src/voice.js';
import { live } from '../src/live.js';
import { run } from '../src/runstate.js';
import { ctx } from '../src/store.js';

const dev = () => { const d = {name: 'FTMS', starts: 0, sent: [], async start() { d.starts++; }, async pause() {}, async setSpeed(s) { d.sent.push(s); }, async setIncline() {}}; return d; };
const go = async () => { const e = await setup(); initVoice(); Object.assign(run, {on: true, paused: false, s: 5, i: 2, su: 0, tu: 0, moved: false, beltStop: false, retried: false, acc: 0, t0: Date.now(), lastT: Date.now()});
  ctx.dev = dev(); return e; };

test('tapis arrêté par lui-même en pleine séance : pause, message et voix ; relancé avec ses boutons, la séance repart', async () => {
  const e = await go(); let now = 1e7;
  live.speed = 0; beltWatch(now); beltWatch(now + 1e4); assert.equal(run.paused, false, 'au départ, l\'arrêt du compte à rebours ne compte pas');
  live.speed = 5; beltWatch(now); assert.equal(run.moved, true);
  live.speed = .2; beltWatch(now += 1000); beltWatch(now + STOP_MS - 1); assert.equal(run.paused, false);
  beltWatch(now + STOP_MS); await flush(); assert.equal(run.paused, true); assert.equal(run.beltStop, true);
  assert.match(e.el('lost').textContent, /Le tapis s'est arrêté/); assert.ok(e.speech.spoken.some(u => /Séance en pause/.test(u.text)));
  beltWatch(now + 2e4); assert.equal(run.paused, true, 'toujours à l\'arrêt : rien');
  live.speed = 1; beltWatch(now + 3e4); await flush(); assert.equal(run.paused, false); assert.equal(run.beltStop, false); assert.equal(ctx.dev.starts, 1);
  ctx.dev = null; run.on = false; done();
});
test('en pause voulue (bouton Pause), sans tapis, sans mesure ou hors séance : rien', async () => {
  await go(); run.paused = true; live.speed = 3; beltWatch(1e7); assert.equal(run.paused, true);
  run.paused = false; live.speed = null; beltWatch(1e7); ctx.dev = null; live.speed = 0; run.moved = true; beltWatch(1e7); beltWatch(2e7); assert.equal(run.paused, false);
  ctx.dev = dev(); run.on = false; beltWatch(1e7); beltWatch(2e7); assert.equal(run.paused, false); ctx.dev = null; done();
});
test('vitesse de reprise d\'un tapis relancé à la main (sous 1,5 km/h) : jamais prise pour un choix', async () => {
  await go(); run.cmdAt = run.cmdIAt = 1; live.incline = null; live.speed = ADOPT_MIN - .5; adoptTreadmill(5e8); adoptTreadmill(6e8);
  assert.equal(run.s, 5); assert.equal(run.su, 0); ctx.dev = null; run.on = false; done();
});
test('consigne ignorée par le tapis : renvoyée une fois après un départ ; ignorée encore, l\'appli suit le tapis', async () => {
  await go(); live.incline = null; live.speed = 3; let now = 7e8; adoptTreadmill(now); run.cmdAt = now + 10; run.s = 5;
  adoptTreadmill(now += 2e4); await flush(); assert.equal(ctx.dev.starts, 1); assert.deepEqual(ctx.dev.sent, [5]); assert.equal(run.s, 5); assert.equal(run.retried, true);
  run.cmdAt = now; adoptTreadmill(now + SETTLE_MS + STEADY_MS); assert.equal(run.s, 3); assert.equal(run.retried, false);
  live.speed = 3.1; adoptTreadmill(now + 9e4); assert.equal(run.retried, false, 'consigne suivie'); ctx.dev = null; run.on = false; done();
});
