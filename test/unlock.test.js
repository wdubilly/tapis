import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { ORDER, level, looped, unlocked } from '../src/unlock.js';
import { lockCard, renderVilles, VILLES } from '../src/villes.js';
import { ctx } from '../src/store.js';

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
test('liste des villes : les ouvertes, puis la prochaine à gagner sous cadenas, et combien attendent derrière', async () => {
  const e = await setup(); ctx.hist = []; e.el('plib').hidden = false; e.el('plib').dataset.mode = 'ville'; renderVilles(); const h = e.el('pvils').innerHTML;
  assert.equal((h.match(/class="card pitem vrow"/g) || []).length, 1); assert.match(h, /data-city="doha-souq-waqif"/);
  assert.match(h, /class="card pitem vrow vlock">.*<svg class="vkey".*<b>Pune, vieille ville<\/b>/); assert.doesNotMatch(h, /data-city="pune-vieille-ville"/);
  assert.match(h, /À gagner : passe au niveau 2 \(encore 60 XP\) ou boucle une ville en entier, sur ton tapis\./); assert.match(h, /Puis encore 14 villes à gagner\./);
  assert.doesNotMatch(lockCard(VILLES()[0], 0), /Puis encore/);
  ctx.hist = VILLES().map(([city]) => s({city})); renderVilles(); assert.doesNotMatch(e.el('pvils').innerHTML, /vlock/); ctx.hist = []; done();
});
