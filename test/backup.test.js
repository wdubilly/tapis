import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { bkStat, bindBackup } from '../src/backup.js';
import { ctx, set } from '../src/store.js';
import { mkProg } from './helpers/prog.js';

const file = d => ({text: async () => typeof d === 'string' ? d : JSON.stringify(d)});
const pick = async (e, d) => { const t = {files: d === null ? [] : [file(d)], value: 'x'}; const p = e.el('bkimpf').onchange({target: t}); await flush(); return {p, t}; };
const yes = async (e, p) => { await flush(); e.el('dlgok').onclick(); await p; };
const sess = id => ({id, at: Number(id.slice(1)), name: id});

test('bkStat : jamais exporté, ou date du dernier export', async () => {
  const e = await setup(); set.lastBackup = 0; bkStat(); assert.equal(e.el('bkstat').textContent, 'Jamais exporté'); set.lastBackup = new Date(2023, 10, 15).getTime(); bkStat(); assert.equal(e.el('bkstat').textContent, 'Dernier export : 15/11/2023'); done();
});
test('export : fichier JSON complet, date du dernier export enregistrée', async () => {
  const e = await setup(); bindBackup(); ctx.progs = [mkProg()]; ctx.hist = [sess('s1')]; ctx.media = [{id: 'y', type: 'yt'}, {id: 'a', type: 'audio'}]; let blob; const cu = URL.createObjectURL; URL.createObjectURL = b => { blob = b; return 'blob:x'; };
  e.el('bkexp').onclick(); URL.createObjectURL = cu; const a = e.doc.body.calls[0][1]; assert.match(a.download, /^tapis-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/); const d = JSON.parse(await blob.text());
  assert.equal(d.app, 'tapis'); assert.equal(d.programs.length, 1); assert.equal(d.history[0].id, 's1'); assert.deepEqual(d.media.map(m => m.id), ['y']); assert.equal(d.plan, null); assert.ok(set.lastBackup > 0); assert.match(e.el('bkstat').textContent, /Dernier export/); done();
});
test('import : fichier absent, illisible ou d\'une autre appli', async () => {
  const e = await setup(); bindBackup(); await pick(e, null); assert.equal(e.el('dlgt').textContent, ''); for (const bad of ['pas du json', {app: 'autre'}]) { const {t} = await pick(e, bad); assert.equal(t.value, ''); assert.match(e.el('dlgt').textContent, /n'est pas une sauvegarde/); e.el('dlgt').textContent = ''; } assert.equal(ctx.hist.length, 0); done();
});
test('import : refus, rien n\'est modifié', async () => {
  const e = await setup(); bindBackup(); const {p} = await pick(e, {app: 'tapis', history: [sess('s1')], programs: [mkProg()]}); assert.match(e.el('dlgt').textContent, /1 séance\(s\) et 1 parcours/); e.el('dlgno').onclick(); await p; assert.equal(ctx.hist.length, 0); assert.equal(e.loc.reloads, 0); done();
});
test('import : séances fusionnées sans doublon et triées, parcours remplacés ou ajoutés, médias YouTube, plan, réglages', async () => {
  const e = await setup(); bindBackup(); ctx.hist = [sess('s2')]; ctx.progs = [{...mkProg(), name: 'Ancien'}]; ctx.media = [{id: 'y1', type: 'yt'}];
  const d = {app: 'tapis', history: [sess('s1'), sess('s2'), sess('s3'), null, {at: 1}], programs: [{...mkProg(), name: 'Neuf'}, {id: 'p2', name: 'Autre', steps: []}, {id: 'bad', steps: 'x'}, null],
    media: [{id: 'y1', type: 'yt'}, {id: 'y2', type: 'yt'}, {id: 'a', type: 'audio'}, null], plan: {id: 'reprise', start: 1, load0: 0, done: []}, settings: {weight: 99}};
  const {p} = await pick(e, d); assert.match(e.el('dlgt').textContent, /2 séance\(s\) et 4 parcours/); await yes(e, p);
  assert.deepEqual(ctx.hist.map(r => r.id), ['s3', 's2', 's1']); assert.deepEqual(ctx.progs.map(x => x.name), ['Neuf', 'Autre']); assert.deepEqual(ctx.media.map(m => m.id), ['y1', 'y2']); assert.equal(ctx.plan.id, 'reprise'); assert.equal(set.weight, 99); assert.equal(e.loc.reloads, 1); done();
});
test('import minimal : plan existant conservé, plan inconnu ignoré, sans réglages', async () => {
  const e = await setup(); bindBackup(); ctx.plan = {id: 'lest', start: 5, load0: 5, done: []}; let {p} = await pick(e, {app: 'tapis', plan: {id: 'reprise'}}); assert.match(e.el('dlgt').textContent, /0 séance\(s\) et 0 parcours/); await yes(e, p); assert.equal(ctx.plan.id, 'lest');
  ctx.plan = null; ({p} = await pick(e, {app: 'tapis', plan: {id: 'inconnu'}})); await yes(e, p); assert.equal(ctx.plan, null); assert.equal(e.loc.reloads, 2); done();
});
