import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { GIFT, ORDER, credits, gift, level, looped, passes, pick, unlocked, wonSay } from '../src/unlock.js';
import { terrainOf } from '../src/cityterrain.js';
import catalog from '../ville/data/villes.json' with { type: 'json' };
import { BATCH, moreVilles, passNote, renderVilles, usePass, VILLES } from '../src/villes.js';
import { ctx, set } from '../src/store.js';

const s = o => ({at: 1, dur: 0, km: 0, ...o});
const fresh = async () => { const e = await setup(); ctx.hist = []; delete set.cityPicks; set.cityGift = []; location.search = ''; e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; return e; };
test('l\'ordre de la liste : de la boucle la plus courte à la plus longue', async () => {
  await setup(); const o = ORDER(), km = id => VILLES().find(v => v[0] === id)[2];
  assert.equal(o.length, VILLES().length); assert.equal(o[0], 'doha-souq-waqif');
  for (let i = 1; i < o.length; i++) assert.ok(km(o[i]) >= km(o[i - 1]), o[i]); done();
});
test('une ville gagnée au départ ; une de plus par niveau gagné et par ville bouclée en entier ; seulement sur un vrai tapis', async () => {
  await fresh();
  assert.equal(credits([]), 1); assert.equal(unlocked([]).size, 0);   // au départ, rien d'ouvert : la première se choisit
  assert.equal(credits([s({dur: 3600})]), 2);   // niveau 2
  assert.equal(credits([s({dur: 3600, sim: true})]), 1); assert.equal(level([s({dur: 3600, sim: true})]).n, 1);   // simulateur : rien
  const souq = s({city: 'doha-souq-waqif', km: 1.5});   // 1,5 km sur 1,52 : bouclée (5 % de marge)
  assert.deepEqual([...looped([souq])], ['doha-souq-waqif']); assert.equal(credits([souq]), 2);
  assert.equal(looped([s({city: 'doha-souq-waqif', km: 1})]).size, 0); assert.equal(looped([{...souq, sim: true}]).size, 0); assert.equal(looped([s({city: 'nulle-part', km: 99})]).size, 0);
  done();
});
test('une ville gagnée se dépense sur la ville de son choix, même la plus longue ; plus de passe, plus de choix', async () => {
  await fresh(); const last = ORDER().at(-1);
  assert.equal(passes(), 1); assert.ok(pick(last)); assert.deepEqual(set.cityPicks, [last]); assert.ok(unlocked().has(last));
  assert.equal(passes(), 0); assert.equal(pick('porto'), false); assert.equal(unlocked().size, 1);
  ctx.hist = [s({dur: 3600})]; assert.equal(passes(), 1); assert.equal(pick(last), false);   // déjà ouverte : le passe reste
  assert.ok(pick('porto')); assert.equal(passes(), 0); done();
});
test('une ville déjà marchée reste ouverte, même sans passe, même sur le simulateur', async () => {
  await fresh(); const last = ORDER().at(-1), u = unlocked([s({city: last, sim: true})]);
  assert.equal(u.size, 1); assert.ok(u.has(last)); done();
});
test('?drw dans l\'adresse : toutes les villes ouvertes pour les essayer, les passes restent', async () => {
  const e = await fresh(); location.search = '?drw';
  assert.equal(unlocked().size, VILLES().length); assert.equal(passes(), 1);
  renderVilles(); assert.doesNotMatch(e.el('pvils').innerHTML, /vlock|vwin/); location.search = ''; done();
});
test('liste des villes : au départ, toutes à choisir sous cadenas, avec « Ouvrir »', async () => {
  const e = await fresh(); renderVilles(); let h = e.el('pvils').innerHTML;
  assert.doesNotMatch(h, /class="card pitem vrow"/); assert.equal((h.match(/class="card pitem vrow vlock"/g) || []).length, BATCH, 'par paquets');
  assert.match(h, new RegExp('<button class="vmore" id="vmore">Voir les ' + (VILLES().length - BATCH) + ' autres villes</button>'));
  // « Voir … » (ou le bas de la liste atteint) : le paquet suivant, jusqu'à la dernière ; plus rien ensuite
  let added = ''; const b = e.el('vmore'); b.insertAdjacentHTML = (w, x) => { added += x; }; b.remove = () => {};
  for (let k = 0; k < 10; k++) moreVilles(); assert.equal((added.match(/class="card pitem vrow vlock"/g) || []).length, VILLES().length - BATCH);
  assert.equal((added.match(/id="vmore"/g) || []).length, Math.ceil((VILLES().length - BATCH) / BATCH) - 1);
  // au bas de la liste : le navigateur prévient (IntersectionObserver), le paquet suivant s'écrit seul
  const seen = []; globalThis.IntersectionObserver = class { constructor(f) { this.f = f; seen.push(this); } observe() {} disconnect() { this.off = true; } };
  added = ''; renderVilles(); seen[0].f([{isIntersecting: false}]); assert.equal(added, ''); seen[0].f([{isIntersecting: true}]); assert.ok(seen[0].off); assert.match(added, /vlock/);
  delete globalThis.IntersectionObserver; h = e.el('pvils').innerHTML;
  assert.ok(h.includes('<h3 class="vwin">À gagner (' + VILLES().length + ')</h3><p class="vpass">4 villes offertes pour commencer, et une de plus en cadeau'));
  assert.equal((h.match(/data-pass="/g) || []).length, BATCH); assert.match(h, /data-pass="doha-souq-waqif" aria-label="Ouvrir Doha, souk Waqif">Ouvrir</);
  done();
});
test('liste des villes : passes en réserve, ou comment gagner la prochaine', async () => {
  const e = await fresh(); set.cityPicks = ['porto']; renderVilles(); let h = e.el('pvils').innerHTML;
  assert.match(h, /data-city="porto"/); assert.doesNotMatch(h, /data-pass/);
  assert.match(h, /Prochaine ville à gagner : passe au niveau 2 \(encore 60 XP\) ou boucle une ville en entier, sur ton tapis\./);
  ctx.hist = [s({dur: 3600})]; renderVilles(); h = e.el('pvils').innerHTML; assert.match(h, /Tu as une ville à choisir/); assert.match(h, /data-pass="doha-souq-waqif"/);
  assert.match(passNote(3, false), /Tu as 3 villes à choisir : ouvre celles que tu veux\./);
  ctx.hist = VILLES().map(([city]) => s({city, sim: true})); renderVilles(); assert.doesNotMatch(e.el('pvils').innerHTML, /vlock|vwin/); done();
});
test('« Ouvrir » : après confirmation, la ville choisie s\'ouvre et le passe est dépensé', async () => {
  const e = await fresh();
  let answer = false; e.el('dlg').showModal = () => { queueMicrotask(() => (answer ? e.el('dlgok') : e.el('dlgno')).onclick()); }; e.el('dlg').close = () => {};
  await usePass('porto'); assert.equal(set.cityPicks, undefined);   // refusé : rien
  assert.match(e.el('dlgt').textContent, /^Ouvrir Porto, Ribeira et pont Dom-Luís \? Ce choix est définitif\./);
  answer = true; await usePass('porto'); assert.deepEqual(set.cityPicks, ['porto']); assert.match(e.el('pvils').innerHTML, /data-city="porto"/);
  await usePass('rome'); await usePass('nulle-part'); assert.deepEqual(set.cityPicks, ['porto']);   // plus de passe ; ville inconnue
  ctx.hist = [s({dur: 3600})]; await usePass('porto'); assert.deepEqual(set.cityPicks, ['porto']);   // déjà ouverte : rien
  delete set.cityPicks; done();
});
test('l\'appui sur « Ouvrir » passe par la liste des villes ; l\'annonce des villes gagnées', async () => {
  const e = await fresh(); const { bindEditor } = await import('../src/bind-editor.js'); bindEditor();
  e.el('dlg').showModal = () => {}; e.el('dlgt').textContent = '';
  renderVilles(); Object.assign(e.el('vmore'), {insertAdjacentHTML: (w, x) => { e.el('pvils').innerHTML += x; }, remove() {}}); e.el('pvils').onclick({target: {closest: q => q === '#vmore' ? {} : null}}); assert.match(e.el('pvils').innerHTML, /vlock/);   // « Voir … »
  e.el('pvils').onclick({target: {closest: q => q.includes('data-pass') ? {dataset: {pass: 'rome'}} : null}});
  assert.match(e.el('dlgt').textContent, /^Ouvrir Rome, centre historique \?/);
  assert.equal(wonSay(0), ''); assert.equal(wonSay(1), 'Ville gagnée ! Choisis-la dans Gaming mood.'); assert.equal(wonSay(2), '2 villes gagnées ! Choisis-les dans Gaming mood.'); done();
});
test('au départ, 4 villes offertes au hasard, une de chaque terrain et une de plus, tirées une seule fois ; le passe en ouvre une cinquième', async () => {
  const e = await fresh(); delete set.cityGift; let k = 0; const rand = () => (k++ * 0.37) % 1;
  const g = gift(rand), terr = id => { const c = Object.values(catalog).find(x => x.itinerary === id); return terrainOf(c.lengthKm, c.hillM); };
  assert.equal(g.length, GIFT); assert.equal(new Set(g).size, GIFT); assert.deepEqual(g.slice(0, 3).map(terr), ['plat', 'vallon', 'montee']);
  assert.ok(g.every(id => !/-courte$/.test(id))); assert.deepEqual(gift(() => 0.99), g, 'gardées'); assert.match(e.storage.getItem('tapis.settings.v1'), /"cityGift":\[/);
  assert.equal(unlocked().size, GIFT); assert.equal(passes(), 1); const other = ORDER().find(id => !g.includes(id)); assert.ok(pick(other)); assert.equal(unlocked().size, GIFT + 1);
  renderVilles(); assert.match(e.el('pvils').innerHTML, /Prochaine ville à gagner/); done();
});
