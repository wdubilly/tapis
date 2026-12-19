import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { mkProg } from './helpers/prog.js';
import { bindEditor } from '../src/bind-editor.js';
import { renderList } from '../src/editor.js';
import { L } from '../src/i18n.js';
import { run } from '../src/runstate.js';
import { ctx } from '../src/store.js';
import { MIN_CYCLES, VILLES, card, cyclesFor, refit, villeProg } from '../src/villes.js';

let psel = 0;
const init = async () => { const e = await setup(); bindEditor(); ctx.progs = [mkProg()]; psel = 0; e.el('psel').onchange = () => { psel++; }; return e; };
const btn = city => ({target: {closest: s => s === 'button[data-city]' && city ? {dataset: {city}} : null}});

test('villes en 3D sous « Mes parcours » : une carte par ville du moteur (ville/data/villes.json), avec la longueur de sa boucle', async () => {
  const e = await init(); renderList(); assert.equal(e.el('pvils').innerHTML, '');   // liste des villes fermée : rien de dessiné
  ctx.hist = VILLES().map(([city]) => ({at: 1, city, dur: 60}));   // toutes déjà marchées : toutes ouvertes
  e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; renderList(); const h = e.el('pvils').innerHTML;
  assert.equal(h.match(/class="card pitem vrow"/g).length, VILLES().length); assert.doesNotMatch(h, /vlock/);
  assert.match(h, /<b>Doha, souk Waqif<\/b><span>Boucle de \d,\d km · \d+ min · D\+ 8 m<\/span>/); assert.match(h, /data-city="rome">Choisir/);
  for (const [id, n, km, m] of VILLES()) { assert.ok(id && n && km > .5 && m >= 0, id); }
  assert.doesNotMatch(card(['x', 'X', 2, undefined]), /D\+/);   // relief pas encore calculé : pas de dénivelé
  assert.match(h, /Porto, Ribeira et pont Dom-Luís<\/b><span>Boucle de 4,8 km · 1 h 06 · D\+ 121 m</);
  villeProg('porto').steps.length = 2; renderList(); assert.match(e.el('pvils').innerHTML, /pont Dom-Luís<\/b><span>Boucle de 4,8 km · 1 h 06 · D\+ 121 m</);
  L.lang = 'en'; assert.ok(VILLES().some(v => v[1] === 'Doha, Souq Waqif')); L.lang = 'fr';
  ctx.hist = []; done();
});
test('choisir une ville : son parcours plat (créé une seule fois, supprimable) est choisi pour la séance', async () => {
  const e = await init(); assert.equal(e.el('pvils').onclick(btn(null)), undefined);
  run.on = true; e.el('pvils').onclick(btn('doha-souq-waqif')); assert.equal(ctx.progs.length, 1); run.on = false;
  e.el('plib').hidden = false; e.el('pvils').onclick(btn('doha-souq-waqif')); await flush();
  const p = ctx.progs[0]; assert.equal(p.city, 'doha-souq-waqif'); assert.equal(p.name, 'Doha, souk Waqif'); assert.equal(p.theme, 'ville');
  assert.deepEqual(p.steps.map(s => [s.d, s.s, s.i]), [[180, 3.5, 0], ...Array(5).fill([[180, 4.2, 0], [120, 5, 0]]).flat(), [180, 3.5, 0]]);
  assert.deepEqual(p.steps.map(s => s.flat === true), [...Array(11).fill(false), true]);
  assert.equal(p.steps.reduce((a, s) => a + s.d, 0), 1860); assert.equal(p.steps.slice(1, -1).reduce((a, s) => a + s.d * s.s, 0) / 1500, 4.52);
  assert.deepEqual([p.steps[1].say, p.steps[2].say, p.steps[3].say], ['', 'On accélère un peu.', 'On ralentit un peu, respire.']);
  assert.equal(e.el('plib').hidden, true); assert.equal(e.el('psel').value, p.id); assert.equal(psel, 1); assert.equal(e.el('v-run').hidden, false);
  assert.match(e.el('psel').innerHTML, /Doha, souk Waqif/); assert.match(e.storage.getItem('tapis.programs.v1'), /"city":"doha-souq-waqif"/);
  assert.match(e.el('plist').innerHTML, new RegExp('data-d="' + p.id + '">Supprimer'));
  p.steps[1].d = 600; assert.equal(villeProg('doha-souq-waqif'), p); assert.equal(ctx.progs.length, 2); assert.equal(p.steps[1].d, 600);
  done();
});
test('tuile « Ville en 3D » : ses villes prêtes à l\'emploi, avec leur adresse ; « Parcours illustrés » de même', async () => {
  const e = await init(); e.el('pvil').onclick();
  assert.equal(e.el('plib').hidden, false); assert.equal(e.el('plib').dataset.mode, 'ville'); assert.equal(e.el('plibh').textContent, 'Ville en 3D'); assert.equal(location.hash, '#parcours/mes-parcours/ville');
  e.el('pill').onclick(); assert.equal(e.el('plib').dataset.mode, 'illus'); assert.equal(e.el('plibh').textContent, 'Parcours illustrés'); done();
});
test('une grande boucle : assez de cycles pour la parcourir en entier ; un parcours de ville d\'avant (31 min) prend la durée de sa boucle', async () => {
  await init(); assert.equal(cyclesFor(1.5), MIN_CYCLES); assert.equal(cyclesFor(4.83), 12);
  const p = villeProg('porto'); assert.equal(p.steps.length, 2 + 2 * 12); assert.equal(p.steps.at(-1).flat, true);
  assert.ok(p.steps.reduce((a, s) => a + s.s * s.d / 3600, 0) >= 4.83);
  const old = {id: 'o', city: 'porto', steps: villeProg('rome').steps.slice(0, 2).concat(Array(8).fill(villeProg('rome').steps[1]))};
  assert.equal(refit({...old, city: undefined}), false); assert.equal(refit({...old, city: 'nulle-part'}), false);
  const legacy = {id: 'l', city: 'porto', steps: villeProg('doha-souq-waqif').steps.map(s => ({...s}))};
  assert.equal(refit({...old, city: 'doha-souq-waqif'}), false, 'boucle déjà couverte : gardé'); assert.equal(refit({...legacy, city: 'doha-souq-waqif'}), false, 'petite boucle : 31 min suffisent');
  assert.equal(refit(legacy), true); assert.equal(legacy.steps.length, 26);
  const kept = old.steps.slice(0, -1), end = old.steps.at(-1);   // modifié et trop court (35 min pour 4,8 km) : ses étapes gardées, des cycles ajoutés avant la dernière
  assert.equal(refit(old), true); assert.deepEqual(old.steps.slice(0, kept.length), kept); assert.equal(old.steps.at(-1), end);
  assert.ok(old.steps.reduce((a, s) => a + s.s * s.d / 3600, 0) >= 4.83); assert.equal(refit(old), false);
  done();
});
