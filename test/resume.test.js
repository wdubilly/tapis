import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { STEPS, useProg } from './helpers/prog.js';
import { keepPlace, resumeAt } from '../src/resume.js';
import { startRun, stopRun } from '../src/session.js';
import { run } from '../src/runstate.js';
import { ctx } from '../src/store.js';

const ROUTE = [[45, 6], [45.01, 6]];
const STEPS5 = [...STEPS, {d: 600, s: 4, i: 2, say: ''}, {d: 60, s: 3, i: 0, say: ''}];   // 1 min d'échauffement, 15 min en tout
const gpxProg = e => { const p = useProg(e, STEPS5); p.route = ROUTE; return p; };
// on avance par pas de 5 s : la position d'un parcours suit la distance marchée, à la vitesse de chaque étape
const walk = sec => { for (let i = 0; i < sec / 5; i++) tick(5000); };
const stored = e => JSON.parse(e.storage.getItem('tapis.reprise.v1') || '{}');
// démarre la séance : accepte le minuteur seul, puis répond à la question de reprise (si elle est posée)
async function go(e, reprendre) {
  const p = startRun(); await flush(); e.el('dlgok').onclick(); await flush();
  if (reprendre !== undefined) { assert.match(e.el('dlgt').textContent, /^Reprendre « Test » là où tu t'étais arrêté \(\d+ % du parcours\)/); e.el(reprendre ? 'dlgok' : 'dlgno').onclick(); }
  await p; await flush();
}

test('resumeAt et keepPlace : seulement les parcours GPX, après l\'échauffement et une minute, jusqu\'avant la fin', async () => {
  const e = await setup(), p = gpxProg(e); assert.equal(resumeAt(null), 0); assert.equal(resumeAt({...p, route: undefined}), 0); assert.equal(resumeAt(p), 0);
  keepPlace(p, 100, false); assert.equal(resumeAt(p), 0); keepPlace(p, 300.4, false); assert.equal(resumeAt(p), 300); assert.deepEqual(stored(e), {t: 300});
  keepPlace(p, 900, false); assert.equal(resumeAt(p), 0); keepPlace(p, 300, false); keepPlace(p, 400, true); assert.equal(resumeAt(p), 0);
  keepPlace({...p, route: undefined}, 400, false); assert.deepEqual(stored(e), {}); done();
});
test('parcours GPX arrêté en route : endroit gardé, puis reprise au même endroit', async () => {
  const e = await setup(), p = gpxProg(e); await go(e); assert.equal(run.acc, 0); walk(400); await stopRun(false);
  assert.ok(resumeAt(p) >= 390 && resumeAt(p) <= 410); assert.match(e.el('stepnow').innerHTML, /Endroit gardé/); const at = resumeAt(p);
  await go(e, true); assert.equal(run.off, at); assert.equal(run.acc, at); assert.deepEqual(run.samples.map(x => x[0]), [0]); assert.equal(run.nextHrSay, at + 300); assert.equal(run.nextZ, at + 60);
  walk(120); assert.equal(run.samples[0][0], 0); await stopRun(false);
  assert.equal(ctx.hist[0].dur, 120); assert.match(e.el('stepnow').innerHTML, /Séance arrêtée<\/b> · 02:00/); assert.ok(resumeAt(p) > at + 100 && run.real === 120); done();
});
test('reprise refusée : départ du début ; parcours fini : endroit oublié', async () => {
  const e = await setup(), p = gpxProg(e); keepPlace(p, 400, false); await go(e, false); assert.equal(run.off, 0); assert.equal(run.acc, 0);
  walk(16 * 60); await flush(); assert.equal(run.on, false); assert.equal(resumeAt(p), 0); assert.doesNotMatch(e.el('stepnow').innerHTML, /Endroit gardé/); done();
});
test('parcours sans tracé : jamais de question de reprise', async () => {
  const e = await setup(), p = useProg(e, STEPS5); e.storage.setItem('tapis.reprise.v1', JSON.stringify({[p.id]: 400})); await go(e); assert.equal(run.off, 0); assert.equal(run.on, true); await stopRun(false); done();
});
