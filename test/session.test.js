import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg, begin, mkProg } from './helpers/prog.js';
import { startRun, pauseRun, stopRun, FEEL_DELAY_MS } from '../src/session.js';
import { initVoice } from '../src/voice.js';
import { ctx, set } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';
import { Vd } from '../src/video.js';
import { save } from '../src/store.js';

const fakeDev = () => { const calls = []; const f = n => async (...a) => { calls.push([n, ...a]); }; return {calls, start: f('start'), stop: f('stop'), pause: f('pause'), setSpeed: f('s'), setIncline: f('i')}; };
const said = e => e.speech.spoken.map(u => u.text);
test('startRun : rien à lancer sans parcours ou avec un parcours vide', async () => {
  const e = await setup(); ctx.progs = []; await startRun(); assert.equal(run.on, false);
  ctx.progs = [mkProg([])]; e.el('psel').value = 't'; await startRun(); assert.equal(run.on, false); done();
});
test('startRun sans tapis : demande confirmation, refus puis acceptation', async () => {
  const e = await setup(); initVoice(); useProg(e); await begin(e, false); assert.equal(run.on, false); assert.match(e.el('dlgt').textContent, /Aucun tapis connecté/);
  set.load = 5; await begin(e); assert.equal(run.on, true); assert.equal(run.load, 5); assert.equal(run.prog.name, 'Test'); assert.notEqual(run.prog, ctx.progs[0]);
  assert.match(said(e)[0], /Test\. 3 minutes, 0 virgule 2 kilomètres, avec 5 kilos de lest/); assert.equal(run.zr, null);
  assert.match(said(e).at(-1), /^Tu peux changer la vitesse et la pente quand tu veux/); done();   // le rappel, dit après l'annonce de la première étape
});
test('startRun avec tapis : consigne de sécurité, démarrage et renvoi de la consigne', async () => {
  const e = await setup(); initVoice(); useProg(e); ctx.dev = fakeDev(); await begin(e, false); assert.match(e.el('dlgt').textContent, /clé de sécurité/); assert.equal(ctx.dev.calls.length, 0);
  await begin(e); assert.deepEqual(ctx.dev.calls[0], ['start']); tick(3500); await flush(); assert.ok(ctx.dev.calls.filter(c => c[0] === 's').length >= 2); done();
});
test('startRun avec zone cardio, étapes courtes et verrou d\'écran refusé', async () => {
  const e = await setup(); initVoice(); const p = useProg(e, [{d: 60, s: 3, i: 0}, {d: 60, s: 3, i: 0}]); set.zone = 'z2'; set.hrmax = 200; set.load = 0;
  e.nav.wakeLock.request = async () => { throw new Error('refusé'); }; await begin(e);
  assert.deepEqual(run.zr, [120, 140]); assert.equal(run.zone, 'z2'); assert.equal(run.nextZ, 60); assert.equal(run.wake, null); assert.ok(said(e).some(t => /Zone cardio : entre 120 et 140/.test(t)));
  assert.equal(p.steps.length, 2); done();
});
test('startRun : zone cardio sur parcours à trois étapes, plan mémorisé', async () => {
  const e = await setup(); const p = useProg(e); p.planKey = '0-1'; set.zone = 'z1'; set.hrmax = 200; await begin(e); assert.equal(run.nextZ, 120); assert.equal(run.planKey, '0-1');
  assert.ok(run.wake); done();
});
test('pauseRun : sans séance, rien', async () => { await setup(); await pauseRun(); assert.equal(run.paused, false); done(); });
test('pauseRun : pause puis reprise, avec le tapis', async () => {
  const e = await setup(); initVoice(); useProg(e); ctx.dev = fakeDev(); await begin(e); ctx.dev.calls.length = 0; tick(2000);
  await pauseRun(); assert.equal(run.paused, true); assert.ok(run.acc >= 2); assert.ok(said(e).includes('Pause.')); assert.deepEqual(ctx.dev.calls.map(c => c[0]), ['pause']);
  await pauseRun(); assert.equal(run.paused, false); assert.ok(said(e).some(t => /^On repart/.test(t))); assert.equal(ctx.dev.calls.at(-1)[0], 'start'); done();
});
test('pauseRun silencieuse et reprise sans tapis', async () => {
  const e = await setup(); initVoice(); useProg(e); await begin(e); const n = said(e).length; await pauseRun(true); assert.equal(run.paused, true); assert.equal(said(e).length, n);
  await pauseRun(); assert.equal(run.paused, false); assert.equal(e.el('lost').hidden, true); done();
});
test('Stop dans les dernières minutes : la séance compte comme allée au bout (rien à reprendre à l\'accueil)', async () => {
  const e = await setup(); initVoice(); const p = useProg(e, [{d: 600, s: 4, i: 0}]); ctx.dev = fakeDev(); e.storage.setItem('tapis.lastDone', '"x"');
  await begin(e); tick(3 * 60000); await stopRun(false); assert.equal(e.storage.getItem('tapis.lastDone'), null, 'arrêtée au milieu : à reprendre');
  const f = await setup(); initVoice(); useProg(f, [{d: 600, s: 4, i: 0}]); ctx.dev = fakeDev(); await begin(f); tick(8.5 * 60000); await stopRun(false);
  assert.equal(f.storage.getItem('tapis.lastDone'), JSON.stringify(p.id), '1 min 30 avant la fin'); done();
});
test('stopRun : sans séance, rien', async () => { await setup(); await stopRun(false); assert.equal(run.on, false); done(); });
test('stopRun avant une minute : séance non enregistrée', async () => {
  const e = await setup(); initVoice(); useProg(e); ctx.dev = fakeDev(); await begin(e); tick(5000); await stopRun(false);
  assert.equal(run.on, false); assert.equal(ctx.hist.length, 0); assert.match(e.el('stepnow').innerHTML, /Séance arrêtée/); assert.doesNotMatch(e.el('stepnow').innerHTML, /enregistrée/);
  assert.equal(ctx.dev.calls.at(-1)[0], 'stop'); assert.equal(e.storage.getItem('tapis.cur'), null); done();
});
test('stopRun après une minute : enregistrée, bilan avec dénivelé et fréquence cardiaque', async () => {
  const e = await setup(); initVoice(); useProg(e); await begin(e); live.speed = 4; live.incline = 10; live.hrS = 120; live.hrSAt = Date.now();
  for (let k = 0; k < 40; k++) { live.hrSAt = Date.now(); tick(2000); } await stopRun(false);
  assert.equal(ctx.hist.length, 1); assert.match(e.el('stepnow').innerHTML, /enregistrée/); assert.match(e.el('stepnow').innerHTML, /♥ 120 moy\./);
  assert.ok(said(e).some(t => /mètres de dénivelé\./.test(t) && /Fréquence cardiaque moyenne : 120/.test(t))); done();
});
test('stopRun : parcours terminé, verrou d\'écran qui échoue à se libérer', async () => {
  const e = await setup(); initVoice(); useProg(e); await begin(e); run.wake = {release: async () => { throw new Error('x'); }}; tick(181000); await flush();
  assert.equal(run.on, false); assert.equal(run.wake, null); assert.ok(said(e).some(t => /^Parcours terminé, bravo/.test(t))); assert.equal(ctx.hist[0].done, true);
  assert.equal(e.el('feeldlg').open, false); tick(FEEL_DELAY_MS); assert.equal(e.el('feeldlg').open, true); done();
});
test('avec une vidéo, la séance passe en plein écran puis en sort à l\'arrêt', async () => {
  const e = await setup(); const { Vd } = await import('../src/video.js'); Vd.cur = {id: 'v', type: 'video'}; useProg(e); await begin(e); assert.equal(e.el('vwrap').classList.contains('theater'), true);
  await stopRun(false); assert.equal(e.el('vwrap').classList.contains('theater'), false); Vd.cur = null; done();
});
test('démarrage avec une vidéo déjà commencée : proposition de reprendre ou de recommencer', async () => {
  const e = await setup(); useProg(e); const v = e.el('vid');
  for (const reprendre of [true, false]) {
    save('tapis.vpos.v1', {f: 90}); Object.assign(Vd, {cur: {id: 'f', type: 'video', name: 'Film'}}); v.currentTime = 0;
    const p = startRun(); await flush(); e.el('dlgok').onclick(); await flush(); assert.match(e.el('dlgt').textContent, /Reprendre la vidéo à 01:30/); assert.equal(e.el('dlgok').textContent, 'Reprendre'); assert.equal(e.el('dlgno').textContent, 'Recommencer');
    e.el(reprendre ? 'dlgok' : 'dlgno').onclick(); await p; await flush(); assert.equal(v.currentTime, reprendre ? 90 : 0); assert.equal(Vd.at(), reprendre ? 90 : 0); await stopRun(); await flush(); Vd.cur = null; Vd.forget();
  }
  done();
});
test('mesure anonyme : séance lancée puis terminée, avec son type, sa durée arrondie et le genre de tapis', async () => {
  const e = await setup(); const sent = []; globalThis.umami = {track: (n, d) => sent.push([n, d])};
  useProg(e); ctx.dev = fakeDev(); await begin(e);
  assert.deepEqual(sent[0], ['séance lancée', {type: 'programme', tapis: 'vrai tapis', reprise: 'non'}]);
  await stopRun(true); await flush();
  assert.deepEqual(sent.at(-1), ['séance terminée', {type: 'programme', durée: 'moins de 10 min', 'au bout': 'oui', tapis: 'vrai tapis'}]);
  delete globalThis.umami; done();
});
