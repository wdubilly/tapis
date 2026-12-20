import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { Ct } from '../src/cityview.js';
import { run } from '../src/runstate.js';
import { set } from '../src/store.js';
import { V } from '../src/voice.js';
import { CLIMB_SAY, CLIMB_SAY_MS, TERRAIN_EVERY_MS, terrainCtl } from '../src/street-grade.js';

test('ville en 3D : le tapis suit la pente de la rue, la montée est annoncée, la pente ajoutée à la main est gardée', async () => {
  await setup(); set.imax = 15; const said = [], say = V.say; V.say = t => said.push(t);
  Object.assign(run, {dist: .2, tu: 0, tg: 0, tAt: -1e12, i: 0, s: 4});
  Ct.walk = null; terrainCtl([4, 1]); Ct.walk = {hasRelief: false}; terrainCtl([4, 1]); assert.equal(run.i, 0);   // sans relief : rien
  let g = CLIMB_SAY + 1, at; Ct.walk = {hasRelief: true, gradeAt: d => { at = d; return g; }};
  terrainCtl([4, 1]); assert.equal(run.i, 5); assert.equal(at, 200); assert.equal(said.length, 1); assert.match(said[0], /4 %/);
  g = 0; terrainCtl([4, 1]); assert.equal(run.i, 5);   // moins de 4 s après : on attend le tapis
  run.tAt -= TERRAIN_EVERY_MS; terrainCtl([4, 1]); assert.equal(run.i, 1);
  run.tu = 2; run.tAt = -1e12; terrainCtl([4, 1]); assert.equal(run.i, 3);   // la pente ajoutée à la main reste
  g = 0.2; run.tAt = -1e12; terrainCtl([4, 1]); assert.equal(run.i, 3);   // moins d'un demi-point d'écart : rien
  g = CLIMB_SAY; run.tAt = -1e12; terrainCtl([4, 1]); assert.equal(said.length, 1);   // moins d'une minute après : la montée n'est pas redite
  g = 0; run.tAt = -1e12; terrainCtl([4, 1]); run.climbSaid -= CLIMB_SAY_MS; g = CLIMB_SAY; run.tAt = -1e12; terrainCtl([4, 1]); assert.equal(said.length, 2);
  V.say = say; Ct.walk = null; Object.assign(run, {tu: 0, tg: 0, tAt: 0, climbSaid: 0}); done();
});
test('ville en 3D : une étape « à plat » (retour au calme) ne suit pas la pente de la rue, mais garde la pente ajoutée à la main', async () => {
  await setup(); set.imax = 15; Object.assign(run, {dist: .2, tu: 0, tg: 0, tAt: -1e12, i: 6, s: 3.5});
  Ct.walk = {hasRelief: true, gradeAt: () => 6}; terrainCtl([3.5, 0], true); assert.equal(run.i, 0); assert.equal(run.tg, 0);
  run.tu = 1; run.tAt = -1e12; terrainCtl([3.5, 0], true); assert.equal(run.i, 1); Ct.walk = null; Object.assign(run, {tu: 0, tg: 0, tAt: 0}); done();
});
test('ville en 3D : la pente de la rue part seule, sans renvoyer la vitesse au tapis', async () => {
  await setup(); set.imax = 15; const sent = []; const { ctx } = await import('../src/store.js'), keep = ctx.dev;
  ctx.dev = {setSpeed: v => sent.push(['s', v]), setIncline: v => sent.push(['i', v])}; Object.assign(run, {on: true, paused: false, dist: .2, tu: 0, tg: 0, tAt: -1e12, i: 0, s: 4, climbSaid: 0});
  Ct.walk = {hasRelief: true, gradeAt: () => 2}; terrainCtl([4, 0]); await Promise.resolve(); assert.deepEqual(sent, [['i', 2]]); assert.ok(run.cmdIAt > 0);
  ctx.dev = keep; Ct.walk = null; Object.assign(run, {on: false, tu: 0, tg: 0, tAt: 0}); done();
});
test('ville en 3D : une rue qui descend laisse la pente à 0 sans la renvoyer ; un tapis au point près ne reçoit que des points entiers', async () => {
  await setup(); set.imax = 15; const sent = []; const { ctx } = await import('../src/store.js'), keep = ctx.dev;
  ctx.dev = {ranges: {inclinaison: [0, 15, 1]}, setSpeed() {}, setIncline: v => sent.push(v)}; Object.assign(run, {on: true, paused: false, dist: .2, tu: 0, tg: 0, tAt: -1e12, i: 0, s: 4, climbSaid: 0});
  Ct.walk = {hasRelief: true, gradeAt: () => -3}; terrainCtl([4, 0]); run.tAt = -1e12; terrainCtl([4, 0]); assert.deepEqual(sent, [], 'descente : rien à envoyer');
  Ct.walk.gradeAt = () => 1.5; terrainCtl([4, 0]); assert.deepEqual(sent, [2]); assert.equal(run.i, 2);
  run.tAt = -1e12; Ct.walk.gradeAt = () => .4; terrainCtl([4, 0]); assert.deepEqual(sent, [2, 0]);
  ctx.dev = keep; Ct.walk = null; Object.assign(run, {on: false, tu: 0, tg: 0, tAt: 0, i: 0}); done();
});
