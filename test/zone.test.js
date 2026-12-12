import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { hrMax, zoneRange, regulated, tgtOf, zoneCtl, ZONES } from '../src/zone.js';
import { set } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';

const prog = {steps: [{s: 3, i: 0}, {s: 4, i: 5}, {s: 4, i: 8}, {s: 3, i: 0}]};
const hr = v => { live.hrT = v; live.hrTAt = Date.now(); };
const arm = (range = [110, 130]) => { run.zr = range; run.zs = 0; run.zi = 0; run.nextZ = 0; run.nextZSay = 0; run.said = new Set(); };
test('FC max : saisie, estimée selon l\'âge, ou inconnue', async () => {
  await setup(); assert.equal(hrMax(), 0); set.age = 50; assert.equal(hrMax(), 173); set.hrmax = '190'; assert.equal(hrMax(), 190); done();
});
test('zones : pourcentages de la FC max, ou zone perso valide', async () => {
  await setup(); assert.equal(zoneRange('z1'), null); assert.equal(zoneRange(''), null); set.hrmax = 200;
  assert.deepEqual(zoneRange('z1'), [100, 120]); assert.deepEqual(zoneRange('z2'), [120, 140]); assert.deepEqual(zoneRange('z3'), [140, 160]); assert.equal(Object.keys(ZONES).length, 3);
  assert.equal(zoneRange('perso'), null); set.zlo = 110; assert.equal(zoneRange('perso'), null); set.zhi = 100; assert.equal(zoneRange('perso'), null);
  set.zhi = 140; assert.deepEqual(zoneRange('perso'), [110, 140]); done();
});
test('regulated : ni échauffement ni retour au calme', async () => {
  await setup(); assert.equal(regulated(prog, 1), false); arm();
  assert.equal(regulated(prog, 0), false); assert.equal(regulated(prog, 1), true); assert.equal(regulated(prog, 3), false); assert.equal(regulated({steps: [{}, {}]}, 0), true);
  const w = {wu: 2, steps: [{}, {}, {}, {}]}; assert.equal(regulated(w, 1), false); assert.equal(regulated(w, 2), true); done();
});
test('tgtOf ajoute la correction seulement sur les étapes régulées', async () => {
  await setup(); arm(); run.zs = .4; run.zi = 2; assert.deepEqual(tgtOf(prog, 1), [4.4, 7]); assert.deepEqual(tgtOf(prog, 0), [3, 0]); done();
});
test('zoneCtl : étape non régulée ou trop tôt, rien ne se passe', async () => {
  await setup(); arm(); zoneCtl(prog, 0, 100); run.nextZ = 500; zoneCtl(prog, 1, 100); assert.equal(run.zi, 0); assert.equal(run.nextZ, 500); done();
});
test('zoneCtl : sans pouls, attend et prévient une seule fois', async () => {
  const e = await setup({voices: []}); arm(); set.voice = true; globalThis.speechSynthesis.voices = []; run.said = new Set();
  const { V } = await import('../src/voice.js'); V.ok = true; zoneCtl(prog, 1, 100); assert.equal(run.nextZ, 130); assert.equal(e.speech.spoken.length, 1);
  zoneCtl(prog, 1, 200); assert.equal(e.speech.spoken.length, 1); done();
});
test('trop haut : moins de pente d\'abord, puis moins vite, puis rien', async () => {
  await setup(); arm(); hr(150); zoneCtl(prog, 1, 100); assert.equal(run.zi, -1); assert.equal(run.nextZ, 140); assert.equal(run.nextZSay, 190);
  arm(); hr(150); prog.steps[1].i = 0; zoneCtl(prog, 1, 100); assert.ok(Math.abs(run.zs + .2) < 1e-9);
  arm(); set.smin = 4; zoneCtl(prog, 1, 100); assert.equal(run.zs, 0); assert.equal(run.nextZ, 115); prog.steps[1].i = 5; set.smin = 1; done();
});
test('trop bas : plus de pente d\'abord, puis plus vite, puis rien', async () => {
  await setup(); arm(); hr(90); zoneCtl(prog, 1, 100); assert.equal(run.zi, 1);
  arm(); set.imax = 5; zoneCtl(prog, 1, 100); assert.ok(Math.abs(run.zs - .2) < 1e-9);
  arm(); set.smax = 4; zoneCtl(prog, 1, 100); assert.equal(run.zs, 0); assert.equal(run.nextZ, 115); set.imax = 15; set.smax = 12; done();
});
test('dans la zone : simple vérification 15 s plus tard ; annonce vocale limitée à une par 90 s', async () => {
  await setup(); arm(); hr(120); zoneCtl(prog, 1, 100); assert.equal(run.nextZ, 115); assert.equal(run.zi, 0);
  arm(); run.nextZSay = 1000; hr(150); zoneCtl(prog, 1, 100); assert.equal(run.nextZSay, 1000); done();
});
