import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { adoptTreadmill, inclineOf, MIN_DI, MIN_DS, SETTLE_MS, STEADY_MS } from '../src/adopt.js';
import { applyTarget } from '../src/control.js';
import { live } from '../src/live.js';
import { run } from '../src/runstate.js';
import { ctx, set } from '../src/store.js';

let base = 1e9;   // le temps ne revient jamais en arrière : la mémoire de adopt.js sert d'un test à l'autre
const go = async (o = {}) => { const e = await setup(); base += 1e6; Object.assign(run, {on: true, paused: false, s: 4, i: 3, tu: 0, su: 0, cmdAt: base - 60000, cmdIAt: base - 60000}); ctx.dev = {name: 'FTMS', async start() {}, async setSpeed() {}, async setIncline() {}}; Object.assign(live, {speed: 4, incline: 3}, o); set.smin = 1; set.smax = 12; set.imax = 15; return e; };
const at = ms => adoptTreadmill(base + ms);

test('réglage fait sur le tapis : repris seulement quand la mesure ne bouge plus (pas pendant une montée en vitesse)', async () => {
  await go(); at(0); live.speed = 5.1; at(1000); live.speed = 5.4; at(2000); live.speed = 5.6; at(4000);
  assert.equal(run.s, 4); at(4000 + STEADY_MS - 1); assert.equal(run.s, 4); at(4000 + STEADY_MS); assert.equal(run.s, 5.6); assert.equal(run.su, 1.6); done();
});
test('pente réglée sur le tapis : reprise comme la pente ajoutée à la main, que la rue et l\'étape complètent', async () => {
  await go(); at(0); live.incline = 5.5; at(100); at(100 + STEADY_MS);
  assert.equal(run.i, 5.5); assert.equal(run.tu, 2.5); assert.equal(run.s, 4); done();
});
test('rien n\'est repris juste après une consigne de l\'appli, ni si l\'écart est petit', async () => {
  await go(); at(0); live.speed = 7.3; await applyTarget(4, 3); const cmd = run.cmdAt;
  at(100); at(100 + STEADY_MS + 10); assert.equal(run.s, 4);
  run.cmdAt = Date.now() - SETTLE_MS - 1; live.speed = 4 + MIN_DS - .05; live.incline = 3 + MIN_DI - .1; at(1e5); at(2e5);
  assert.equal(run.s, 4); assert.equal(run.i, 3); assert.ok(cmd > 0); done();
});
test('rien n\'est repris en pause, sans tapis, séance arrêtée, ni quand le tapis est à l\'arrêt ou sans mesure', async () => {
  await go({speed: 6, incline: 6}); at(0); at(1e5);
  assert.equal(run.s, 6, 'référence : la mesure stable est reprise'); run.s = 4; run.i = 3; run.tu = 0;
  run.paused = true; at(2e5); assert.equal(run.s, 4); run.paused = false; run.on = false; at(3e5); assert.equal(run.s, 4); run.on = true; ctx.dev = null; at(4e5); assert.equal(run.s, 4);
  ctx.dev = {name: 'FTMS'}; live.speed = 0.1; live.incline = 3; at(5e5); at(6e5); assert.equal(run.s, 4);
  live.speed = null; live.incline = null; at(7e5); at(8e5); assert.equal(run.s, 4); assert.equal(run.i, 3); done();
});
test('la reprise reste dans les limites des réglages', async () => {
  await go({speed: 30}); at(0); live.incline = 40; at(10); at(1e5); assert.equal(run.s, 12); assert.equal(run.i, 15); assert.equal(run.tu, 12); done();
});
test('pente figée annoncée par le tapis (0 % pendant que son moteur monte) : jamais reprise, la consigne de l\'appli reste', async () => {
  await go({incline: 0}); at(0); run.cmdAt = run.cmdIAt = base + 10; at(1e5); assert.equal(run.i, 3); assert.equal(run.tu, 0);
  run.i = 5; run.cmdAt = run.cmdIAt = base + 1.5e5; at(2e5); at(3e5); assert.equal(run.i, 5); assert.equal(run.tu, 0);
  live.incline = 2; at(4e5); at(5e5); assert.equal(run.i, 2, 'la mesure bouge : quelqu\'un a réglé le tapis'); done();
});
test('séance sans aucune consigne envoyée encore : la mesure stable du tapis est reprise', async () => {
  await go({speed: 6.6}); delete run.cmdAt; delete run.cmdIAt; at(0); at(1e5); assert.equal(run.s, 6.6); done();
});
test('pente des calories : la mesure du tapis si elle a bougé, sinon la consigne ; sans pente motorisée, la mesure ou le plat', async () => {
  await go({incline: null}); assert.equal(inclineOf(), 3);
  live.incline = 4; at(0); live.incline = 6; at(10); assert.equal(inclineOf(), 6);
  ctx.dev.noIncline = true; assert.equal(inclineOf(), 6); live.incline = null; assert.equal(inclineOf(), 0); done();
});
test('ville en 3D : la pente de la rue change sans arrêt, la vitesse réglée sur le tapis est quand même reprise', async () => {
  await go(); at(0); live.speed = 6; run.cmdIAt = base + 1000; at(1000); at(1000 + STEADY_MS);   // une consigne de pente vient de partir
  assert.equal(run.s, 6); assert.equal(run.su, 2);
  live.incline = 7; at(1100 + STEADY_MS); at(1200 + STEADY_MS); assert.equal(run.i, 3);   // la pente, elle, attend que le tapis ait rejoint sa consigne
  done();
});
test('pente : un écart plus petit que le pas du tapis (son arrondi) n\'est pas un réglage à la main', async () => {
  await go({speed: 4, incline: 1.5}); ctx.dev.ranges = {inclinaison: [0, 15, 1]}; at(0); live.incline = 2.5; at(1000); at(1e5);
  assert.equal(run.i, 3, 'un demi-point d\'écart sur un tapis au point près : son arrondi'); ctx.dev = null; run.on = false; done();
});
