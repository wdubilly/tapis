import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeTiles } from './helpers/tiles.js';
import { setup, tick, done, flush } from './helpers/setup.js';
import { gpx } from './helpers/xml.js';
import { mkProg } from './helpers/prog.js';
import { bindEditor } from '../src/bind-editor.js';
import { gpxEst } from '../src/bind-gpx.js';
import { ctx } from '../src/store.js';
import { renderList, showLib } from '../src/editor.js';
import { SAMPLES } from '../src/samples.js';
import { run } from '../src/runstate.js';
import { HIKE } from '../src/hikelist.js';

let psel = 0;
const init = async () => { const e = await setup(); bindEditor(); ctx.progs = [mkProg()]; psel = 0; e.el('psel').onchange = () => { psel++; }; return e; };
const file = (txt, name = 'Sortie.gpx') => ({name, text: async () => txt});
const hill = n => gpx(Array.from({length: n}, (_, k) => [45 + k * 0.0005, 6, 100 + (k < n / 2 ? k : n - k) * 6]));
const load = (e, txt, name) => e.el('gpxf').onchange({target: {files: [file(txt, name)], value: 'x'}});

test('import GPX : parcours gardé tout de suite, en tête de Mes parcours, avec son tracé', async () => {
  const e = await init(); await e.el('gpxf').onchange({target: {files: [], value: 'x'}}); assert.equal(ctx.gpxCur, null); assert.equal(ctx.progs.length, 1);
  const t = {files: [file(hill(80))], value: 'x'}; await e.el('gpxf').onchange({target: t}); const p = ctx.progs[0];
  assert.equal(t.value, ''); assert.equal(ctx.progs.length, 2); assert.equal(p.name, 'Tour'); assert.equal(p.src, 'Sortie.gpx'); assert.ok(p.route.length > 10); assert.equal(p.id, ctx.gpxCur.id);
  assert.match(e.storage.getItem('tapis.programs.v1'), /"src":"Sortie\.gpx"/); assert.match(e.el('psel').innerHTML, /Tour/); showLib(true); assert.match(e.el('plist').innerHTML, /class="pen" data-d="[^"]+" aria-label="Supprimer"/); assert.match(e.el('plist').innerHTML, /<div class="ftags"><span class="ftag">(Plat|Vallonné|Montagne)<\/span>/);
  assert.equal(e.el('pgpx').hidden, false); assert.equal(e.el('pgen').hidden, true); assert.equal(e.el('xname').value, 'Tour'); assert.equal(e.el('gpxmap').hidden, false);
  assert.match(e.el('gpxinfo').textContent, /km · D\+ \d+ m · environ .* à 4,5 km\/h/); e.el('xspd').value = '99'; e.el('xspd').oninput(); assert.match(e.el('gpxinfo').textContent, /à 8,0 km\/h/); done();
});
test('import GPX : même fichier rechargé = même parcours mis à jour ; autre fichier = nouveau parcours', async () => {
  const e = await init(); await load(e, hill(80)); const id = ctx.progs[0].id; await load(e, hill(80)); assert.equal(ctx.progs.length, 2); assert.equal(ctx.progs[0].id, id);
  ctx.progs[0].route = null; tick(1000); await load(e, hill(80)); assert.equal(ctx.progs.length, 3);   // un parcours sans tracé n'est jamais repris
  tick(1000); await load(e, hill(80), 'Autre.gpx'); assert.equal(ctx.progs.length, 4); done();
});
test('fiche d\'import : nom, vitesse et durée max mettent à jour le parcours gardé', async () => {
  const e = await init(); e.el('xspd').onchange(); assert.equal(ctx.progs.length, 1); await load(e, hill(80)); const id = ctx.progs[0].id;
  e.el('xspd').value = '99'; e.el('xmax').value = '15'; e.el('xname').value = ' Ma rando '; e.el('xname').onchange();
  assert.equal(ctx.progs.length, 2); assert.equal(ctx.progs[0].id, id); assert.equal(ctx.progs[0].name, 'Ma rando'); assert.ok(ctx.progs[0].steps.every(s => s.s <= 8)); assert.equal(ctx.progs[0].src, 'Sortie.gpx');
  e.el('xmax').value = '0.01'; e.el('xmax').onchange(); await flush(); assert.match(e.el('dlgt').textContent, /Import impossible : tracé trop court\./); assert.equal(ctx.progs[0].name, 'Ma rando'); done();
});
test('fiche d\'import : nom du fichier à défaut de nom de tracé ; Fermer ; estimation sans tracé', async () => {
  const e = await init(); gpxEst(); assert.equal(e.el('gpxinfo').textContent, ''); await load(e, hill(40).replace(/<name>[^<]*<\/name>/g, ''), 'Ma balade longue.gpx');
  assert.equal(e.el('xname').value, 'Ma balade longue'); assert.equal(ctx.progs[0].name, 'Ma balade longue'); e.el('xno').onclick(); assert.equal(e.el('pgpx').hidden, true); assert.equal(e.el('gpxmap').hidden, true); done();
});
test('fichier illisible ou tracé trop court : rien n\'est gardé, message affiché', async () => {
  const e = await init(); ctx.gpxCur = {}; await load(e, '<gpx><trk>'); await flush(); assert.equal(ctx.gpxCur, null); assert.equal(e.el('pgpx').hidden, true); assert.equal(ctx.progs.length, 1);
  assert.match(e.el('dlgt').textContent, /^Import impossible : fichier GPX illisible\.$/);
  await load(e, gpx([[45, 6, 1], [45.0001, 6, 2]])); await flush(); assert.match(e.el('dlgt').textContent, /tracé trop court/); assert.equal(ctx.progs.length, 1); assert.equal(e.el('xgo').disabled, false); done();
});
test('Modifier les étapes : ouvre l\'éditeur sur le parcours gardé ; Marcher ce parcours : le choisit et passe à la séance', async () => {
  const e = await init(); e.el('xgo').onclick(); e.el('xrun').onclick(); assert.equal(ctx.edit, null); assert.equal(psel, 0); await load(e, hill(80)); const id = ctx.progs[0].id;
  e.el('xgo').onclick(); assert.equal(ctx.edit.id, id); assert.ok(ctx.edit.route); assert.equal(e.el('peditWrap').hidden, false); assert.equal(e.el('pgpx').hidden, true);
  await load(e, hill(80)); run.on = true; e.el('xrun').onclick(); assert.equal(psel, 0); run.on = false;
  e.el('xrun').onclick(); assert.equal(e.el('psel').value, id); assert.equal(psel, 1); assert.equal(e.el('v-run').hidden, false); assert.equal(e.el('pgpx').hidden, true); done();
});
test('GPX sans altitudes : boutons grisés pendant la recherche du relief, puis parcours gardé ; hors ligne : rien de gardé', async () => {
  const e = await init(); const {data} = fakeTiles(), wait = []; globalThis.fetch = () => new Promise(r => wait.push(r));
  const go = () => wait.forEach(r => r({ok: true, blob: async () => data}));
  const flat = gpx(Array.from({length: 80}, (_, k) => [45 + k * 0.0005, 6, undefined])), p = load(e, flat); await flush();
  assert.equal(e.el('pgpx').hidden, false); assert.equal(e.el('xgo').disabled, true); assert.equal(e.el('xrun').disabled, true); assert.match(e.el('gpxinfo').textContent, /relief…/);
  go(); await p; assert.equal(e.el('xgo').disabled, false); assert.equal(e.el('xrun').disabled, false); assert.equal(ctx.progs[0].route.length, 80);
  globalThis.fetch = async () => { throw new Error('hors ligne'); }; await load(e, flat, 'Autre.gpx'); await flush();
  assert.equal(e.el('pgpx').hidden, true); assert.equal(ctx.progs.length, 2); assert.match(e.el('dlgt').textContent, /relief introuvable/); done();
});
test('parcours d\'exemple : le GPX livré avec l\'appli est gardé comme un fichier importé', async () => {
  const e = await init(); const urls = []; globalThis.fetch = async u => { urls.push(u); return u.includes('absent') ? {ok: false} : {ok: true, text: async () => hill(80)}; };
  const b = gx => ({target: {closest: s => s === 'button[data-gx]' ? {dataset: {gx}} : null}});
  assert.equal(e.el('samples').onclick({target: {closest: () => null}}), undefined);
  await e.el('samples').onclick(b('Escarcé.gpx')); assert.deepEqual(urls, ['gpx/Escarc%C3%A9.gpx']); assert.equal(ctx.progs[0].src, 'Escarcé.gpx'); assert.equal(e.el('pgpx').hidden, false);
  await e.el('samples').onclick(b('absent.gpx')); await flush(); assert.equal(e.el('pgpx').hidden, true); assert.match(e.el('dlgt').textContent, /parcours d'exemple introuvable/); assert.equal(ctx.progs.length, 2); done();
});
test('tuile « Randonnée sur carte » : ouvre le choix du fichier', async () => {
  const e = await init(); e.el('tgpx').onclick(); assert.deepEqual(e.el('gpxf').calls.at(-1), ['click']); done();
});
test('tuile Randonnées sur carte : ses randonnées prêtes à l\'emploi et « + Importer un GPX » ; Fermer referme l\'ancienne carte d\'import', async () => {
  const e = await init(); e.el('pmap').onclick(); assert.equal(e.el('plib').hidden, false); assert.equal(e.el('plib').dataset.mode, 'rando');
  e.el('pmapc').hidden = false; e.el('pmapno').onclick(); assert.equal(e.el('pmapc').hidden, true);
  e.el('plib').hidden = true; e.el('xno').onclick(); assert.equal(e.el('plib').hidden, false); assert.equal(e.el('plib').dataset.mode, 'rando'); done();
});
test('exemples sous « Mes parcours » : cartes d\'aperçu des seuls exemples pas encore ajoutés ; « Voir la carte » ouvre la fiche, « Choisir » lance la séance', async () => {
  const e = await init(); globalThis.fetch = async () => ({ok: true, text: async () => hill(80)}); e.el('plib').hidden = false; renderList();
  assert.match(e.el('samples').innerHTML, /data-gx="vidauban-thoronet.gpx">Vidauban, boucle du Thoronet <i>3,1 km · D\+ 7 m/); assert.equal(e.el('plibx').hidden, false);
  HIKE.f = 'neuf'; ctx.hist = [{at: 1, dur: 0, name: 'Vidauban, les hauteurs'}]; renderList(); assert.match(e.el('plibs').innerHTML, /<div class="card pitem" hidden><div data-gx="vidauban-hauteurs.gpx"/, 'faite : cachée par le filtre');
  HIKE.f = 'all'; ctx.hist = []; renderList();
  const h = e.el('plibs').innerHTML; assert.equal(h.match(/class="card pitem"/g).length, SAMPLES.length);
  assert.match(h, /<b>Vidauban, boucle du Thoronet<\/b><span>3,1 km · D\+ 7 m · ≈ 45 min à pied/); assert.match(h, /<circle cx="\d+" cy="\d+" r="5"\/>/); assert.match(h, /data-gx="vidauban-thoronet.gpx" data-go="1">Choisir/); assert.match(h, /<span class="ftag">Plat<\/span><span class="ftag l0">Facile<\/span><\/div>/); assert.match(h, /class="pen" data-gx="vidauban-thoronet.gpx" aria-label="Voir la carte"/);
  const b = (gx, go) => ({target: {closest: s => s.includes('[data-gx]') ? {dataset: {gx, ...go && {go}}} : null}});
  assert.equal(e.el('plibs').onclick({target: {closest: () => null}}), undefined);
  e.el('plib').hidden = false; e.el('plibs').onclick(b('vidauban-thoronet.gpx')); await flush(); await flush();
  assert.equal(e.el('plib').hidden, true); assert.equal(e.el('pgpx').hidden, false); assert.equal(ctx.progs[0].src, 'vidauban-thoronet.gpx');
  assert.doesNotMatch(e.el('plibs').innerHTML, /thoronet/); assert.match(e.el('samples').innerHTML, /thoronet/);
  let go = 0; const xr = e.el('xrun').onclick; e.el('xrun').onclick = () => go++; e.el('plibs').onclick(b('vidauban-hauteurs.gpx', '1')); await flush(); await flush(); e.el('xrun').onclick = xr;
  assert.equal(go, 1); assert.equal(ctx.progs[0].src, 'vidauban-hauteurs.gpx');
  for (const [f] of SAMPLES) ctx.progs.push({id: f, route: [[45, 6], [45.01, 6]], src: f, steps: [{d: 60, s: 4, i: 2}]}); renderList(); assert.equal(e.el('plibx').hidden, true); done();
});
