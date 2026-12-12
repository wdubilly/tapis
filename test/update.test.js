import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { reloadOnUpdate } from '../src/update.js';
import { run } from '../src/runstate.js';

const sw = controller => { const s = {controller, fire: null, addEventListener(t, f) { assert.equal(t, 'controllerchange'); s.fire = f; }}; navigator.serviceWorker = s; return s; };
test('mise à jour : la page se recharge quand une nouvelle version prend la main', async () => {
  await setup(); let n = 0; location.reload = () => { n++; }; run.on = false;
  let s = sw({}); reloadOnUpdate(); s.fire(); assert.equal(n, 1);
  s = sw(null); reloadOnUpdate(); s.fire(); assert.equal(n, 1); // première installation : rien à recharger
  s = sw({}); run.on = true; reloadOnUpdate(); s.fire(); assert.equal(n, 1); // jamais pendant une séance
  run.on = false; delete navigator.serviceWorker; done();
});
