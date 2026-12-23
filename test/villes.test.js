import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { mkProg } from './helpers/prog.js';
import { bindEditor } from '../src/bind-editor.js';
import { renderList, showLib } from '../src/editor.js';
import { L, loadLang } from '../src/i18n.js';
import { run } from '../src/runstate.js';
import { ctx } from '../src/store.js';
import { MIN_CYCLES, VILLES, aboutOpen, card, cyclesFor, refit, variantsOf, villeProg } from '../src/villes.js';
import { ABOUT, aboutOf } from '../src/cityabout.js';
import { ORDER, unlocked } from '../src/unlock.js';

let psel = 0;
const init = async () => { const e = await setup(); bindEditor(); ctx.progs = [mkProg()]; psel = 0; e.el('psel').onchange = () => { psel++; }; return e; };
const btn = city => ({target: {closest: s => s === 'button[data-city]' && city ? {dataset: {city}} : null}});

test('villes en 3D sous « Mes parcours » : une carte par ville du moteur (ville/data/villes.json), avec la longueur de sa boucle', async () => {
  const e = await init(); renderList(); assert.equal(e.el('pvils').innerHTML, '');   // liste des villes fermée : rien de dessiné
  ctx.hist = VILLES().map(([city]) => ({at: 1, city, dur: 60}));   // toutes déjà marchées : toutes ouvertes
  e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; renderList(); const h = e.el('pvils').innerHTML;
  assert.equal(h.match(/class="card pitem vrow"/g).length, VILLES().length); assert.doesNotMatch(h, /vlock/);
  assert.match(h, /<b>Doha, souk Waqif<\/b><span>Boucle de \d,\d km · \d+ min · D\+\s8\sm<\/span><i class="vter t-plat">Plat · fractionné<\/i>/);
  assert.match(h, /Paris, la Cité et le Louvre<\/b><span>[^<]+<\/span><i class="vter t-vallon">Vallonné</); assert.match(h, /pont Dom-Luís<\/b><span>[^<]+<\/span><i class="vter t-montee">Montée</); assert.match(h, /data-city="rome">Choisir/);
  for (const [id, n, km, m] of VILLES()) { assert.ok(id && n && km > .5 && m >= 0, id); }
  assert.doesNotMatch(card(['x', 'X', 2, undefined]), /D\+/);   // relief pas encore calculé : pas de dénivelé
  assert.match(h, /Porto, Ribeira et pont Dom-Luís<\/b><span>Boucle de 4,8 km · 1 h 11 · D\+\s121\sm</);   // en montée : 13 cycles réguliers
  villeProg('porto').steps.length = 2; renderList(); assert.match(e.el('pvils').innerHTML, /pont Dom-Luís<\/b><span>Boucle de 4,8 km · 1 h 11 · D\+\s121\sm</);
  L.lang = 'en'; assert.ok(VILLES().some(v => v[1] === 'Doha, Souq Waqif')); L.lang = 'fr';
  ctx.hist = []; done();
});
test('choisir une ville : son parcours plat (créé une seule fois, supprimable) est choisi pour la séance', async () => {
  const e = await init(); assert.equal(e.el('pvils').onclick(btn(null)), undefined);
  run.on = true; e.el('pvils').onclick(btn('doha-souq-waqif')); assert.equal(ctx.progs.length, 1); run.on = false;
  e.el('plib').hidden = false; e.el('pvils').onclick(btn('doha-souq-waqif')); await flush();
  const p = ctx.progs[0]; assert.equal(p.city, 'doha-souq-waqif'); assert.equal(p.name, 'Doha, souk Waqif'); assert.equal(p.theme, 'ville');
  assert.deepEqual(p.steps.map(s => [s.d, s.s, s.i]), [[180, 3.5, 0], ...Array(5).fill([[180, 4, 0], [120, 5.4, 0]]).flat(), [180, 3.5, 0]]);   // ville plate : un vrai fractionné
  assert.deepEqual(p.steps.map(s => s.flat === true), [...Array(11).fill(false), true]);
  assert.equal(p.steps.reduce((a, s) => a + s.d, 0), 1860); assert.equal(p.steps.slice(1, -1).reduce((a, s) => a + s.d * s.s, 0) / 1500, 4.56);
  assert.deepEqual([p.steps[1].say, p.steps[2].say, p.steps[3].say], ['', 'Fractionné : on accélère !', 'Récupère, allure tranquille.']);
  assert.equal(e.el('plib').hidden, true); assert.equal(e.el('psel').value, p.id); assert.equal(psel, 1); assert.equal(e.el('v-run').hidden, false);
  assert.match(e.el('psel').innerHTML, /Doha, souk Waqif/); assert.match(e.storage.getItem('tapis.programs.v1'), /"city":"doha-souq-waqif"/);
  showLib(true); assert.match(e.el('plist').innerHTML, new RegExp('data-d="' + p.id + '">Supprimer'));
  p.steps[1].d = 600; assert.equal(villeProg('doha-souq-waqif'), p); assert.equal(ctx.progs.length, 2); assert.equal(p.steps[1].d, 600);
  done();
});
test('tuile « Ville en 3D » : ses villes prêtes à l\'emploi, avec leur adresse ; « Parcours illustrés » de même', async () => {
  const e = await init(); e.el('pvil').onclick();
  assert.equal(e.el('plib').hidden, false); assert.equal(e.el('plib').dataset.mode, 'ville'); assert.equal(e.el('plibh').innerHTML, 'Gaming mood<small>Ville en 3D</small>'); assert.equal(location.hash, '#parcours/mes-parcours/ville');
  e.el('pill').onclick(); assert.equal(e.el('plib').dataset.mode, 'illus'); assert.equal(e.el('plibh').innerHTML, 'Fitness mood<small>Séances illustrées</small>'); assert.equal(e.el('psaved').textContent, 'Séances à essayer'); done();
});
test('une grande boucle : assez de cycles pour la parcourir en entier ; un parcours de ville d\'avant (31 min) prend la durée de sa boucle', async () => {
  await init(); assert.equal(cyclesFor(1.5), MIN_CYCLES); assert.equal(cyclesFor(4.83), 12);
  const p = villeProg('porto'); assert.equal(p.steps.length, 2 + 13); assert.equal(p.steps.at(-1).flat, true);   // en montée : 13 cycles de 5 min réguliers
  assert.ok(p.steps.slice(1, -1).every(s => s.s === 4.4 && s.d === 300));
  assert.ok(p.steps.reduce((a, s) => a + s.s * s.d / 3600, 0) >= 4.83);
  const old = {id: 'o', city: 'porto', steps: villeProg('rome').steps.slice(0, 2).concat(Array(8).fill(villeProg('rome').steps[1]))};
  assert.equal(refit({...old, city: undefined}), false); assert.equal(refit({...old, city: 'nulle-part'}), false);
  const legacy = {id: 'l', city: 'porto', steps: villeProg('doha-souq-waqif').steps.map(s => ({...s}))};
  assert.equal(refit({...old, city: 'doha-souq-waqif'}), false, 'boucle déjà couverte : gardé'); assert.equal(refit({...legacy, city: 'doha-souq-waqif'}), false, 'petite boucle : 31 min suffisent');
  assert.equal(refit(legacy), true); assert.ok(legacy.steps.reduce((a, s) => a + s.s * s.d / 3600, 0) >= 4.83);
  const kept = old.steps.slice(0, -1), end = old.steps.at(-1);   // modifié et trop court (35 min pour 4,8 km) : ses étapes gardées, des cycles ajoutés avant la dernière
  assert.equal(refit(old), true); assert.deepEqual(old.steps.slice(0, kept.length), kept); assert.equal(old.steps.at(-1), end);
  assert.ok(old.steps.reduce((a, s) => a + s.s * s.d / 3600, 0) >= 4.83); assert.equal(refit(old), false);
  done();
});
test('le terrain d\'une ville : plate sous 8 m de D+ par km, en montée dès 15, vallonnée entre les deux ; sans relief, vallonnée', async () => {
  await init(); const { terrainOf, TERRAINS } = await import('../src/villes.js');
  assert.equal(terrainOf(4, 31), 'plat'); assert.equal(terrainOf(4, 32), 'vallon'); assert.equal(terrainOf(4, 59), 'vallon'); assert.equal(terrainOf(4, 60), 'montee'); assert.equal(terrainOf(4, undefined), 'vallon');
  assert.deepEqual(Object.keys(TERRAINS), ['plat', 'vallon', 'montee']);
  const p = villeProg('paris'); assert.deepEqual(p.steps.slice(1, 3).map(s => s.s), [4.2, 5]);   // vallonnée : comme avant
  const { setGoal } = await import('../src/villes.js'); setGoal(p, 'm30'); assert.equal(p.steps.reduce((a, s) => a + s.d, 0), 1800); done();
});
test('un parcours de ville en montée resté à sa forme de départ (31 min) reçoit la durée de sa boucle', async () => {
  await init(); const st = (d, s) => ({d, s, i: 0}), legacy = {id: 'm', city: 'porto', steps: [st(180, 3.5), ...Array(5).fill(st(300, 4.4)), {...st(180, 3.5), flat: true}]};
  assert.equal(refit(legacy), true); assert.equal(legacy.steps.length, 2 + 13); done();
});
test('autres boucles : une touche « Boucle courte » sous la ville, avec sa longueur et son terrain ; elles ne sont ni des villes à part ni à gagner', async () => {
  const e = await init(); ctx.hist = VILLES().map(([city]) => ({at: 1, city, dur: 60}));
  e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; renderList(); const h = e.el('pvils').innerHTML;
  assert.match(h, /data-city="rome">Choisir<\/button><small[^>]*>[^<]*<\/small><button class="vchip" data-city="rome-courte">Boucle courte · 2,\d\u00a0km<\/button>/);
  assert.match(h, /data-city="quebec-vieux-quebec-courte">Boucle courte · 1,\d\u00a0km · Vallonné</);   // terrain dit seulement s'il change
  assert.equal(VILLES().some(v => /-courte$/.test(v[0])), false); assert.ok(variantsOf('rome').length === 1); assert.deepEqual(variantsOf('vidauban-chateauneuf'), []);
  const p = villeProg('rome-courte'); assert.equal(p.name, 'Rome, centre historique · Boucle courte'); assert.ok(p.steps.length >= 3); assert.equal(villeProg('rome-courte'), p);
  assert.ok(!ORDER().includes('rome-courte')); assert.ok(!unlocked().has('rome-courte')); done();
});
test('un mot sur chaque ville, replié sous « Le parcours », dans la langue de l\'appli ; une ville sans mot n\'en montre pas', async () => {
  const e = await init(); ctx.hist = VILLES().map(([city]) => ({at: 1, city, dur: 60}));
  for (const [id] of VILLES()) { assert.ok(ABOUT[id], id); assert.ok(ABOUT[id].length > 40, id); }
  e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; renderList();
  assert.match(e.el('pvils').innerHTML, /<details class="vabout" data-about="marseille-vieux-port"><summary>Le parcours<\/summary><\/details>/);
  const html = [], d = {open: false, dataset: {about: 'marseille-vieux-port'}, querySelector: () => html.length ? {} : null, insertAdjacentHTML: (w, h) => html.push(h)};
  aboutOpen(d); assert.equal(html.length, 0, 'replié : rien'); d.open = true; aboutOpen(d); aboutOpen(d); assert.deepEqual(html, ['<p>' + aboutOf('marseille-vieux-port') + '</p>']);
  aboutOpen({open: true, dataset: {}});
  await loadLang('de'); await loadLang('es'); L.lang = 'en'; assert.match(aboutOf('rome'), /^Squares, fountains/); L.lang = 'de'; assert.match(aboutOf('lyon-fourviere'), /^Vom Vieux-Lyon/); L.lang = 'es'; assert.match(aboutOf('lyon-fourviere'), /^Del Vieux-Lyon/); L.lang = 'fr';
  assert.equal(aboutOf('ville-inconnue'), ''); assert.doesNotMatch(card(['ville-inconnue', 'X', 2, 10, 'plat']), /vabout/); done();
});
