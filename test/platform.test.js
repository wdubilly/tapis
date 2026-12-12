import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { platform, adaptPlatform } from '../src/platform.js';

test('platform : iPhone, iPad récent (se présente comme un Mac tactile), Android, ordinateur', async () => {
  await setup({ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17)'}); assert.deepEqual(platform(), {ios: true, android: false});
  await setup({ua: 'Mozilla/5.0 (Linux; Android 14) Chrome'}); assert.deepEqual(platform(), {ios: false, android: true});
  await setup({ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)'}); assert.deepEqual(platform(), {ios: false, android: false});
  navigator.maxTouchPoints = 5; assert.equal(platform().ios, true); navigator.maxTouchPoints = 0; done();
});
test('adaptPlatform : la note sur le volume n\'apparaît que sur iPhone', async () => {
  const e = await setup({ua: 'iPhone Safari'}); adaptPlatform(); assert.equal(e.el('iosnote').hidden, false);
  const f = await setup({ua: 'Android Chrome'}); adaptPlatform(); assert.equal(f.el('iosnote').hidden, true); done();
});
