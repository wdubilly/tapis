import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { useProg } from './helpers/prog.js';
import { recordSession } from '../src/record.js';
import { initVoice } from '../src/voice.js';
import { ctx, set } from '../src/store.js';
import { run } from '../src/runstate.js';
import { weekStart } from '../src/history.js';

const finish = (e, o = {}) => { const p = useProg(e); Object.assign(run, {prog: p, startAt: Date.now(), acc: 180, dist: 1, climb: 20, kcal: 50, steps: 2000, load: 0,
  samples: [[0, 3, 0, 0], [10, 4, 5, 110]], hrT: 0, hrSum: 0, hrMax: 0, zr: null, planKey: null}, o); };
const said = e => e.speech.spoken.map(u => u.text);
test('première séance : enregistrée sans record annoncé', async () => {
  const e = await setup(); initVoice(); finish(e); recordSession(true); const r = ctx.hist[0];
  assert.equal(r.name, 'Test'); assert.equal(r.done, true); assert.equal(r.km, 1); assert.equal(r.avg, 20); assert.equal(r.maxS, 4); assert.equal(r.maxI, 5); assert.equal(r.hrAvg, 0); assert.equal(r.zone, undefined); assert.equal(r.plan, undefined);
  assert.deepEqual(said(e), []); assert.ok(e.storage.getItem('tapis.history.v1')); assert.equal(r.tap, undefined);
  finish(e); run.tap = {dist: {acc: 0, from: 3, last: 4.2}}; recordSession(true); assert.deepEqual(ctx.hist[0].tap, {km: 1.2}); done();   // ce que le tapis a compté
});
test('records battus : annoncés ensemble', async () => {
  const e = await setup(); initVoice(); ctx.hist = [{id: 'a', at: 1, km: 1, climb: 5, dur: 100, steps: 10, load: 0}]; finish(e, {load: 3, dist: 2}); recordSession(false);
  assert.match(said(e)[0], /Nouveau record de distance et de dénivelé et de durée et de pas et de lest !/); assert.equal(ctx.hist.length, 2); assert.equal(ctx.hist[0].done, false);
  finish(e, {dist: 0.5, climb: 1, acc: 10, steps: 5, load: 0}); recordSession(false); assert.equal(said(e).length, 1); done();
});
test('zone cardio, fréquence cardiaque, durée nulle', async () => {
  const e = await setup(); finish(e, {zr: [110, 130], hrT: 60, hrSum: 6600, hrMax: 125, acc: 0}); recordSession(true); const r = ctx.hist[0];
  assert.equal(r.zone, '110-130'); assert.equal(r.hrAvg, 110); assert.equal(r.hrMax, 125); assert.equal(r.avg, 0); done();
});
test('objectif de la semaine atteint par cette séance', async () => {
  const e = await setup(); initVoice(); set.goalKm = 1; finish(e, {startAt: weekStart(Date.now()) + 1}); ctx.hist = []; recordSession(true); assert.match(said(e)[0], /Objectif de la semaine atteint, bravo/);
  recordSession(true); assert.equal(said(e).length, 1); done();
});
test('plan : la séance est cochée si elle est terminée ou faite à 80 %', async () => {
  const e = await setup(); ctx.plan = {id: 'reprise', start: weekStart(Date.now()), load0: 0, done: []};
  finish(e, {planKey: '0-0', acc: 100}); recordSession(false); assert.deepEqual(ctx.plan.done, []); assert.equal(ctx.hist[0].plan, '0-0');
  finish(e, {planKey: '0-0', acc: 150}); recordSession(false); assert.deepEqual(ctx.plan.done, ['0-0']);
  finish(e, {planKey: '0-1', acc: 10}); recordSession(true); assert.deepEqual(ctx.plan.done, ['0-0', '0-1']); done();
});
test('chaque séance garde sa salle (onglet Marcher) : ville et sa ville, nature, training, fitness', async () => {
  const e = await setup(); initVoice();
  finish(e); run.prog.city = 'porto'; recordSession(true); assert.equal(ctx.hist[0].salle, 'ville'); assert.equal(ctx.hist[0].city, 'porto');
  finish(e); run.prog.route = [[45, 6]]; recordSession(true); assert.equal(ctx.hist[0].salle, 'nature'); assert.equal(ctx.hist[0].city, undefined);
  finish(e, {planKey: '0-1'}); recordSession(true); assert.equal(ctx.hist[0].salle, 'training');
  finish(e); recordSession(true); assert.equal(ctx.hist[0].salle, 'fitness'); done();
});
test('une séance sans vrai tapis (simulateur, ou rien de connecté) est notée : ni XP ni ville gagnée', async () => {
  const e = await setup(); initVoice(); const { SIM } = await import('../src/sim.js'), keep = ctx.dev;
  ctx.dev = SIM; finish(e); recordSession(true); assert.equal(ctx.hist[0].sim, true);
  ctx.dev = null; finish(e); recordSession(true); assert.equal(ctx.hist[0].sim, true);
  ctx.dev = {name: 'tapis'}; finish(e); recordSession(true); assert.equal(ctx.hist[0].sim, undefined); ctx.dev = keep; done();
});
test('une ville gagnée est annoncée à la fin de la séance', async () => {
  const e = await setup(); initVoice(); const said = [], { V } = await import('../src/voice.js'), say = V.say, keep = ctx.dev; V.say = m => said.push(m);
  ctx.hist = []; ctx.dev = {name: "tapis"}; finish(e); run.acc = 3700; run.off = 0; recordSession(true);
  assert.match(said.at(-1), /Ville gagnée ! Choisis-la dans Gaming mood./); V.say = say; ctx.dev = keep; done();
});
test('tapis sans Bluetooth : compté avec une ceinture cardio qui montre l\'effort, sinon en attente de la parole de l\'utilisateur', async () => {
  const e = await setup(); initVoice(); const { SIM } = await import('../src/sim.js'), keep = ctx.dev; ctx.dev = SIM; SIM.manual = true;
  finish(e); run.acc = 1200; run.off = 0; run.hrT = 900; run.hrSum = 900 * 110; recordSession(true); assert.equal(ctx.hist[0].manual, true); assert.equal(ctx.hist[0].sim, undefined);
  finish(e); run.acc = 1200; run.off = 0; run.hrT = 300; run.hrSum = 300 * 110; recordSession(true); assert.equal(ctx.hist[0].sim, true);   // ceinture trop peu portée
  finish(e); run.acc = 1200; run.off = 0; run.hrT = 900; run.hrSum = 900 * 70; recordSession(true); assert.equal(ctx.hist[0].sim, true);   // effort trop faible
  SIM.manual = false; finish(e); recordSession(true); assert.equal(ctx.hist[0].manual, undefined); assert.equal(ctx.hist[0].sim, true); ctx.dev = keep; done();
});
test('la séance qui réussit le défi de la semaine l\'annonce, avec ses XP', async () => {
  const e = await setup(); initVoice(); const { challengeOf } = await import('../src/weekly.js'); const { ctx } = await import('../src/store.js'); const now = Date.now();
  const keep = ctx.dev; ctx.dev = {name: 'FTMS', async stop() {}}; const key = challengeOf(now)[0];
  ctx.hist = [{id: 'a', at: now - 1000, dur: 1200, km: 9.5, climb: 140, city: 'paris'}, {id: 'b', at: now - 900, dur: 1200, km: 0, climb: 0}, {id: 'c', at: now - 800, dur: 1200, km: 0, climb: 0}];
  finish(e, {acc: 1300}); if (key === 'nature') run.prog.route = [[0, 0]]; else run.prog.city = 'porto';
  recordSession(true); assert.ok(said(e).some(x => /Défi de la semaine réussi : 60 XP de plus !/.test(x)), key + ' : ' + said(e).join(' | ')); ctx.dev = keep; done();
});
