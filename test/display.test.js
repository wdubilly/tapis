import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { useProg, mkProg } from './helpers/prog.js';
import { ui, segs, gaugeUi, fillSelect } from '../src/display.js';
import { ctx } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';
import { FTMS } from '../src/ftms.js';

const on = (e, extra = {}) => { const p = useProg(e); Object.assign(run, {on: true, paused: false, prog: p, idx: 1, t0: Date.now(), acc: 70}, extra); return p; };
test('à l\'arrêt : valeurs à zéro, bouton Démarrer, curseurs bloqués', async () => {
  const e = await setup(); useProg(e); ui();
  assert.equal(e.el('rem').textContent, '03:00'); assert.equal(e.el('go').textContent, 'Démarrer'); assert.equal(e.el('halt').disabled, true);
  assert.equal(e.el('stp').textContent, '–/3'); assert.equal(e.el('spdT').textContent, 'cible –'); assert.equal(e.el('hr').textContent, '–'); assert.equal(e.el('sm').disabled, true);
  assert.equal(e.el('psel').disabled, false); assert.match(e.el('gi').innerHTML, /Première étape/); done();
});
test('aucun parcours : rien à afficher', async () => {
  const e = await setup(); ctx.progs = []; e.el('rem').textContent = 'x'; ui(); assert.equal(e.el('rem').textContent, 'x'); done();
});
test('en séance : étape, cibles, commentaire du coach, bouton Pause', async () => {
  const e = await setup(); on(e, {s: 4, i: 5}); live.speed = 3.8; live.incline = 4.6; ui();
  assert.equal(e.el('go').textContent, 'Pause'); assert.equal(e.el('stp').textContent, '2/3'); assert.equal(e.el('spd').textContent, '3,8'); assert.equal(e.el('inc').textContent, '5');   // mesure qui n'a jamais bougé (tapis qui annonce une pente figée) : la consigne comptée
  assert.equal(e.el('spdT').textContent, 'cible 4,0 km/h'); assert.equal(e.el('incT').textContent, 'cible 5 %'); assert.equal(e.el('stepnow').innerHTML, '');
  run.idx = 0; ui(); assert.match(e.el('stepnow').innerHTML, /<q>Allez<\/q>/); const html = e.el('stepnow').innerHTML; e.el('stepnow').innerHTML = 'garde'; ui(); assert.equal(e.el('stepnow').innerHTML, 'garde'); assert.ok(html);
  run.paused = true; ui(); assert.match(e.el('stepnow').innerHTML, /En pause/); assert.equal(e.el('go').textContent, 'Reprendre'); assert.equal(e.el('sm').disabled, true); done();
});
test('en séance sans mesure du tapis : on affiche la consigne ; étape inconnue ignorée', async () => {
  const e = await setup(); on(e, {s: 4.5, i: 3}); ui(); assert.equal(e.el('spd').textContent, '4,5'); assert.equal(e.el('inc').textContent, '3');
  run.idx = 9; ctx.lastStep = null; e.el('stepnow').innerHTML = 'intact'; ui(); assert.equal(e.el('stepnow').innerHTML, 'intact'); done();
});
test('distance du tapis (FTMS) pendant la séance, sinon distance calculée', async () => {
  const e = await setup(); on(e); run.dist = 1.5; live.dist = 2.25; ctx.dev = FTMS; ui(); assert.equal(e.el('dist').textContent, '2,25 km');
  ctx.dev = null; ui(); assert.equal(e.el('dist').textContent, '1,50 km'); done();
});
test('cœur : flèches selon la zone, sans zone ou sans pouls', async () => {
  const e = await setup(); on(e, {zr: [110, 130]}); const hr = v => { live.hrT = v; live.hrTAt = Date.now(); };
  hr(140); ui(); assert.equal(e.el('hr').textContent, '140 ▲'); assert.equal(e.el('hrL').textContent, 'Cœur 110–130');
  hr(100); ui(); assert.equal(e.el('hr').textContent, '100 ▼'); hr(120); ui(); assert.equal(e.el('hr').textContent, '120 ✓');
  run.zr = null; ui(); assert.equal(e.el('hr').textContent, '120'); assert.equal(e.el('hrL').textContent, 'Cœur'); done();
});
test('la scène n\'est dessinée que si l\'onglet Séance est visible', async () => {
  const e = await setup(); useProg(e); e.el('v-run').hidden = true; ui(); assert.equal(e.el('scn').innerHTML, ''); e.el('v-run').hidden = false; ui(); assert.match(e.el('scn').innerHTML, /linearGradient/); done();
});
test('jauge : étape en cours, parcours terminé, dernière étape, alerte des 10 dernières secondes', async () => {
  const e = await setup(); const p = on(e, {idx: 0, acc: 55}); gaugeUi(p, 55, 0);
  assert.match(e.el('gi').innerHTML, /Étape 1 \/ 3/); assert.match(e.el('gi').innerHTML, /Ensuite : 4,0 km\/h/); assert.equal(e.el('gauge').classes.has('soon'), true);
  run.idx = 2; gaugeUi(p, 120, 2); assert.match(e.el('gi').innerHTML, /Dernière étape/); assert.equal(e.el('gauge').classes.has('soon'), false);
  Object.assign(run, {on: false, acc: 180}); gaugeUi(p, 180, -1); assert.match(e.el('gi').innerHTML, /Parcours terminé/); assert.match(e.el('gi').innerHTML, /Bravo/);
  gaugeUi({steps: []}, 0, 0); done();
});
test('frise : durées, pentes et étape en cours', async () => {
  await setup(); const p = mkProg(); run.on = true; const tall = segs(p, 70, true), flat = segs(p, 70, false);
  assert.equal((tall.match(/class="cur"/g) || []).length, 1); assert.match(tall, /height:100%/); assert.match(flat, /height:100%/); assert.match(tall, /flex:60 1 0/);
  run.on = false; assert.doesNotMatch(segs(p, 70, true), /cur/); done();
});
test('fillSelect : liste les parcours et retrouve le dernier choisi', async () => {
  const e = await setup(); e.storage.setItem('tapis.last', '"c3"'); fillSelect();
  assert.match(e.el('psel').innerHTML, /Sentier forestier \(30:00\)/); assert.equal(e.el('psel').value, 'c3');
  e.el('psel').value = 'inconnu'; fillSelect(); assert.equal(e.el('psel').value, 'inconnu'); done();
});
