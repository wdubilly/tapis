import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { FLASH_MS, flash } from '../src/flash.js';

test('montrer un instant puis replier : la classe part après le délai, un nouvel appel le relance ; sans élément, rien', async () => {
  const e = await setup(), el = e.el('mbar');
  flash(null); flash(el); assert.ok(el.classList.contains('fresh'));
  tick(FLASH_MS - 100); flash(el); tick(200); assert.ok(el.classList.contains('fresh'));
  tick(FLASH_MS); assert.equal(el.classList.contains('fresh'), false);
  flash(el, 50, 'all'); assert.ok(el.classList.contains('all')); tick(60); assert.equal(el.classList.contains('all'), false); done();
});
