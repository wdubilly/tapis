import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { Chr, dv } from './helpers/bt.js';
import { device, named, U, withBt } from './helpers/devs.js';
import { bindDiag, runDiag, sendDiag } from '../src/bind-diag.js';
import { run } from '../src/runstate.js';
import { ctx, set } from '../src/store.js';

const treadmill = () => { const c = {0x2acd: new Chr(0x2acd), 0x2ad9: new Chr(0x2ad9)}; return c; };
test('« Tester mon tapis » : connexion d\'abord, puis le bilan, la liste et les détails ; jamais pendant une séance', async () => {
  const e = await setup(); bindDiag(); assert.equal(typeof e.el('bdiag').onclick, 'function'); assert.equal(typeof e.el('bdiagsend').onclick, 'function');
  run.on = true; await e.el('bdiag').onclick(); assert.match(e.el('diagst').textContent, /Termine d'abord/); run.on = false;
  ctx.diagReport = 'x'; await e.el('bdiagsend').onclick(); assert.match(e.el('diagsent').textContent, /échoué|envoyé/);
  const chars = treadmill(); withBt(e, device('KT', named(U.ftms, 0x1826, chars))); ctx.dev = null;
  await runDiag(async () => { chars[0x2acd].emit(dv(0, 0, 0x90, 0x01)); });
  assert.equal(e.el('diagres').hidden, false); assert.equal(e.el('diagverdict').textContent, 'Compatible'); assert.match(e.el('diagverdict').className, /compatible/);
  assert.match(e.el('diaglist').innerHTML, /<b>✓<\/b>Tapis connecté : KT/); assert.match(e.el('diagtech').textContent, /Bilan : Compatible/); assert.equal(e.el('bdiag').disabled, false);
  // Déjà connecté : pas de nouveau choix d'appareil.
  e.nav.bluetooth.requestDevice = async () => { throw new Error('ne doit pas être appelé'); }; await runDiag(async () => {}); assert.equal(e.el('diagverdict').textContent, 'Diagnostic incomplet'); done();
});
test('envoi du rapport : formulaire Netlify « diagnostic », e-mail seulement s\'il est saisi ; échec signalé', async () => {
  const e = await setup(); ctx.diagReport = 'Bilan : Compatible'; const sent = [];
  e.el('diagmail').value = ''; await sendDiag(async (url, o) => { sent.push([url, o]); return {ok: true}; });
  assert.equal(sent[0][0], '/'); assert.equal(sent[0][1].method, 'POST'); const body = new URLSearchParams(sent[0][1].body);
  assert.equal(body.get('form-name'), 'diagnostic'); assert.equal(body.get('rapport'), 'Bilan : Compatible'); assert.equal(body.get('email'), ''); assert.match(e.el('diagsent').textContent, /envoyé/);
  e.el('diagmail').value = ' moi@exemple.fr '; await sendDiag(async (url, o) => { sent.push([url, o]); return {ok: false, status: 404}; });
  assert.equal(new URLSearchParams(sent[1][1].body).get('email'), 'moi@exemple.fr'); assert.match(e.el('diagsent').textContent, /échoué/);
  ctx.diagReport = undefined; await sendDiag(async () => { throw new Error('hors ligne'); }); assert.match(e.el('diagsent').textContent, /échoué/); assert.equal(e.el('bdiagsend').disabled, false); done();
});
test('case « Envoyer tout seul le rapport anonyme » : cochée par défaut, retenue décochée', async () => {
  const e = await setup(); bindDiag(); assert.equal(e.el('ldiagauto').checked, true);
  e.el('ldiagauto').onchange({target: {checked: false}}); assert.equal(set.diagauto, false); bindDiag(); assert.equal(e.el('ldiagauto').checked, false);
  set.diagauto = undefined; done();
});
