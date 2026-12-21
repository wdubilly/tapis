import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { planNext, sessName, planDone, preparePlan, renderToday, renderPlan, missed, shiftPlan, planReport, PICK } from '../src/plan.js';
import { ctx, set } from '../src/store.js';
import { weekStart } from '../src/history.js';
import { PLANS } from '../src/plans.js';

const WK = 6048e5;
const plan = (id = 'reprise', weeks = 0, done = [], extra = {}) => { ctx.plan = {id, start: weekStart(Date.now()) - weeks * WK, load0: 0, done, ...extra}; };
test('planNext : sans plan, en cours, bouclé, terminé, avec lest', async () => {
  await setup(); assert.equal(planNext(), null);
  plan(); let n = planNext(); assert.equal(n.w, 0); assert.equal(n.idx, 0); assert.equal(n.load, null); assert.equal(n.ss.length, 3);
  plan('reprise', 0, ['0-0', '0-2']); assert.equal(planNext().idx, 1); plan('reprise', 0, ['0-0', '0-1', '0-2']); assert.equal(planNext().idx, -1);
  plan('reprise', 4); n = planNext(); assert.equal(n.end, true); assert.equal(n.P, PLANS.reprise);
  plan('lest', 2, [], {load0: 6}); assert.equal(planNext().load, 8); plan('lest', 1); assert.equal(planNext().load, 6); done();
});
test('sessName', () => assert.equal(sessName([30, 1, 'cotes']), 'Côtes · 30 min · moyenne'));
test('planDone : coche une seule fois, sauvegarde et rafraîchit', async () => {
  const e = await setup(); planDone('0-0'); assert.equal(ctx.plan, null); plan(); e.el('today').hidden = true; planDone('0-0'); planDone('0-0');
  assert.deepEqual(ctx.plan.done, ['0-0']); assert.equal(e.el('today').hidden, false); assert.match(e.storage.getItem('tapis.plan.v1') || '', /0-0/); done();
});
test('renderToday : sans plan, séance suivante (avec ou sans lest), semaine bouclée, plan terminé', async () => {
  const e = await setup(); renderToday(); assert.equal(e.el('today').hidden, true);
  plan(); renderToday(); assert.match(e.el('today').innerHTML, /semaine 1\/4 · séance 1\/3/); assert.doesNotMatch(e.el('today').innerHTML, /lest/); assert.match(e.el('today').innerHTML, /data-prep/);
  plan('lest', 0, [], {load0: 5}); renderToday(); assert.match(e.el('today').innerHTML, /lest 5 kg/);
  plan('reprise', 0, ['0-0', '0-1', '0-2']); renderToday(); assert.match(e.el('today').innerHTML, /Semaine 1 du plan bouclée/); plan('reprise', 9); renderToday(); assert.match(e.el('today').innerHTML, /Plan terminé/); done();
});
test('renderPlan : choix d\'un plan, description et lest de départ', async () => {
  const e = await setup(); ctx.plan = null; PICK.id = 'rando'; renderPlan(); let h = e.el('plan').innerHTML;
  assert.match(h, /Training mood<small>Plan sur plusieurs jours/); assert.match(h, /data-plpick="rando" aria-pressed="true"><b>Préparer une randonnée en montagne<\/b><span class="mute">3 séances par semaine/);
  assert.match(h, /<span class="plmeta">6 sem\. · 3 séances par semaine <span class="ftag l1">moyenne<\/span><\/span>/); assert.match(h, /data-plpick="reprise" aria-pressed="false">.*<span class="ftag l0">facile</);
  assert.match(h, /data-plgo="1">Commencer « Préparer une randonnée en montagne » cette semaine/); assert.doesNotMatch(h, /plload/, 'sans lest : pas de champ');
  PICK.id = 'lest'; renderPlan(); assert.match(e.el('plan').innerHTML, /id="plload"/); assert.equal(e.el('pplan').hidden, true, 'pas de plan : rien à l\'accueil'); PICK.id = 'rando'; done();
});
test('renderPlan : plan en cours, séances faites, prochaine séance, bouton selon l\'état', async () => {
  const e = await setup(); plan('lest', 1, ['1-0']); renderPlan(); const h = e.el('plan').innerHTML;
  assert.match(h, /^<h2>Training mood<small>Marche lestée progressive<\/small><\/h2><div class="plprog" role="img" aria-label="1 séances sur 18"><i class=""><\/i><i class="nx"><\/i><i class=""><\/i>/);
  assert.match(h, /Semaine 2 sur 6 · 1 séances sur 18/); assert.match(h, /lest conseillé 6 kg/); assert.match(h, /<li class="ok"><span class="grow">Plat varié · 38 min<\/span><span class="ftag l1">moyenne<\/span><\/li>/);
  assert.match(h, /<li class="nx"><span class="grow">Côtes · 33 min<\/span><span class="ftag l0">facile<\/span><button class="pri" data-prep="1"/); assert.match(h, /class="linkstop" data-plstop="1">Arrêter le plan/); assert.match(h, /class="pri wide" data-prep="1">Préparer la prochaine/);
  assert.equal(e.el('pplan').hidden, false); assert.equal(e.el('pplan').innerHTML, '▶ Marche lestée progressive : <span>Côtes · 33 min</span>', 'accueil : la séance du jour');
  plan('reprise', 0, ['0-0', '0-1', '0-2']); renderPlan(); assert.doesNotMatch(e.el('plan').innerHTML, /Préparer la prochaine/); assert.match(e.el('plan').innerHTML, /Semaine 1 du plan bouclée/); assert.match(e.el('plan').innerHTML, /<i class="ok"><\/i>/);
  assert.equal(e.el('pplan').hidden, true, 'semaine bouclée : rien à l\'accueil');
  plan('reprise', 0); renderPlan(); assert.doesNotMatch(e.el('plan').innerHTML, /lest conseillé/);
  plan('reprise', 9, ['0-0']); ctx.hist = [{at: ctx.plan.start + 1, plan: '0-0', km: 3.25, climb: 40.4, kcal: 150.6, feel: 2}, {at: ctx.plan.start + 2, plan: '0-1', feel: 2}, {at: ctx.plan.start + 3, km: 9}, {at: ctx.plan.start - 1, plan: '0-0', km: 9}];
  renderPlan(); assert.match(e.el('plan').innerHTML, /Plan terminé, bravo !<\/b> 2 séances, 3,3 km, 40 m de dénivelé, 151 kcal\. 🙂 2/); ctx.hist = []; assert.match(e.el('plan').innerHTML, /class="pri wide" data-plstop="1">Choisir un autre plan/); done();
});
test('preparePlan : sans plan, plan terminé ou semaine bouclée : rien', async () => {
  await setup(); const n = ctx.progs.length; preparePlan(); plan('reprise', 9); preparePlan(); plan('reprise', 0, ['0-0', '0-1', '0-2']); preparePlan(); assert.equal(ctx.progs.length, n); done();
});
test('preparePlan : crée le parcours « plan », puis le remplace ; lest appliqué', async () => {
  const e = await setup(); plan('lest', 1, [], {load0: 5}); e.el('psel').onchange = () => { e.called = true; }; preparePlan();
  assert.equal(ctx.progs[0].id, 'plan'); assert.equal(ctx.progs[0].planKey, '1-0'); assert.match(ctx.progs[0].name, /^Plan S2 · /); assert.equal(set.load, 6); assert.equal(e.el('pload').value, 6);
  assert.equal(e.el('psel').value, 'plan'); assert.ok(e.called); const n = ctx.progs.length; plan('reprise', 0, ['0-0']); preparePlan(); assert.equal(ctx.progs.length, n); assert.equal(ctx.progs[0].planKey, '0-1'); done();
});
test('séances de chaque plan : durées croissantes, difficulté progressive, types valides', async () => {
  await setup(); for (const P of Object.values(PLANS)) for (let w = 0; w < Math.min(P.w, 12); w++) { const ss = P.s(w); assert.ok(ss.length >= 3 && ss.length <= 5); for (const [m, l, t, n] of ss) { assert.ok((m >= 20 || n >= 3000) && l >= 0 && l <= 2); assert.ok(['plat', 'prog', 'cotes', 'inter'].includes(t)); } }
  assert.equal(PLANS.reprise.s(3)[2][1], 1); assert.equal(PLANS.lest.s(4)[1][1], 1); assert.equal(PLANS.rando.s(5)[2][1], 2); done();
});
test('nouveaux plans : 10 km atteints la dernière semaine, entretien sans fin et qui varie', async () => {
  const e = await setup(); assert.equal(PLANS.dixkm.s(5)[2][0], 100); assert.equal(PLANS.perte.s(0).length, 4); assert.equal(PLANS.pas.s(0).length, 5);
  assert.notEqual(PLANS.entretien.s(0)[1][2], PLANS.entretien.s(1)[1][2]); plan('entretien', 30); assert.equal(planNext().end, undefined);
  renderToday(); assert.match(e.el('today').innerHTML, /semaine 31\/∞/); renderPlan(); assert.match(e.el('plan').innerHTML, /<p class="mute plcount">0 séances faites<\/p>/);
  ctx.plan = null; renderPlan(); assert.match(e.el('plan').innerHTML, /data-plpick="entretien"[^]*sans fin · 3 séances par semaine/); assert.match(e.el('plan').innerHTML, /Perte de poids<\/b>[^]*8 sem\. · 4 séances par semaine/); done();
});
test('séances manquées la semaine d\'avant : le plan propose de se décaler d\'une semaine', async () => {
  const e = await setup(); plan('reprise', 0); assert.equal(missed(planNext()), 0);
  plan('reprise', 1, ['0-0']); assert.equal(missed(planNext()), 2); renderPlan(); assert.match(e.el('plan').innerHTML, /2 séance\(s\) manquée\(s\).*data-plshift/);
  const start = ctx.plan.start; shiftPlan(); assert.equal(ctx.plan.start, start + WK); assert.equal(planNext().w, 0); assert.equal(planNext().idx, 1);
  plan('reprise', 1, ['0-0', '0-1', '0-2']); renderPlan(); assert.doesNotMatch(e.el('plan').innerHTML, /data-plshift/);
  ctx.hist = []; assert.equal(planReport(), '0 séances, 0,0 km, 0 m de dénivelé, 0 kcal.'); done();
});
test('plan 10 000 pas : séances au nombre de pas, jusqu\'à 10 000 d\'un coup ; préparées à ce compte', async () => {
  const e = await setup(); assert.equal(Math.max(...PLANS.pas.s(3).map(x => x[3])), 10000); assert.match(sessName([0, 0, 'plat', 10000]), /^10\s000 pas · facile$/u);
  plan('pas', 0); e.el('psel').onchange = () => {}; preparePlan(); assert.equal(ctx.progs[0].stopSteps, 3000); assert.match(ctx.progs[0].name, /^Plan S1 · 3\s000 pas/u); done();
});
