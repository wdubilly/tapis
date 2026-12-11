import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { AudioCtx } from './helpers/media.js';
import { detectBpm } from '../src/bpm.js';

const file = { arrayBuffer: async () => new ArrayBuffer(8) };
// signal de 40 s avec une impulsion à chaque temps d'un tempo donné
const clicks = (bpm, pat = [1]) => { const sr = 8000, d = new Float32Array(sr * 40), step = Math.round(sr * 60 / bpm); for (let i = 0, n = 0; i < d.length - 400; i += step, n++) for (let j = 0; j < 400; j++) d[i + j] = pat[n % pat.length]; return {duration: 40, sampleRate: sr, getChannelData: () => d}; };
test('tempo détecté sur un signal régulier', async () => {
  await setup(); AudioCtx.decoded = clicks(120); const b = await detectBpm(file); assert.ok(Math.abs(b - 120) <= 5, 'tempo ' + b); done();
});
test('tempo trop lent ou trop rapide : ramené entre 80 et 160', async () => {
  await setup(); AudioCtx.decoded = clicks(64); let b = await detectBpm(file); assert.ok(b >= 80 && b <= 160, 'tempo ' + b);
  AudioCtx.decoded = clicks(178, [1, 1, 0, 0]); b = await detectBpm(file); assert.equal(b, 90); done();
});
test('silence : aucun tempo', async () => {
  await setup(); AudioCtx.decoded = {duration: 4, sampleRate: 1000, getChannelData: () => new Float32Array(4000)}; assert.equal(await detectBpm(file), 0); done();
});
test('webkitAudioContext, fermeture absente, décodage impossible', async () => {
  const e = await setup(); AudioCtx.decoded = null; const ctor = globalThis.AudioContext; globalThis.AudioContext = undefined; globalThis.webkitAudioContext = class extends ctor { constructor() { super(); this.close = undefined; } };
  assert.equal(await detectBpm(file), 0); globalThis.AudioContext = ctor; AudioCtx.fail = true; assert.equal(await detectBpm(file), 0); assert.ok(e); delete globalThis.webkitAudioContext; AudioCtx.decoded = null; done();
});
