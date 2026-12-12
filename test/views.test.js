import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { loadViews } from '../src/views.js';

test('loadViews : les cinq écrans sont chargés en parallèle', async () => {
  const e = await setup(); const urls = []; globalThis.fetch = async u => { urls.push(u); return {ok: true, text: async () => '<i>' + u + '</i>'}; };
  await loadViews(); assert.deepEqual(urls.sort(), ['views/dev.html', 'views/hist.html', 'views/media.html', 'views/prog.html', 'views/reg.html', 'views/run.html']); assert.equal(e.el('v-run').innerHTML, '<i>views/run.html</i>'); done();
});
test('loadViews : écran introuvable', async () => {
  await setup(); globalThis.fetch = async u => ({ok: !u.includes('hist'), text: async () => ''}); await assert.rejects(loadViews(), /écran hist introuvable/); done();
});
