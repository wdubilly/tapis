import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { planNext, sessName, planDone, preparePlan, renderToday, renderPlan } from '../src/plan.js';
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
  const e = await setup(); e.el('plsel').value = 'rando'; renderPlan(); assert.match(e.el('plan').innerHTML, /Plan d'entraînement/); assert.equal(e.el('pldesc').textContent, PLANS.rando.d); assert.match(e.el('plan').innerHTML, /data-plgo/);
  e.el('plsel').value = 'lest'; e.el('plsel').onchange(); assert.equal(e.el('pldesc').textContent, PLANS.lest.d); assert.equal(e.el('pll0').hidden, false);
  e.el('plsel').value = 'rando'; e.el('plsel').onchange(); assert.equal(e.el('pll0').hidden, true); done();
});
test('renderPlan : plan en cours, séances faites, prochaine séance, bouton selon l\'état', async () => {
  const e = await setup(); plan('lest', 1, ['1-0']); renderPlan(); const h = e.el('plan').innerHTML;
  assert.match(h, /Plan : Marche lestée/); assert.match(h, /lest conseillé 6 kg/); assert.match(h, /<li class="ok">/); assert.match(h, /<li class="nx">/); assert.match(h, /Arrêter le plan/); assert.match(h, /Préparer la prochaine/);
  plan('reprise', 0, ['0-0', '0-1', '0-2']); renderPlan(); assert.doesNotMatch(e.el('plan').innerHTML, /Préparer la prochaine/);
  plan('reprise', 0); renderPlan(); assert.doesNotMatch(e.el('plan').innerHTML, /lest conseillé/);
  plan('reprise', 9, ['0-0']); renderPlan(); assert.match(e.el('plan').innerHTML, /Plan terminé, bravo !<\/b> 1 séances faites/); assert.match(e.el('plan').innerHTML, /Choisir un autre plan/); done();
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
  await setup(); for (const P of Object.values(PLANS)) for (let w = 0; w < P.w; w++) { const ss = P.s(w); assert.equal(ss.length, 3); for (const [m, l, t] of ss) { assert.ok(m >= 20 && l >= 0 && l <= 2); assert.ok(['plat', 'prog', 'cotes'].includes(t)); } }
  assert.equal(PLANS.reprise.s(3)[2][1], 1); assert.equal(PLANS.lest.s(4)[1][1], 1); assert.equal(PLANS.rando.s(5)[2][1], 2); done();
});
