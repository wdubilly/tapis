import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { ORDER, level, looped, unlocked } from '../src/unlock.js';
import { lockCard, miniLock, renderVilles, usePass, VILLES } from '../src/villes.js';
import { ctx, set } from '../src/store.js';

const s = o => ({at: 1, dur: 0, km: 0, ...o});
test('l\'ordre où on gagne les villes : de la boucle la plus courte à la plus longue', async () => {
  await setup(); const o = ORDER(), km = id => VILLES().find(v => v[0] === id)[2];
  assert.equal(o.length, VILLES().length); assert.equal(o[0], 'doha-souq-waqif');
  for (let i = 1; i < o.length; i++) assert.ok(km(o[i]) >= km(o[i - 1]), o[i]); done();
});
test('une ville au départ ; une de plus par niveau gagné et par ville bouclée en entier ; seulement sur un vrai tapis', async () => {
  await setup();
  assert.deepEqual([...unlocked([])], [ORDER()[0]]);
  assert.equal(unlocked([s({dur: 3600})]).size, 2);   // niveau 2
  assert.equal(unlocked([s({dur: 3600, sim: true})]).size, 1); assert.equal(level([s({dur: 3600, sim: true})]).n, 1);   // simulateur : rien
  const souq = s({city: 'doha-souq-waqif', km: 1.5});   // 1,5 km sur 1,52 : bouclée (5 % de marge)
  assert.deepEqual([...looped([souq])], ['doha-souq-waqif']); assert.equal(unlocked([souq]).size, 2);
  assert.equal(looped([s({city: 'doha-souq-waqif', km: 1})]).size, 0); assert.equal(looped([{...souq, sim: true}]).size, 0); assert.equal(looped([s({city: 'nulle-part', km: 99})]).size, 0);
  done();
});
test('une ville déjà marchée reste ouverte, même hors de son tour, même sur le simulateur', async () => {
  await setup(); const last = ORDER().at(-1), u = unlocked([s({city: last, sim: true})]);
  assert.equal(u.size, 2); assert.ok(u.has(last)); assert.ok(u.has(ORDER()[0])); done();
});
test('liste des villes : les ouvertes, puis toutes celles à gagner sous cadenas, la prochaine avec son chemin', async () => {
  const e = await setup(); ctx.hist = []; delete set.cityPass; e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; renderVilles(); const h = e.el('pvils').innerHTML;
  assert.equal((h.match(/class="card pitem vrow"/g) || []).length, 1); assert.match(h, /data-city="doha-souq-waqif"/);
  assert.equal((h.match(/class="card pitem vrow vlock"/g) || []).length, VILLES().length - 1); assert.match(h, /<h3 class="vwin">À gagner \(15\)<\/h3><p class="vpass">Tu as un passe/);
  assert.match(h, /<b>Pune, vieille ville<\/b>.*Prochaine à gagner : passe au niveau 2 \(encore 60 XP\) ou boucle une ville en entier, sur ton tapis\./); assert.doesNotMatch(h, /data-city="pune-vieille-ville"/);
  assert.equal((h.match(/data-pass="/g) || []).length, VILLES().length - 1); assert.match(h, /data-pass="porto" aria-label="Ouvrir Porto, Ribeira et pont Dom-Luís avec mon passe">Ouvrir avec mon passe/);
  assert.equal((h.match(/Prochaine à gagner/g) || []).length, 1); assert.doesNotMatch(miniLock(VILLES()[0]), /<small>/);
  ctx.hist = VILLES().map(([city]) => s({city})); renderVilles(); assert.doesNotMatch(e.el('pvils').innerHTML, /vlock|vwin/); ctx.hist = []; done();
});
test('le passe : une seule fois, la ville choisie s\'ouvre (après confirmation), les autres restent à gagner', async () => {
  const e = await setup(); ctx.hist = []; delete set.cityPass; e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville';
  let answer = false; e.el('dlg').showModal = () => { queueMicrotask(() => (answer ? e.el('dlgok') : e.el('dlgno')).onclick()); }; e.el('dlg').close = () => {};
  await usePass('porto'); assert.equal(set.cityPass, undefined);   // refusé : rien
  answer = true; await usePass('porto'); assert.equal(set.cityPass, 'porto'); assert.ok(unlocked().has('porto')); assert.equal(unlocked().size, 2);
  assert.match(e.el('dlgt').textContent, /^Ouvrir Porto, Ribeira et pont Dom-Luís avec ton passe \? Il ne sert qu'une fois/);
  const h = e.el('pvils').innerHTML; assert.match(h, /data-city="porto"/); assert.doesNotMatch(h, /data-pass|vpass/);   // le passe a servi
  await usePass('rome'); assert.equal(set.cityPass, 'porto'); await usePass('nulle-part'); assert.equal(set.cityPass, 'porto');
  e.el('pvils').onclick ??= null; delete set.cityPass; done();
});
test('l\'appui sur « Ouvrir avec mon passe » passe par la liste des villes', async () => {
  const e = await setup(); const { bindEditor } = await import('../src/bind-editor.js'); bindEditor(); ctx.hist = []; delete set.cityPass;
  e.el('dlg').showModal = () => {}; e.el('dlgt').textContent = '';
  e.el('pvils').onclick({target: {closest: q => q.includes('data-pass') ? {dataset: {pass: 'rome'}} : null}});
  assert.match(e.el('dlgt').textContent, /^Ouvrir Rome, centre historique avec ton passe/); done();   // la confirmation est posée
});
