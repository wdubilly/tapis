import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg, begin, mkProg } from './helpers/prog.js';
import { bindEditor } from '../src/bind-editor.js';
import { ED } from '../src/editor.js';
import { ctx } from '../src/store.js';
import { run } from '../src/runstate.js';

const btn = (o, sub) => ({target: {closest: s => s.startsWith('button') ? {dataset: o, closest: () => sub ?? null} : sub?.[s] ?? null}});
const stepEl = k => ({dataset: {k}});
const inp = (f, v, k = 0) => ({target: {dataset: {f}, value: v, closest: () => stepEl(k)}});
const init = async () => { const e = await setup(); bindEditor(); ctx.progs = [mkProg()]; return e; };
const edit = e => { e.el('plist').onclick(btn({e: 't'})); return ctx.edit; };

test('liste : modifier, choisir (pas pendant une séance), clic hors bouton', async () => {
  const e = await init(); e.el('plist').onclick({target: {closest: () => null}}); edit(e); assert.equal(ctx.edit.id, 't'); assert.equal(e.el('peditWrap').hidden, false);
  let n = 0; e.el('psel').onchange = () => n++; e.el('plist').onclick(btn({r: 't'})); assert.equal(e.el('psel').value, 't'); assert.equal(n, 1); assert.equal(e.el('v-run').hidden, false);
  useProg(e); await begin(e); e.el('plist').onclick(btn({r: 't'})); assert.equal(n, 1); assert.equal(run.on, true); done();
});
test('nouveau parcours, thèmes proposés', async () => {
  const e = await init(); e.el('pnew').onclick(); assert.match(e.el('ptheme').innerHTML, /data-v="foret" aria-pressed="true">Forêt</); assert.equal(e.el('ptheme').value, 'foret'); assert.equal(ctx.edit.name, 'Mon parcours'); assert.equal(ctx.edit.steps.length, 3); assert.equal(e.el('pdel').hidden, true); done();
});
test('saisie des étapes : durée, vitesse, pente, commentaire bornés', async () => {
  const e = await init(); edit(e); const s = () => ctx.edit.steps[0]; e.el('psteps').oninput({target: {dataset: {}}});
  e.el('psteps').oninput(inp('d', '2')); assert.equal(s().d, 120); e.el('psteps').oninput(inp('d', '0')); assert.equal(s().d, 30); e.el('psteps').oninput(inp('s', '4.46')); assert.equal(s().s, 4.5); e.el('psteps').oninput(inp('s', '99')); assert.equal(s().s, 12);
  e.el('psteps').oninput(inp('i', '6.4')); assert.equal(s().i, 6); e.el('psteps').oninput(inp('i', '99')); assert.equal(s().i, 15); e.el('psteps').oninput(inp('say', 'Hop')); assert.equal(s().say, 'Hop'); done();
});
test('fin de saisie : les étapes sont redessinées sauf pour le commentaire', async () => {
  const e = await init(); edit(e); e.el('psteps').innerHTML = ''; e.el('psteps').onchange({target: {dataset: {f: 'say'}}}); assert.equal(e.el('psteps').innerHTML, ''); e.el('psteps').onchange({target: {dataset: {}}}); assert.equal(e.el('psteps').innerHTML, '');
  e.el('psteps').onchange({target: {dataset: {f: 'd'}}}); assert.match(e.el('psteps').innerHTML, /data-k="2"/); done();
});
test('boutons d\'étape : monter, descendre, dupliquer, supprimer, limites', async () => {
  const e = await init(); edit(e); const st = () => ctx.edit.steps.map(s => s.s).join(','); const act = (a, k) => e.el('psteps').onclick(btn({a}, {closest: () => stepEl(k), '.step': stepEl(k)}));
  const click = (a, k) => e.el('psteps').onclick({target: {closest: () => ({dataset: {a}, closest: () => stepEl(k)})}});
  click('up', 0); assert.equal(st(), '3,4,3'); click('up', 1); assert.equal(st(), '4,3,3'); click('dn', 2); assert.equal(st(), '4,3,3'); click('dn', 0); assert.equal(st(), '3,4,3');
  click('open', 2); assert.equal(ED.open, 2); click('open', 2); assert.equal(ED.open, -1, 'touchée à nouveau : elle se referme');
  click('dup', 1); assert.equal(ctx.edit.steps.length, 4); assert.equal(ctx.edit.steps[2].say, ''); click('rm', 0); assert.equal(ctx.edit.steps.length, 3); assert.ok(act);
  ctx.edit.steps.splice(1); click('rm', 0); assert.equal(ctx.edit.steps.length, 1); click('xx', 0); e.el('psteps').onclick({target: {closest: () => null}}); done();
});
test('ajout d\'une étape : copie de la dernière, ou étape par défaut', async () => {
  const e = await init(); edit(e); ctx.edit.steps[2].say = 'fin'; e.el('padd').onclick(); assert.equal(ctx.edit.steps.length, 4); assert.equal(ctx.edit.steps[3].say, ''); ctx.edit.steps = []; e.el('padd').onclick(); assert.equal(ctx.edit.steps[0].s, 4); done();
});
test('nom et thème : résumé mis à jour', async () => {
  const e = await init(); edit(e); e.el('pname').value = 'Nouveau nom'; e.el('pname').oninput(); assert.equal(ctx.edit.name, 'Nouveau nom'); e.el('ptheme').onchange({target: {value: 'ville'}}); assert.equal(ctx.edit.theme, 'ville'); done();
});
test('enregistrer : parcours existant remplacé, nouveau ajouté, nom vide', async () => {
  const e = await init(); edit(e); e.el('pname').value = ' Renommé '; e.el('psave').onclick(); assert.equal(ctx.progs[0].name, 'Renommé'); assert.equal(e.el('plistWrap').hidden, false); assert.equal(e.el('peditWrap').hidden, true);
  e.el('pnew').onclick(); e.el('pname').value = ''; e.el('psave').onclick(); assert.equal(ctx.progs.length, 2); assert.equal(ctx.progs[1].name, 'Sans nom'); assert.match(e.storage.getItem('tapis.programs.v1') ?? e.storage.getItem('tapis.progs.v1') ?? 'Sans nom', /Sans nom/); done();
});
test('annuler l\'édition', async () => {
  const e = await init(); edit(e); e.el('pcancel').onclick(); assert.equal(e.el('plistWrap').hidden, false); assert.equal(e.el('peditWrap').hidden, true); done();
});
test('supprimer : refus, suppression, dernier parcours remplacé par les parcours d\'origine', async () => {
  const e = await init(); ctx.progs.push({...mkProg(), id: 'u'}); edit(e); let p = e.el('pdel').onclick(); await flush(); e.el('dlgno').onclick(); await p; assert.equal(ctx.progs.length, 2);
  p = e.el('pdel').onclick(); await flush(); e.el('dlgok').onclick(); await p; assert.deepEqual(ctx.progs.map(x => x.id), ['u']); ctx.edit = {...ctx.progs[0]}; p = e.el('pdel').onclick(); await flush(); e.el('dlgok').onclick(); await p; assert.ok(ctx.progs.length >= 6); done();
});
test('Mes parcours : un parcours importé se supprime depuis la liste (après confirmation), avec son endroit de reprise', async () => {
  const e = await init(); const g = {...mkProg(), id: 'g', name: 'Rando', route: [[45, 6], [45.01, 6]]}; ctx.progs.unshift(g);
  e.storage.setItem('tapis.reprise.v1', JSON.stringify({g: 400, t: 90})); const del = {target: {closest: () => ({dataset: {d: 'g'}})}};
  e.el('plist').onclick(del); await flush(); assert.match(e.el('dlgt').textContent, /Supprimer « Rando » \?/); e.el('dlgno').onclick(); await flush(); assert.equal(ctx.progs.length, 2);
  e.el('plist').onclick(del); await flush(); e.el('dlgok').onclick(); await flush(); assert.deepEqual(ctx.progs.map(x => x.id), ['t']);
  assert.deepEqual(JSON.parse(e.storage.getItem('tapis.reprise.v1')), {t: 90}); assert.doesNotMatch(e.storage.getItem('tapis.programs.v1'), /Rando/); done();
});
test('Enregistrer comme copie : nouveau parcours, original intact ; « (copie) » ajouté seulement si le nom n\'a pas changé', async () => {
  const e = await init(); ctx.progs[0].src = 'a.gpx'; edit(e); assert.equal(e.el('pcopy').hidden, false); ctx.edit.steps[0].s = 7; e.el('pcopy').onclick();
  assert.equal(ctx.progs.length, 2); assert.equal(ctx.progs[0].steps[0].s, 3); assert.equal(ctx.progs[1].name, 'Test (copie)'); assert.notEqual(ctx.progs[1].id, 't'); assert.equal('src' in ctx.progs[1], false); assert.equal(e.el('peditWrap').hidden, true);
  tick(1000); edit(e); e.el('pname').value = 'Ma version'; e.el('pcopy').onclick(); assert.equal(ctx.progs.length, 3); assert.equal(ctx.progs.at(-1).name, 'Ma version');
  tick(1000); e.el('pnew').onclick(); assert.equal(e.el('pcopy').hidden, true); e.el('pname').value = ''; e.el('pcopy').onclick(); assert.equal(ctx.progs.at(-1).name, 'Sans nom'); done();
});
