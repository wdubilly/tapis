import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg, begin, mkProg } from './helpers/prog.js';
import { coach, tick as loop } from '../src/tick.js';
import { initVoice } from '../src/voice.js';
import { ctx, set } from '../src/store.js';
import { run } from '../src/runstate.js';
import { nudge } from '../src/control.js';
import { live } from '../src/live.js';

const said = e => e.speech.spoken.map(u => u.text);
test('tick hors séance : rien', async () => { await setup(); loop(); assert.equal(run.timer, null); done(); });
test('tick : distance, dénivelé, calories, pas, pouls et échantillons toutes les 10 s', async () => {
  const e = await setup(); useProg(e); await begin(e); ctx.dev = {name: 'FTMS', async start() {}, async setSpeed() {}, async setIncline() {}}; live.speed = 4.8; live.incline = 5; live.hrS = 110; live.hrSAt = Date.now();
  for (let k = 0; k < 10; k++) { live.hrSAt = Date.now(); tick(1000); live.incline = 6; }   // la pente lue a bougé : elle est crue
  assert.ok(run.dist > 0.01); assert.ok(run.climb > 0.3); assert.ok(run.kcal > 0.1); assert.ok(run.steps > 5); assert.ok(run.hrT > 5); assert.equal(run.hrMax, 110);
  assert.deepEqual(run.samples[0], [0, 0, 0, 0]); assert.equal(run.samples.length >= 1, true); assert.equal(e.el('stp').textContent, '1/3'); ctx.dev = null; done();
});
test('tick : sans mesure du tapis, la consigne sert de vitesse ; à l\'arrêt rien ne s\'accumule', async () => {
  const e = await setup(); useProg(e); await begin(e); run.s = 5; run.i = 4; tick(2000); assert.ok(run.dist > 0 && run.kcal > 0);
  live.speed = 0.2; const k = run.kcal; tick(1000); assert.equal(run.kcal, k); assert.ok(e); done();
});
test('tick : annonce chaque étape, avec bip et nouvelle consigne', async () => {
  const e = await setup(); initVoice(); useProg(e); await begin(e); tick(61000); await flush();
  assert.ok(said(e).some(t => /^Allez /.test(t))); assert.ok(said(e).some(t => /^Étape 2\. 4 kilomètres heure, pente 5 pour cent, pendant 1 minute\./.test(t)));
  assert.equal(run.idx, 1); assert.deepEqual([run.s, run.i], [4, 5]); assert.ok(e.nav.vibrations.length >= 2); tick(3000); done();
});
test('tick : première étape sans commentaire, parcours qui se termine seul', async () => {
  const e = await setup(); initVoice(); useProg(e, [{d: 30, s: 3, i: 0, say: ''}, {d: 30, s: 3, i: 0, say: ''}]); await begin(e);
  assert.ok(said(e).some(t => /^3 kilomètres heure, sur le plat, pendant 30 secondes\./.test(t))); tick(61000); await flush(); assert.equal(run.on, false); done();
});
test('tick en pause : le chrono et les mesures sont figés', async () => {
  const e = await setup(); useProg(e); await begin(e); live.speed = 4; tick(2000); run.paused = true; run.acc = 2; const d = run.dist; tick(5000); assert.equal(run.dist, d); assert.ok(e); done();
});
test('tick : la séance est sauvegardée toutes les 5 secondes et la zone cardio régule', async () => {
  const e = await setup(); useProg(e, [{d: 600, s: 3, i: 3}, {d: 600, s: 3, i: 3}, {d: 600, s: 3, i: 3}]); set.zone = 'z1'; set.hrmax = 200; await begin(e);
  assert.match(e.storage.getItem('tapis.cur'), /"prog"/); e.storage.removeItem('tapis.cur'); tick(2000); assert.equal(e.storage.getItem('tapis.cur'), null);
  tick(4000); assert.match(e.storage.getItem('tapis.cur'), /"prog"/); tick(100000); assert.ok(run.nextZ > 60); done();
});
const long = () => { const p = mkProg([{d: 600, s: 4, i: 0, say: ''}, {d: 600, s: 5, i: 3, say: ''}, {d: 600, s: 4, i: 0, say: ''}]); Object.assign(run, {said: new Set(), nextHrSay: 300}); return p; };
test('coach : prévient 10 secondes avant un changement, une seule fois', async () => {
  const e = await setup(); initVoice(); const p = long(); coach(p, 0, 595); coach(p, 0, 596); coach(p, 0, 100);
  assert.deepEqual(said(e), ['Prochaine étape dans 10 secondes : 5 kilomètres heure, pente 3 pour cent, pendant 10 minutes.']); coach(mkProg([{d: 20, s: 3, i: 0}, {d: 20, s: 3, i: 0}]), 0, 15); assert.equal(said(e).length, 1); done();
});
test('coach : mi-parcours et dernière minute, sauf si un changement est imminent', async () => {
  const e = await setup(); initVoice(); const p = long(); coach(p, 1, 900); coach(p, 2, 1750); coach(p, 2, 1795);
  assert.deepEqual(said(e), ['Mi-parcours. Tu fais du bon travail, continue comme ça.', 'Plus qu\'une minute !']);
  run.said = new Set(); coach(p, 2, 1795); assert.equal(said(e).length, 2); coach(mkProg([{d: 200, s: 3, i: 0}]), 0, 150); assert.equal(said(e).length, 2);
  coach(p, 1, 1195); assert.equal(said(e).length, 3); assert.match(said(e)[2], /^Prochaine étape dans 10 secondes/); done();
});
test('coach : fréquence cardiaque annoncée toutes les 5 minutes, loin des changements', async () => {
  const e = await setup(); initVoice(); const p = long(); coach(p, 0, 400); assert.equal(said(e).length, 0);
  live.hrT = 120; live.hrTAt = Date.now(); coach(p, 0, 400); assert.deepEqual(said(e), ['Cœur à 120.']); assert.equal(run.nextHrSay, 700); coach(p, 0, 410); assert.equal(said(e).length, 1);
  run.nextHrSay = 0; coach(p, 1, 605); assert.equal(said(e).length, 1); coach(p, 0, 588); assert.equal(said(e).length, 1); assert.ok(ctx); done();
});
test('tick : vitesse et pente ajoutées à la main sont gardées à l\'étape suivante, et la voix annonce ce qui est appliqué', async () => {
  const e = await setup(); initVoice(); useProg(e); await begin(e); nudge(.5, 1); await flush(); assert.deepEqual([run.su, run.tu], [.5, 1]);
  tick(61000); await flush(); assert.deepEqual([run.s, run.i], [4.5, 6]);
  assert.ok(said(e).some(t => /^Étape 2\. 4 virgule 5 kilomètres heure, pente 6 pour cent/.test(t))); tick(3000); done();
});
test('changement annoncé 10 s avant (valeurs réglées à la main comprises), compté 3, 2, 1, puis seulement confirmé', async () => {
  const e = await setup(); initVoice(); useProg(e, [{d: 40, s: 3, i: 0, say: ''}, {d: 40, s: 4, i: 2, say: 'Plus fort.'}]); await begin(e);
  run.su = .5; run.tu = 1; for (let k = 0; k < 41; k++) tick(1000); await flush(); const l = said(e);
  assert.ok(l.includes('Prochaine étape dans 10 secondes : 4 virgule 5 kilomètres heure, pente 3 pour cent, pendant 40 secondes.'), l.join(' | '));
  assert.deepEqual(l.filter(x => /^[123]$/.test(x)), ['3', '2', '1']); assert.equal(l.at(-1), 'C\'est parti. Plus fort.');
  assert.ok(!l.some(x => /^Étape 2/.test(x))); assert.deepEqual([run.s, run.i], [4.5, 3]); tick(3000); done();
});
test('ville 3D avec relief : la voix annonce la vitesse de l\'étape, la pente suit la rue', async () => {
  await setup(); const { Ct } = await import('../src/cityview.js'), { street } = await import('../src/tick.js'), keep = Ct.walk, prog = run.prog;
  run.prog = {city: 'porto'}; Ct.walk = {hasRelief: true}; assert.equal(street(), true);
  Ct.walk = {hasRelief: false}; assert.equal(street(), false); Ct.walk = null; assert.equal(street(), false);
  run.prog = {}; Ct.walk = {hasRelief: true}; assert.equal(street(), false); run.prog = null; assert.equal(street(), false);
  Ct.walk = keep; run.prog = prog; done();
});
