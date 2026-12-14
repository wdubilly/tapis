import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { KEY, SHARE_EVERY_MS, bindFeelShare, lines, refOf, shareFeels } from '../src/feelshare.js';
import { APP_V } from '../src/config.js';
import { ctx, load, save, set } from '../src/store.js';

const DAY = 864e5, NOW = 1e12;
const post = (status = 200) => { const calls = []; const f = (url, o) => { calls.push([url, o]); return status ? Promise.resolve({ok: status < 300}) : Promise.reject(new Error('hors ligne')); }; f.calls = calls; return f; };
test('référence partageable : ville, séance du plan, parcours fourni ; rien pour un parcours de l\'utilisateur', async () => {
  await setup(); ctx.plan = {id: 'reprise'};
  assert.equal(refOf({id: 'v1', city: 'paris'}), 'ville:paris'); assert.equal(refOf({id: 'plan'}, '1-2'), 'plan:reprise:1-2');
  assert.equal(refOf({id: 'c1'}), 'parcours:c1'); assert.equal(refOf({id: 'p3'}), 'parcours:p3'); assert.equal(refOf({id: 'g123', name: 'Chez moi'}), '');
  ctx.plan = null; assert.equal(refOf({id: 'plan'}, '1-2'), ''); done();
});
test('envoi : coupé par défaut ; sinon une fois par semaine, seulement les nouveaux ressentis des parcours de Treadtrek', async () => {
  const e = await setup(); save(KEY, {at: 0, upto: 0}); ctx.hist = [
    {at: NOW - DAY, ref: 'ville:paris', feel: 4, dur: 1820, name: 'Paris', hrAvg: 130}, {at: NOW - 2 * DAY, feel: 1, dur: 900, name: 'Chez moi'},
    {at: NOW - 3 * DAY, ref: 'parcours:c1', dur: 600}];
  let p = post(); assert.equal(await shareFeels(p, NOW), false); assert.equal(p.calls.length, 0);   // option coupée
  bindFeelShare(); assert.equal(e.el('lfeelshare').checked, false); e.el('lfeelshare').onchange({target: {checked: true}}); assert.equal(set.shareFeel, true);
  assert.equal(await shareFeels(p, NOW), true); const body = new URLSearchParams(p.calls[0][1].body);
  assert.equal(body.get('form-name'), 'ressentis'); assert.equal(body.get('ressentis'), 'v' + APP_V + '\nville:paris;4;30');
  assert.doesNotMatch(p.calls[0][1].body, /Chez moi|130/); assert.deepEqual(load(KEY), {at: NOW, upto: NOW - DAY});
  ctx.hist.unshift({at: NOW + DAY, ref: 'plan:reprise:0-1', feel: 2, dur: 1500});
  assert.equal(await shareFeels(p, NOW + DAY), false);   // moins d'une semaine : on attend
  assert.equal(await shareFeels(post(500), NOW + SHARE_EVERY_MS), false); assert.equal(await shareFeels(post(0), NOW + SHARE_EVERY_MS), false);   // échec : on réessaiera
  p = post(); assert.equal(await shareFeels(p, NOW + SHARE_EVERY_MS), true); assert.match(p.calls[0][1].body, /plan%3Areprise%3A0-1%3B2%3B25/); assert.doesNotMatch(p.calls[0][1].body, /paris/);
  assert.equal(await shareFeels(post(), NOW + 3 * SHARE_EVERY_MS), false);   // rien de nouveau
  assert.equal(lines([{ref: 'x', feel: 3, dur: 140}]), 'x;3;0'); set.shareFeel = false; bindFeelShare(); assert.equal(e.el('lfeelshare').checked, false); done();
});
