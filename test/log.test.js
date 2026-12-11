import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { log, dlog, initLog, logEl } from '../src/log.js';
import { set } from '../src/store.js';

test('initLog relit le journal enregistré', async () => {
  const e = await setup(); e.storage.setItem('tapis.log.v1', '"avant\\n"'); initLog(); assert.equal(logEl().textContent, 'avant\n'); done();
});
test('log ajoute une ligne horodatée et enregistre après 800 ms', async () => {
  const e = await setup(); initLog(); log('a', 1, 'b');
  assert.match(logEl().textContent, /a 1 b\n$/); assert.equal(e.storage.getItem('tapis.log.v1'), null);
  tick(800); assert.match(e.storage.getItem('tapis.log.v1'), /a 1 b/); done();
});
test('log garde seulement la fin quand il dépasse 80 000 caractères', async () => {
  await setup(); logEl().textContent = ('x'.repeat(99) + '\n').repeat(900); log('fin');
  assert.ok(logEl().textContent.length < 61000); assert.match(logEl().textContent, /fin\n$/); done();
});
test('dlog n\'écrit que si le journal détaillé est actif', async () => {
  await setup(); initLog(); set.diag = false; dlog('non'); assert.equal(logEl().textContent, '');
  set.diag = true; dlog('oui'); assert.match(logEl().textContent, /oui/); done();
});
