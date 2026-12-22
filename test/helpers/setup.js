import './preload.js';
// Préparation commune : horloge simulée, faux navigateur et état remis à zéro avant chaque test.
import { mock } from 'node:test';
import { installEnv } from './env.js';
import { resetAll } from './reset.js';
import { loadLang } from '../../src/i18n.js';

export const T0 = 1700000000000;
export async function setup(o = {}) {
  mock.timers.reset();
  mock.timers.enable({apis: ['setTimeout', 'setInterval', 'Date'], now: o.now ?? T0});
  const e = installEnv(o);
  resetAll(); await loadLang('en');   // l'anglais, chargé à la demande dans l'appli
  return e;
}
export const tick = ms => mock.timers.tick(ms);
export const done = () => mock.timers.reset();
export { flush } from './reset.js';
