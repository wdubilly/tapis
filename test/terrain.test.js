import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { encode, fakeTiles } from './helpers/tiles.js';
import { DEM, height, pixel, relief } from '../src/terrain.js';

const W = 256 * 2 ** 12;                                   // largeur du monde en pixels au zoom 12
const lonAt = px => (2048 * 256 + px) / W * 360 - 180;    // longitude du pixel px de la tuile x = 2048 (à l'équateur)
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, a + ' ≠ ' + b);

test('pixel : projection Web Mercator au zoom 12 (centre du monde, symétrie nord / sud, bord est)', () => {
  assert.deepEqual(pixel(0, 0), [W / 2, W / 2]); near(pixel(0, 180)[0], W); near(pixel(45, 0)[1] + pixel(-45, 0)[1], W);
  assert.ok(pixel(85.05, 0)[1] < 100); assert.equal(Math.floor(pixel(43.416, 6.422)[0] / 256), 2121);   // Vidauban, Var
});
test('height : altitude codée en Terrarium (rouge × 256 + vert + bleu / 256 − 32768), y compris sous la mer', () => {
  near(height(encode(() => 123.5), 0), 123.5, .01); near(height(encode(() => -10), 0), -10, .01); near(height([128, 0, 0], 0), 0);
});
test('relief : une seule demande par tuile, au zoom 12 ; altitude interpolée entre pixels, bords de tuile tenus', async () => {
  await setup(); const {urls} = fakeTiles((x, y) => x * 10 + y);
  const out = await relief([[0, lonAt(100.5)], [0, lonAt(100.75)], [0, lonAt(0.2)], [0, lonAt(255.9)], [0, lonAt(300)]]);
  assert.deepEqual(urls, [DEM.replace('{z}', 12).replace('{x}', 2048).replace('{y}', 2048), DEM.replace('{z}', 12).replace('{x}', 2049).replace('{y}', 2048)]);
  near(out[0][2], 1000, .01); near(out[1][2], 1002.5, .01); near(out[2][2], 0, .01); near(out[3][2], 2550, .01); near(out[4][2], 435, .01);
  assert.deepEqual(out[0].slice(0, 2), [0, lonAt(100.5)]); done();
});
test('relief : tuile absente, réseau coupé ou image illisible → message clair', async () => {
  await setup(); fakeTiles(); globalThis.fetch = async () => ({ok: false, status: 404});
  await assert.rejects(relief([[45, 6], [45.001, 6]]), /relief introuvable\. Vérifie la connexion internet/);
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); }; await assert.rejects(relief([[45, 6]]), /relief introuvable/);
  fakeTiles(); globalThis.createImageBitmap = async () => { throw new Error('image'); }; await assert.rejects(relief([[45, 6]]), /relief introuvable/); done();
});
