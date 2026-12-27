import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, tick } from './helpers/setup.js';
import { GIVEUP_MS, READY_MS, reloadOnUpdate, watchUpdate } from '../src/update.js';
import { run } from '../src/runstate.js';

const sw = controller => { const s = {controller, on: {}, addEventListener(t, f) { s.on[t] = f; }}; navigator.serviceWorker = s; return s; };
const reg = () => { const r = {on: {}, addEventListener(t, f) { r.on[t] = f; }}; return r; };
test('mise à jour : « Prête, redémarrage » puis la page se recharge quand une nouvelle version prend la main', async () => {
  const e = await setup(); let n = 0; location.reload = () => { n++; }; run.on = false;
  let s = sw({}); reloadOnUpdate(); s.on.controllerchange(); assert.equal(e.el('updbar').textContent, 'Prête, redémarrage…'); assert.equal(e.el('updbar').hidden, false);
  assert.equal(n, 0); tick(READY_MS); assert.equal(n, 1);   // le temps de lire le bandeau
  s = sw(null); reloadOnUpdate(); s.on.controllerchange(); tick(READY_MS); assert.equal(n, 1);   // première installation : rien à recharger
  s = sw({}); reloadOnUpdate(); e.el('updbar').hidden = false; run.on = true; s.on.controllerchange(); tick(READY_MS); assert.equal(n, 1); assert.equal(e.el('updbar').hidden, true);   // jamais pendant une séance
  run.on = false; delete navigator.serviceWorker; done();
});
test('mise à jour : un bandeau dès que la nouvelle version s\'installe, puis son numéro', async () => {
  const e = await setup(); run.on = false; const b = e.el('updbar'); b.hidden = true;
  let s = sw({}); reloadOnUpdate(); const r = reg(); watchUpdate(r); r.on.updatefound();
  assert.equal(b.hidden, false); assert.equal(b.textContent, 'Mise à jour de l\'appli…'); assert.equal(e.el('updveil').hidden, false);   // l'appli voilée
  s.on.message({data: {maj: '2.1.61'}}); assert.equal(b.textContent, 'Mise à jour vers la version 2.1.61…');
  r.on.updatefound(); assert.equal(b.textContent, 'Mise à jour vers la version 2.1.61…');   // le numéro reste
  s.on.message({data: {}}); s.on.message({}); assert.equal(b.textContent, 'Mise à jour vers la version 2.1.61…');   // autre message : ignoré
  b.hidden = true; run.on = true; r.on.updatefound(); assert.equal(b.hidden, true); run.on = false;   // en séance : rien à l'écran
  s = sw(null); b.hidden = true; reloadOnUpdate(); watchUpdate(r); r.on.updatefound(); s.on.message({data: {maj: '2.1.61'}}); assert.equal(b.hidden, true);   // première installation : rien
  s = sw({}); b.hidden = true; watchUpdate({...reg(), installing: {}}); assert.equal(b.hidden, false);   // téléchargement déjà commencé au démarrage : le bandeau aussi
  reloadOnUpdate(); s.on.message({data: {maj: '2.1.62'}}); tick(GIVEUP_MS / 2); s.on.message({data: {maj: '2.1.62'}}); tick(GIVEUP_MS / 2); assert.equal(b.hidden, false);   // un message repousse l'abandon
  tick(GIVEUP_MS); assert.equal(b.hidden, true); assert.equal(e.el('updveil').hidden, true);   // plus rien au bout d'une minute : voile levé
  watchUpdate(undefined); delete navigator.serviceWorker; done();
});
