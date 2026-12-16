import test from 'node:test';
import assert from 'node:assert/strict';
import { byDist, kmAtTime, timeAtKm, leftSec, remainSec } from '../src/route-pace.js';
import { setup, tick, done, flush } from './helpers/setup.js';
import { STEPS, useProg } from './helpers/prog.js';
import { startRun } from '../src/session.js';
import { run, elapsed, clock, walked } from '../src/runstate.js';
import { live } from '../src/live.js';
import { ui } from '../src/display.js';

const P = {steps: [{d: 3600, s: 3, i: 0}, {d: 1800, s: 0, i: 0}, {d: 3600, s: 6, i: 0}], route: [[45, 6], [45.01, 6]]};   // 3 km, pause d'une demi-heure, 6 km
test('byDist : seulement les parcours avec tracé ou ville', () => {
  assert.equal(byDist(null), false); assert.equal(byDist({steps: []}), false); assert.equal(byDist(P), true); assert.equal(byDist({city: 'paris', steps: []}), true);
});
test('kmAtTime et timeAtKm : conversion entre temps de programme et distance prévue, étape à l\'arrêt comprise', () => {
  assert.equal(kmAtTime(P, 1800), 1.5); assert.equal(kmAtTime(P, 4500), 3); assert.equal(kmAtTime(P, 3600 + 1800 + 1800), 3 + 3); assert.equal(kmAtTime(P, 99999), 9); assert.equal(kmAtTime(P, -5), 0);
  assert.equal(timeAtKm(P, 1.5), 1800); assert.equal(timeAtKm(P, 3), 3600 + 1800); assert.equal(timeAtKm(P, 6), 3600 + 1800 + 1800); assert.equal(timeAtKm(P, 50), 9000);
});
test('leftSec et remainSec : chaque étape à sa vitesse prévue, décalée de l\'écart du moment ; sinon l\'écart de programme', () => {
  assert.equal(leftSec(P, 0, 3600, 6), 1800); assert.equal(remainSec(P, 0, 3), 7200, 'au rythme prévu : la durée prévue, pause sautée');
  assert.equal(remainSec(P, 0, 9), 3 * 3600 / 9 + 6 * 3600 / 12); assert.equal(remainSec(P, 5400, 6), 3600);
  assert.equal(remainSec(P, 0, 0.4 + 0.1), 3 * 3600 / 0.5 + 6 * 3600 / 3.5, 'jamais sous 0,5 km/h');
  assert.equal(leftSec(P, 0, 3600, 0), 3600); assert.equal(remainSec({steps: P.steps}, 0, 9), 9000); assert.equal(remainSec(P, 9000, 9), 0);
});
test('séance sur un parcours : aller plus vite la fait finir plus tôt, le temps restant suit la vitesse, la durée marchée est réelle', async () => {
  const e = await setup(), p = useProg(e, STEPS); p.route = [[45, 6], [45.01, 6]]; const pr = startRun(); await flush(); e.el('dlgok').onclick(); await flush(); await pr; await flush();
  assert.equal(clock(), 0);
  for (let i = 0; i < 6; i++) { run.s = 9; tick(5000); }   // 9 km/h : bien plus vite que prévu
  assert.ok(run.real === 30 && clock() === 30 && walked() === 30);
  assert.ok(run.dist > 3 * 30 / 3600); assert.ok(elapsed() > 60);   // le temps de programme avance plus vite que l'horloge
  live.speed = 6; ui(); assert.match(e.el('rem').textContent, /^\d\d:\d\d$/); assert.equal(e.el('ela').textContent, '00:30'); live.speed = undefined;
  for (let i = 0; i < 40 && run.on; i++) { run.s = 9; tick(5000); } await flush(); assert.equal(run.on, false); assert.ok(run.real < 100); done();
});
