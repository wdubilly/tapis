import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { gpx } from './helpers/xml.js';
import { mkProg } from './helpers/prog.js';
import { bindEditor, gpxEst } from '../src/bind-editor.js';
import { ctx } from '../src/store.js';
import { weekStart } from '../src/history.js';

const init = async () => { const e = await setup(); bindEditor(); ctx.progs = [mkProg()]; e.el('plsel').value = 'rando'; e.el('psel').onchange = () => {}; return e; };
const file = (txt, name = 'Sortie.gpx') => ({name, text: async () => txt});
const hill = n => gpx(Array.from({length: n}, (_, k) => [45 + k * 0.0005, 6, 100 + (k < n / 2 ? k : n - k) * 6]));
const btn = o => ({target: {closest: () => ({dataset: o})}});

test('générateur : ouverture, fermeture, création du parcours borné', async () => {
  const e = await init(); e.el('pgenb').onclick(); assert.equal(e.el('pgen').hidden, false); assert.equal(e.el('pgpx').hidden, true); assert.deepEqual(e.el('pgen').calls.at(-1), ['scrollIntoView', {block: 'nearest'}]);
  e.el('gno').onclick(); assert.equal(e.el('pgen').hidden, true);
  e.el('gmin').value = '999'; e.el('glvl').value = '2'; e.el('gtype').value = 'cotes'; e.el('ggo').onclick(); assert.match(ctx.edit.name, /^Côtes · 180 min · soutenue$/); assert.equal(e.el('peditWrap').hidden, false);
  e.el('gmin').value = '1'; e.el('glvl').value = '0'; e.el('gtype').value = 'plat'; e.el('ggo').onclick(); assert.match(ctx.edit.name, /10 min · facile/); e.el('gmin').value = ''; e.el('ggo').onclick(); assert.match(ctx.edit.name, /40 min/); done();
});
test('import GPX : fichier valide, nom proposé, estimation de durée', async () => {
  const e = await init(); await e.el('gpxf').onchange({target: {files: [], value: 'x'}}); assert.equal(ctx.gpxCur, null); const t = {files: [file(hill(40))], value: 'x'}; await e.el('gpxf').onchange({target: t});
  assert.equal(t.value, ''); assert.equal(e.el('pgpx').hidden, false); assert.equal(e.el('pgen').hidden, true); assert.equal(e.el('xname').value, 'Tour'); assert.match(e.el('gpxinfo').textContent, /km · D\+ \d+ m · environ .* à 4,5 km\/h/);
  e.el('xspd').value = '99'; e.el('xspd').oninput(); assert.match(e.el('gpxinfo').textContent, /à 8,0 km\/h/); e.el('xspd').value = ''; gpxEst(); assert.match(e.el('gpxinfo').textContent, /4,5 km\/h/); done();
});
test('import GPX : nom du fichier sans nom de tracé, estimation sans fichier, fermeture', async () => {
  const e = await init(); gpxEst(); assert.equal(e.el('gpxinfo').textContent, ''); const noName = hill(40).replace(/<name>[^<]*<\/name>/g, '');
  await e.el('gpxf').onchange({target: {files: [file(noName, 'Ma balade longue.gpx')], value: ''}}); assert.equal(e.el('xname').value, 'Ma balade longue'); e.el('xno').onclick(); assert.equal(e.el('pgpx').hidden, true); assert.equal(e.el('gpxmap').hidden, true); done();
});
test('import GPX : fichier illisible', async () => {
  const e = await init(); ctx.gpxCur = {}; const p = e.el('gpxf').onchange({target: {files: [file('<gpx><trk>')], value: ''}}); await p; await flush(); assert.equal(ctx.gpxCur, null); assert.match(e.el('dlgt').textContent, /^Import impossible : fichier GPX illisible\.$/); done();
});
test('création du parcours GPX : vitesse et durée bornées, erreur affichée', async () => {
  const e = await init(); e.el('xgo').onclick(); assert.equal(ctx.edit, null); await e.el('gpxf').onchange({target: {files: [file(hill(80))], value: ''}});
  e.el('xspd').value = '99'; e.el('xmax').value = '15'; e.el('xname').value = ' Ma rando '; e.el('xgo').onclick(); assert.equal(e.el('pgpx').hidden, true); assert.equal(ctx.edit.name, 'Ma rando'); assert.equal(e.el('peditWrap').hidden, false);
  e.el('xspd').value = ''; e.el('xmax').value = ''; e.el('xgo').onclick(); e.el('xmax').value = '-3'; e.el('xgo').onclick(); ctx.gpxCur = {dist: 10, z: [1], dp: 0, name: ''}; e.el('xgo').onclick(); await flush(); assert.match(e.el('dlgt').textContent, /Import impossible : tracé trop court\./); done();
});
test('plan : démarrer un plan (avec ou sans lest), préparer, arrêter', async () => {
  const e = await init(); const go = id => { e.el('plsel').value = id; e.el('plload').value = '0'; return e.el('plan').onclick(btn({plgo: '1'})); };
  e.el('plan').onclick({target: {closest: () => null}}); await go('lest'); assert.equal(ctx.plan.id, 'lest'); assert.equal(ctx.plan.load0, 5); assert.equal(ctx.plan.start, weekStart(Date.now())); assert.match(e.el('today').innerHTML, /lest/);
  await e.el('plan').onclick(btn({prep: '1'})); assert.equal(ctx.progs[0].id, 'plan'); e.el('today').onclick({target: {closest: () => null}}); const n = ctx.progs.length; e.el('today').onclick({target: {closest: () => ({})}}); assert.equal(ctx.progs.length, n);
  let p = e.el('plan').onclick(btn({plstop: '1'})); await flush(); e.el('dlgno').onclick(); await p; assert.ok(ctx.plan); p = e.el('plan').onclick(btn({plstop: '1'})); await flush(); e.el('dlgok').onclick(); await p; assert.equal(ctx.plan, null); done();
});
test('plan : un plan sans lest, et un plan terminé s\'arrête sans confirmation', async () => {
  const e = await init(); e.el('plsel').value = 'reprise'; await e.el('plan').onclick(btn({plgo: '1'})); assert.equal(ctx.plan.load0, 0); ctx.plan.start -= 9 * 6048e5; await e.el('plan').onclick(btn({plstop: '1'})); assert.equal(ctx.plan, null);
  e.el('plsel').value = 'lest'; e.el('plload').value = '12'; await e.el('plan').onclick(btn({plgo: '1'})); assert.equal(ctx.plan.load0, 12); done();
});
test('import d\'un GPX sans altitudes : fiche ouverte, relief cherché en ligne, parcours créé avec son tracé pour la carte', async () => {
  const e = await init(); let go; globalThis.fetch = u => new Promise(r => { go = () => { const n = new URL(u).searchParams.get('latitude').split(',').length;
    r({ok: true, json: async () => ({elevation: Array.from({length: n}, (_, k) => 100 + (k < n / 2 ? k : n - k) * 6)})}); }; });
  const flat = gpx(Array.from({length: 80}, (_, k) => [45 + k * 0.0005, 6, undefined])), p = e.el('gpxf').onchange({target: {files: [file(flat)], value: ''}}); await flush();
  assert.equal(e.el('pgpx').hidden, false); assert.equal(e.el('xgo').disabled, true); assert.match(e.el('gpxinfo').textContent, /relief…/);
  go(); await p; assert.equal(e.el('xgo').disabled, false); assert.match(e.el('gpxinfo').textContent, /D\+ \d+ m/); assert.equal(e.el('gpxmap').hidden, false);
  e.el('xgo').onclick(); assert.equal(ctx.edit.route.length, 80); assert.equal(e.el('gpxmap').hidden, true);
  globalThis.fetch = async () => { throw new Error('hors ligne'); }; await e.el('gpxf').onchange({target: {files: [file(flat)], value: ''}}); await flush();
  assert.equal(e.el('pgpx').hidden, true); assert.equal(e.el('xgo').disabled, false); assert.match(e.el('dlgt').textContent, /relief introuvable/); done();
});
test('tuiles : « Randonnée sur carte » ouvre le choix du fichier, « Plan d\'entraînement » affiche le plan', async () => {
  const e = await init(); e.el('tgpx').onclick(); assert.deepEqual(e.el('gpxf').calls.at(-1), ['click']);
  e.el('plan').hidden = true; e.el('tplan').onclick(); assert.equal(e.el('plan').hidden, false); assert.deepEqual(e.el('plan').calls.at(-1), ['scrollIntoView', {block: 'nearest'}]); done();
});
test('parcours d\'exemple : le GPX livré avec l\'appli s\'ouvre comme un fichier importé', async () => {
  const e = await init(); const urls = []; globalThis.fetch = async u => { urls.push(u); return u.includes('absent') ? {ok: false} : {ok: true, text: async () => hill(80)}; };
  const b = gx => ({target: {closest: s => s === 'button[data-gx]' ? {dataset: {gx}} : null}});
  assert.equal(e.el('samples').onclick({target: {closest: () => null}}), undefined);
  await e.el('samples').onclick(b('Escarcé.gpx')); assert.deepEqual(urls, ['gpx/Escarc%C3%A9.gpx']); assert.equal(e.el('pgpx').hidden, false); assert.equal(e.el('xname').value, 'Tour'); assert.ok(ctx.gpxCur.track.length > 10);
  await e.el('samples').onclick(b('absent.gpx')); await flush(); assert.equal(e.el('pgpx').hidden, true); assert.match(e.el('dlgt').textContent, /parcours d'exemple introuvable/); done();
});
