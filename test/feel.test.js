import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { FEELS, bindFeel, feel, feelHtml, feelIcon, feelTip, planAdjust } from '../src/feel.js';
import { preparePlan } from '../src/plan.js';
import { weekStart } from '../src/history.js';
import { ctx, load } from '../src/store.js';

const sess = (at, o = {}) => ({id: 's' + at, at, name: 'Côtes', ...o});
test('ressenti : quatre choix, noté sur la séance qui vient de finir, montré dans l\'historique', async () => {
  const e = await setup(); ctx.hist = []; ctx.plan = null; assert.equal(feel(2), '');
  assert.equal((feelHtml().match(/data-feel/g) || []).length, 4); assert.match(feelHtml(), /Comment c/);
  ctx.hist = [sess(2), sess(1)]; assert.equal(feel(2), 'Noté. Bonne séance !'); assert.equal(ctx.hist[0].feel, 2); assert.equal(load('tapis.history.v1')[0].feel, 2);
  assert.equal(feelIcon(ctx.hist[0]), FEELS[1][0]); assert.equal(feelIcon(ctx.hist[1]), '');
  bindFeel(); const el = e.el('feel'); el.onclick({target: {closest: () => null}}); el.onclick({target: {closest: () => ({dataset: {feel: '4'}})}});
  assert.match(el.innerHTML, /baisser la vitesse ou la pente/); assert.equal(ctx.hist[0].feel, 4);
  e.el('feel').remove?.(); done();
});
test('coach : au départ du même parcours, le conseil tiré du dernier ressenti', async () => {
  await setup(); ctx.hist = [sess(3, {name: 'Autre', feel: 4}), sess(2, {feel: 1}), sess(1, {feel: 4})];
  assert.match(feelTip('Côtes'), /facile : tu peux monter d'un cran/); assert.match(feelTip('Autre'), /trop dur/); assert.equal(feelTip('Plat'), '');
  ctx.hist[1].feel = 2; assert.equal(feelTip('Côtes'), ''); done();
});
test('plan : deux séances trop dures de suite → un niveau de moins, deux faciles → un de plus, au plus un cran', async () => {
  await setup(); ctx.plan = null; assert.equal(planAdjust(), 0);
  ctx.plan = {id: 'reprise', start: weekStart(Date.now()), load0: 0, done: []}; ctx.hist = [sess(10, {plan: '0-0'})];
  assert.equal(feel(4), 'Noté. La prochaine fois, n\'hésite pas à baisser la vitesse ou la pente.'); assert.equal(ctx.plan.adj, undefined);   // une seule : on attend
  ctx.hist.unshift(sess(20, {plan: '0-1'})); assert.match(feel(4), /plus faciles/); assert.equal(ctx.plan.adj, -1); assert.equal(ctx.plan.adjAt, 20);
  ctx.hist.unshift(sess(30, {plan: '0-2'})); feel(4); ctx.hist.unshift(sess(40, {plan: '1-0'})); assert.doesNotMatch(feel(4), /Plan ajusté/); assert.equal(ctx.plan.adj, -1);   // déjà au plus bas
  ctx.hist.unshift(sess(50, {plan: '1-1'})); feel(1); ctx.hist.unshift(sess(60, {plan: '1-2'})); feel(2); assert.equal(ctx.plan.adj, -1);   // pas deux faciles de suite
  ctx.hist.unshift(sess(70, {plan: '2-0'})); feel(1); ctx.hist.unshift(sess(80, {plan: '2-1'})); assert.match(feel(1), /plus soutenues/); assert.equal(ctx.plan.adj, 0);
  ctx.hist.unshift(sess(90)); assert.match(feel(1), /monter d'un cran/); done();
});
test('plan ajusté : la séance préparée change de niveau, sans sortir des niveaux connus', async () => {
  const e = await setup(); ctx.hist = []; ctx.plan = {id: 'reprise', start: weekStart(Date.now()), load0: 0, done: [], adj: -1}; e.el('psel').onchange = () => {};
  preparePlan(); const easy = ctx.progs[0].name; ctx.plan.adj = 1; preparePlan(); assert.notEqual(ctx.progs[0].name, easy);
  ctx.plan.adj = 0; preparePlan(); assert.ok(ctx.progs[0].name); done();
});
test('ressenti en fenêtre : un appui note, remplace les boutons du bilan et referme ; « Plus tard » referme sans noter', async () => {
  const e = await setup(); ctx.hist = [sess(1)]; ctx.plan = null; const { feelDialog, FEEL_CLOSE_MS } = await import('../src/feel.js'); const { tick } = await import('./helpers/setup.js');
  feelDialog(); const d = e.el('feeldlg'); assert.equal(d.open, true); assert.equal((e.el('feeldlgb').innerHTML.match(/data-feel/g) || []).length, 4);
  e.el('feeldlgb').onclick({target: {closest: () => null}}); assert.equal(ctx.hist[0].feel, undefined);
  e.el('feeldlgb').onclick({target: {closest: () => ({dataset: {feel: '1'}})}}); assert.equal(ctx.hist[0].feel, 1);
  assert.match(e.el('feeldlgm').textContent, /Noté/); assert.equal(e.el('feeldlgb').innerHTML, ''); assert.equal(d.open, true); tick(FEEL_CLOSE_MS); assert.equal(d.open, false);
  feelDialog(); assert.equal(e.el('feeldlgm').textContent, ''); e.el('feelskip').onclick(); assert.equal(d.open, false); assert.equal(ctx.hist[0].feel, 1);
  e.el('feel')?.remove?.(); done();
});
