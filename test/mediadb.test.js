import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { DB } from '../src/mediadb.js';

test('put, get et del passent par la base IndexedDB', async () => {
  const e = await setup(); DB.db = null; await DB.put('a', 'blob-a'); assert.equal(e.idb.data.get('a'), 'blob-a'); assert.equal(await DB.get('a'), 'blob-a'); await DB.del('a'); assert.equal(await DB.get('a'), undefined); done();
});
test('la base n\'est ouverte qu\'une fois', async () => {
  const e = await setup(); DB.db = null; let n = 0; const o = indexedDB.open; indexedDB.open = (...a) => { n++; return o.apply(indexedDB, a); };
  await Promise.all([DB.put('a', 1), DB.get('a')]); await DB.get('a'); assert.equal(n, 1); assert.ok(e.idb.db.created); indexedDB.open = o; done();
});
test('erreur d\'ouverture, puis erreur de transaction', async () => {
  await setup({idb: {openError: true}}); DB.db = null; await assert.rejects(DB.get('a'), /ouverture/); done();
});
test('erreur de transaction', async () => {
  await setup({idb: {txError: true}}); DB.db = null; await assert.rejects(DB.put('a', 1), /transaction/); done();
});
