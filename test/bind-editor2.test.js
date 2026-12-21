import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { mkProg } from './helpers/prog.js';
import { bindEditor } from '../src/bind-editor.js';
import { ctx } from '../src/store.js';
import { weekStart } from '../src/history.js';
import { PICK } from '../src/plan.js';

const init = async () => { const e = await setup(); bindEditor(); ctx.progs = [mkProg()]; PICK.id = 'rando'; e.el('psel').onchange = () => {}; return e; };
const btn = o => ({target: {closest: () => ({dataset: o})}});

test('générateur : ouverture, fermeture, création du parcours borné', async () => {
  const e = await init(); e.el('pgenb').onclick(); assert.equal(e.el('pgen').hidden, false); assert.equal(e.el('pgpx').hidden, true); assert.deepEqual(e.el('pgen').calls.at(-1), ['scrollIntoView', {block: 'nearest'}]);
  e.el('gno').onclick(); assert.equal(e.el('pgen').hidden, true);
  e.el('gmin').value = '999'; e.el('glvl').value = '2'; e.el('gtype').value = 'cotes'; e.el('ggo').onclick(); assert.match(ctx.edit.name, /^Côtes · 180 min · soutenue$/); assert.equal(e.el('peditWrap').hidden, false);
  e.el('gsteps').value = '5000'; e.el('ggo').onclick(); assert.equal(ctx.edit.stopSteps, 5000); e.el('gsteps').value = '';   // au nombre de pas
  e.el('gmin').value = '1'; e.el('glvl').value = '0'; e.el('gtype').value = 'plat'; e.el('ggo').onclick(); assert.match(ctx.edit.name, /10 min · facile/); e.el('gmin').value = ''; e.el('ggo').onclick(); assert.match(ctx.edit.name, /40 min/); done();
});
test('plan : démarrer un plan (avec ou sans lest), préparer, arrêter', async () => {
  const e = await init(); const go = id => { e.el('plan').onclick(btn({plpick: id})); assert.equal(PICK.id, id); e.el('plload').value = '0'; return e.el('plan').onclick(btn({plgo: '1'})); };
  e.el('plan').onclick({target: {closest: () => null}}); await go('lest'); assert.equal(ctx.plan.id, 'lest'); assert.equal(ctx.plan.load0, 5); assert.equal(ctx.plan.start, weekStart(Date.now())); assert.match(e.el('today').innerHTML, /lest/);
  const st = ctx.plan.start; await e.el('plan').onclick(btn({plshift: '1'})); assert.equal(ctx.plan.start, st + 6048e5); ctx.plan.start = st;   // décaler d'une semaine
  const op = []; globalThis.window.open = u => op.push(u); await e.el('plan').onclick(btn({cd: '6'})); assert.ok(ctx.plan.cal.days.includes(6), 'un jour touché'); await e.el('plan').onclick(btn({calg: '1'})); await e.el('plan').onclick(btn({calics: '1'})); assert.equal(op.length, 1); assert.deepEqual(ctx.plan.cal.days.includes(0), true);
  e.el('pplan').onclick(); assert.equal(ctx.progs[0].id, 'plan', 'accueil : la ligne du plan prépare sa séance');   // rappels au calendrier
  await e.el('plan').onclick(btn({prep: '1'})); assert.equal(ctx.progs[0].id, 'plan'); e.el('today').onclick({target: {closest: () => null}}); const n = ctx.progs.length; e.el('today').onclick({target: {closest: () => ({})}}); assert.equal(ctx.progs.length, n);
  let p = e.el('plan').onclick(btn({plstop: '1'})); await flush(); e.el('dlgno').onclick(); await p; assert.ok(ctx.plan); p = e.el('plan').onclick(btn({plstop: '1'})); await flush(); e.el('dlgok').onclick(); await p; assert.equal(ctx.plan, null); done();
});
test('plan : un plan sans lest, et un plan terminé s\'arrête sans confirmation', async () => {
  const e = await init(); PICK.id = 'reprise'; await e.el('plan').onclick(btn({plgo: '1'})); assert.equal(ctx.plan.load0, 0); ctx.plan.start -= 9 * 6048e5; await e.el('plan').onclick(btn({plstop: '1'})); assert.equal(ctx.plan, null);
  PICK.id = 'lest'; e.el('plload').value = '12'; await e.el('plan').onclick(btn({plgo: '1'})); assert.equal(ctx.plan.load0, 12); done();
});
test('tuiles : « Randonnée sur carte » ouvre le choix du fichier, « Plan d\'entraînement » affiche le plan', async () => {
  const e = await init(); e.el('tgpx').onclick(); assert.deepEqual(e.el('gpxf').calls.at(-1), ['click']);
  e.el('plan').hidden = true; e.el('tplan').onclick(); assert.equal(e.el('plan').hidden, false); assert.deepEqual(e.el('plan').calls.at(-1), ['scrollIntoView', {block: 'nearest'}]); done();
});
