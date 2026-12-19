import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { debugShow, initDebug } from '../src/debug.js';
import { initVoice, V } from '../src/voice.js';
import { live } from '../src/live.js';
import { run } from '../src/runstate.js';
import { set } from '../src/store.js';

test('mode débogage : l\'appli et le tapis côte à côte pendant la séance, la voix notée au journal', async () => {
  const e = await setup(); initVoice(); initDebug(); Object.assign(run, {on: true, paused: false, s: 5, i: 2, su: .5, tu: -1, cmdAt: 1000});
  live.speed = 1; live.incline = null; debugShow(5000); assert.equal(e.el('dbg').hidden, true, 'désactivé : caché');
  set.debug = true; debugShow(5000); const txt = e.el('dbg').textContent;
  assert.match(txt, /Appli : 5,0 km\/h · 2,0 % \(à la main \+0,5 km\/h, -1,0 %\)/); assert.match(txt, /Tapis : 1,0 km\/h · — %/); assert.match(txt, /il y a 4 s$/);
  run.paused = true; delete run.cmdAt; run.su = 0; run.s = null; debugShow(5000); assert.match(e.el('dbg').textContent, /il y a — · en pause/); assert.match(e.el('dbg').textContent, /à la main 0,0 km/);
  run.s = 5; V.say('Allez !'); assert.match(e.el('log').textContent, /Voix : Allez ! \| appli 5,0 \| tapis 1,0/);
  set.debug = false; V.say('Encore.'); assert.doesNotMatch(e.el('log').textContent, /Encore/); run.on = false; debugShow(); assert.equal(e.el('dbg').hidden, true);
  V.onSay = null; done();
});
