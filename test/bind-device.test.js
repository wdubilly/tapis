import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { bindDevice, checkBluetooth, logText } from '../src/bind-device.js';
import { initLog } from '../src/log.js';
import { APP_V } from '../src/config.js';
import { ctx, set } from '../src/store.js';

test('logText : version, navigateur et contenu du journal', async () => {
  const e = await setup(); e.el('log').textContent = 'ligne\n'; assert.equal(logText(), 'Treadtrek · appli ' + APP_V + ' · Chrome\nligne\n'); done();
});
test('boutons de connexion branchés sur la connexion, le simulateur et la déconnexion', async () => {
  const e = await setup(); bindDevice(); assert.equal(typeof e.el('bconn').onclick, 'function'); assert.equal(typeof e.el('bsim').onclick, 'function'); assert.equal(typeof e.el('bdisc').onclick, 'function');
  const { SIM } = await import('../src/sim.js'); await e.el('bmanual').onclick(); assert.equal(SIM.manual, true); await e.el('bsim').onclick(); assert.equal(SIM.manual, false); done();
});
test('partage du journal : fichier partagé, annulation, échec puis téléchargement, partage indisponible', async () => {
  const e = await setup(); bindDevice(); const shared = []; navigator.share = async d => { shared.push(d); };
  await e.el('bshare').onclick(); assert.equal(shared.length, 1); assert.equal(shared[0].files[0].name, 'journal-tapis.txt'); assert.equal(e.doc.body.calls.length, 0);
  navigator.share = async () => { throw Object.assign(new Error('x'), {name: 'AbortError'}); }; await e.el('bshare').onclick(); assert.equal(e.doc.body.calls.length, 0);
  navigator.share = async () => { throw new Error('autre'); }; await e.el('bshare').onclick(); assert.equal(e.doc.body.calls[0][1].download, 'journal-tapis.txt');
  navigator.canShare = undefined; await e.el('bshare').onclick(); assert.equal(e.doc.body.calls.filter(c => c[0] === 'append').length, 2); done();
});
test('effacer le journal : affichage et copie enregistrée', async () => {
  const e = await setup(); set.debug = true; e.storage.setItem('tapis.log.v1', JSON.stringify('ancien')); initLog(); bindDevice(); assert.match(e.el('log').textContent, /^ancien.*Appli ouverte/); e.el('bclr').onclick(); assert.equal(e.el('log').textContent, ''); assert.equal(e.storage.getItem('tapis.log.v1'), '""'); set.debug = false; done();
});
test('journal détaillé : case cochée, réglage enregistré', async () => {
  const e = await setup(); set.diag = true; bindDevice(); assert.equal(e.el('ldiag').checked, true); e.el('ldiag').onchange({target: {checked: false}}); assert.equal(set.diag, false); assert.match(e.el('log').textContent, /Journal détaillé désactivé/);
  e.el('ldiag').onchange({target: {checked: true}}); assert.match(e.el('log').textContent, /activé/);
  e.el('ldebug').onchange({target: {checked: true}}); assert.equal(set.debug, true); e.el('bjournal').onclick(); assert.equal(e.el('v-dev').hidden, false); e.el('ldebug').onchange({target: {checked: false}}); assert.equal(set.debug, false); done();
});
test('copie du journal : réussite puis échec, libellé rétabli', async () => {
  const e = await setup(); bindDevice(); await e.el('bcopy').onclick(); assert.equal(e.el('bcopy').textContent, 'Copié'); assert.match(navigator.clipboard.text, /^Treadtrek/); tick(1600); assert.equal(e.el('bcopy').textContent, 'Copier');
  navigator.clipboard.writeText = async () => { throw new Error('refusé'); }; await e.el('bcopy').onclick(); assert.equal(e.el('bcopy').textContent, 'Échec'); await flush(); done();
});
test('checkBluetooth : encadré discret adapté au navigateur, essai sans tapis, « Compris » le range pour de bon', async () => {
  const e = await setup({bluetooth: false}); delete set.btSeen; checkBluetooth(); assert.equal(e.el('nobt').hidden, false); assert.equal(e.el('nobt').className, 'card btnote');
  assert.match(e.el('nobt').innerHTML, /Chrome ou Edge pour connecter ton tapis\. Tu peux aussi essayer sans tapis\.<\/p><div class="row"><button class="pri" id="nbsim">Essayer sans tapis/);
  const f = await setup({bluetooth: false, ua: 'iPhone Safari'}); checkBluetooth(); assert.match(f.el('nobt').innerHTML, /Bluefy/);
  const g = await setup({bluetooth: false, ua: 'Linux; Android 14 Firefox'}); checkBluetooth(); assert.match(g.el('nobt').innerHTML, /Ouvre Treadtrek dans Chrome pour/);
  g.el('nobt').onclick({target: {id: 'x'}}); assert.equal(g.el('nobt').hidden, false);
  g.el('nobt').onclick({target: {id: 'nbsim'}}); await flush(); assert.ok(ctx.dev, 'le simulateur est allumé');
  g.el('nobt').onclick({target: {id: 'nbok'}}); assert.equal(g.el('nobt').hidden, true); assert.equal(set.btSeen, true);
  const h = await setup({bluetooth: false}); h.el('nobt').innerHTML = ''; set.btSeen = true; checkBluetooth(); assert.equal(h.el('nobt').innerHTML, '', 'déjà rangé'); delete set.btSeen; ctx.dev = null; done();
});
test('checkBluetooth : navigateur compatible', async () => {
  const e = await setup({bluetooth: {}}); checkBluetooth(); assert.equal(e.el('nobt').hidden, false); assert.equal(e.el('nobt').textContent, ''); done();
});
test('pastille d\'état : déconnecté, un appui connecte ; connecté ou en reconnexion, il ouvre la page du tapis ; sans Bluetooth, il explique', async () => {
  const e = await setup(); bindDevice(); const asked = []; const bt = navigator.bluetooth;
  navigator.bluetooth = { requestDevice: async () => { asked.push(1); throw new Error('annulé'); } };
  e.el('v-dev').hidden = true; ctx.dev = null; ctx.reconnecting = false; await e.el('cbtn').onclick(); assert.equal(asked.length, 1); assert.equal(e.el('v-dev').hidden, true);
  ctx.dev = {}; e.el('cbtn').onclick(); assert.equal(e.el('v-dev').hidden, false); assert.equal(asked.length, 1);
  e.el('v-dev').hidden = true; ctx.dev = null; ctx.reconnecting = true; e.el('cbtn').onclick(); assert.equal(e.el('v-dev').hidden, false);
  e.el('v-dev').hidden = true; ctx.reconnecting = false; navigator.bluetooth = undefined; e.el('cbtn').onclick(); assert.equal(e.el('v-dev').hidden, true); assert.match(e.el('dlgt').textContent, /Bluetooth/); assert.equal(asked.length, 1); e.el('dlgno').onclick();
  navigator.bluetooth = bt; done();
});
