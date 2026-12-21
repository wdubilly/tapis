import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { NEW, OLD, initMove } from '../src/move.js';

const store = o => { const s = {...o}; Object.defineProperties(s, {getItem: {value: k => (k in s ? s[k] : null)}, setItem: {value: (k, v) => { s[k] = v; }}, removeItem: {value: k => { delete s[k]; }}}); return s; };
const win = (opener) => { const L = [], sent = []; return {L, sent, opener, addEventListener: (k, f) => L.push(f), open: () => ({postMessage: (d, o) => sent.push([d, o])}), fire: async ev => { for (const f of [...L]) await f(ev); }}; };

test('ancienne adresse : l\'encadré, le transfert à la page prête (et à elle seule), puis « transféré »', async () => {
  const e = await setup(), st = store({'tapis.history.v1': '[{"id":1}]', 'tapis.settings.v1': '{"name":"Wil"}', autre: 'x'}), w = win();
  initMove({host: OLD, win: w, store: st});
  assert.equal(e.el('pmove').hidden, false); assert.match(e.el('pmovet').textContent, /déménage sur treadtrek\.club/); assert.equal(e.el('pmoveb').textContent, 'Transférer et ouvrir treadtrek.club');
  e.el('pmoveb').onclick();
  await w.fire({origin: 'https://ailleurs.example', data: {type: 'treadtrek-pret'}}); await w.fire({origin: NEW, data: {type: 'autre'}}); await w.fire({origin: NEW, data: null});
  assert.deepEqual(w.sent, [], 'une autre page, ou un autre message : rien n\'est envoyé');
  await w.fire({origin: NEW, data: {type: 'treadtrek-pret'}});
  assert.deepEqual(w.sent, [[{type: 'treadtrek-donnees', data: {'tapis.history.v1': '[{"id":1}]', 'tapis.settings.v1': '{"name":"Wil"}'}}, NEW]]);
  await w.fire({origin: OLD, data: {type: 'treadtrek-recu'}}); assert.equal(st['tapis.moved'], undefined);
  await w.fire({origin: NEW, data: {type: 'treadtrek-recu'}}); assert.ok(st['tapis.moved']); assert.match(e.el('pmovet').textContent, /ont été transférées/); assert.equal(e.el('pmoveb').textContent, 'Ouvrir treadtrek.club');
  const w2 = Object.assign(win(), {open: () => null}); initMove({host: OLD, win: w2, store: st}); e.el('pmoveb').onclick(); await w2.fire({origin: NEW, data: {type: 'treadtrek-pret'}}); done();
});
test('nouvelle adresse : prévient l\'ancienne, reçoit, remplace (après accord si elle a déjà des séances) et recharge', async () => {
  const e = await setup(), op = []; let reloads = 0;
  const go = st => { const w = Object.assign(win({postMessage: (d, o) => op.push([d, o])}), {location: {pathname: '/app', replace: p => { assert.equal(p, '/app'); reloads++; }}}); initMove({host: NEW, search: '?transfert', win: w, store: st}); return w; };
  let st = store({'tapis.settings.v1': '{}'}), w = go(st), back = [];
  assert.deepEqual(op, [[{type: 'treadtrek-pret'}, OLD]]);
  await w.fire({origin: NEW, data: {type: 'treadtrek-donnees', data: {}}}); await w.fire({origin: OLD, data: {type: 'treadtrek-donnees', data: 'x'}}); await w.fire({origin: OLD, data: {type: 'x'}}); assert.equal(reloads, 0);
  await w.fire({origin: OLD, source: {postMessage: (d, o) => back.push([d, o])}, data: {type: 'treadtrek-donnees', data: {'tapis.history.v1': '[{"id":2}]', 'tapis.x': 3, mal: 'y'}}});
  assert.deepEqual({...st}, {'tapis.history.v1': '[{"id":2}]'}); assert.deepEqual(back, [[{type: 'treadtrek-recu'}, OLD]]); assert.equal(reloads, 1);
  st = store({'tapis.history.v1': '[{"id":9}]'}); w = go(st);
  const p = w.fire({origin: OLD, data: {type: 'treadtrek-donnees', data: {'tapis.history.v1': '[]'}}}); await flush(); e.el('dlgno').onclick(); await p;
  assert.equal(st['tapis.history.v1'], '[{"id":9}]', 'garder les miennes'); assert.equal(reloads, 1);
  const p2 = w.fire({origin: OLD, data: {type: 'treadtrek-donnees', data: {'tapis.history.v1': '[]'}}}); await flush(); e.el('dlgok').onclick(); await p2; assert.equal(st['tapis.history.v1'], '[]'); assert.equal(reloads, 2);
  st = store({'tapis.history.v1': 'null'}); w = go(st); await w.fire({origin: OLD, data: {type: 'treadtrek-donnees', data: {}}}); assert.equal(reloads, 3);
  initMove({host: NEW, search: '', win: win({}), store: st}); initMove({host: NEW, search: '?transfert', win: win(null), store: st}); initMove(); done();
});
