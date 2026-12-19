import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { log, dlog, flushLog, initLog, logEl, SHORT } from '../src/log.js';
import { APP_V } from '../src/config.js';
import { set } from '../src/store.js';

test('initLog relit le journal enregistré et marque la nouvelle ouverture', async () => {
  const e = await setup(); set.debug = true; e.storage.setItem('tapis.log.v1', '"avant\\n"'); initLog();
  set.debug = false; assert.match(logEl().textContent, new RegExp('^avant\\n.*— Appli ouverte, version ' + APP_V.replace(/\./g, '\\.') + ' —\\n$')); done();
});
test('log ajoute une ligne horodatée et enregistre après 800 ms', async () => {
  const e = await setup(); set.diag = true; initLog(); e.storage.removeItem('tapis.log.v1'); tick(0); log('a', 1, 'b'); e.storage.removeItem('tapis.log.v1');
  assert.match(logEl().textContent, /a 1 b\n$/); assert.equal(e.storage.getItem('tapis.log.v1'), null);
  tick(800); assert.match(e.storage.getItem('tapis.log.v1'), /a 1 b/); set.diag = false; done();
});
test('une ligne répétée est comptée, pas recopiée', async () => {
  await setup(); logEl().textContent = ''; log('trame 01'); log('trame 01'); log('trame 01');
  assert.equal(logEl().textContent.split('\n').length, 2); assert.match(logEl().textContent, /trame 01 \(×3\)\n$/);
  log('autre'); log('trame 01'); assert.match(logEl().textContent, /trame 01 \(×3\)\n.*autre\n.*trame 01\n$/); done();
});
test('passage en arrière-plan ou fermeture : enregistré tout de suite ; mémoire pleine : la fin gardée', async () => {
  const e = await setup(); set.debug = true; initLog(); log('en séance'); e.storage.removeItem('tapis.log.v1');
  e.doc.emit('visibilitychange'); assert.equal(e.storage.getItem('tapis.log.v1'), null, 'encore à l\'écran : rien à faire');
  e.doc.visibilityState = 'hidden'; e.doc.emit('visibilitychange'); assert.match(e.storage.getItem('tapis.log.v1'), /en séance/);
  e.storage.removeItem('tapis.log.v1'); for (const f of e.win.pagehide) f(); e.doc.visibilityState = 'visible';
  assert.match(e.storage.getItem('tapis.log.v1'), /en séance/);
  logEl().textContent = 'y'.repeat(50000); const real = e.storage.setItem; let n = 0;
  e.storage.setItem = (k, v) => { if (++n === 1) throw new Error('plein'); real.call(e.storage, k, v); }; flushLog();
  assert.equal(JSON.parse(e.storage.getItem('tapis.log.v1')).length, SHORT);
  e.storage.setItem = () => { throw new Error('plein'); }; flushLog(); e.storage.setItem = real; set.debug = false; done();
});
test('log garde seulement la fin quand il dépasse 80 000 caractères', async () => {
  await setup(); logEl().textContent = ('x'.repeat(99) + '\n').repeat(900); log('fin');
  assert.ok(logEl().textContent.length < 61000); assert.match(logEl().textContent, /fin\n$/); done();
});
test('dlog n\'écrit que si le journal détaillé est actif', async () => {
  await setup(); initLog(); logEl().textContent = ''; set.diag = false; dlog('non'); assert.equal(logEl().textContent, '');
  set.diag = true; dlog('oui'); assert.match(logEl().textContent, /oui/); done();
});
test('ni débogage ni journal détaillé : le journal ne vit que le temps de l\'ouverture, la copie gardée est effacée', async () => {
  const e = await setup(); set.debug = false; set.diag = false; e.storage.setItem('tapis.log.v1', '"ancien\\n"'); initLog();
  assert.doesNotMatch(logEl().textContent, /ancien/); assert.equal(e.storage.getItem('tapis.log.v1'), null);
  log('séance'); tick(800); assert.equal(e.storage.getItem('tapis.log.v1'), null); assert.match(logEl().textContent, /séance/); done();
});
