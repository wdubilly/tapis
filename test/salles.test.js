import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { SALLES, forYou, level, quest, renderSalles, salleOf, streak } from '../src/salles.js';
import { weekStart } from '../src/history.js';
import { VILLES } from '../src/villes.js';
import { ctx, set } from '../src/store.js';

const NOW = new Date(2026, 11, 18, 12).getTime(), D = 864e5;
const rec = (o = {}) => ({at: NOW, dur: 600, climb: 0, done: true, name: 'X', theme: 'foret', ...o});

test('la salle d\'une séance : notée à l\'enregistrement, sinon devinée (plan, nom de ville, Fitness par défaut)', async () => {
  await setup();
  assert.equal(salleOf(rec({salle: 'nature'})), 'nature'); assert.equal(salleOf(rec({plan: '0-1'})), 'training');
  assert.equal(salleOf(rec({theme: 'ville', name: VILLES()[0][1]})), 'ville'); assert.equal(salleOf(rec({theme: 'ville', name: 'Escaliers de la ville'})), 'fitness');
  assert.equal(salleOf(rec()), 'fitness'); done();
});
test('« Pour toi » : la salle la plus marchée des vingt dernières séances ; sans séance, aucune', async () => {
  await setup(); assert.equal(forYou([]), null);
  assert.equal(forYou([rec({salle: 'nature'}), rec({salle: 'ville'}), rec({salle: 'nature'})]), 'nature');
  assert.equal(forYou([...Array(20).fill(rec({salle: 'ville'})), ...Array(30).fill(rec({salle: 'nature'}))]), 'ville'); done();
});
test('série : les jours d\'affilée jusqu\'à aujourd\'hui, ou jusqu\'à hier si la séance du jour reste à faire', async () => {
  await setup(); assert.equal(streak([], NOW), 0);
  assert.equal(streak([rec(), rec({at: NOW - D}), rec({at: NOW - 2 * D}), rec({at: NOW - 4 * D})], NOW), 3);
  assert.equal(streak([rec({at: NOW - D}), rec({at: NOW - 2 * D})], NOW), 2); assert.equal(streak([rec({at: NOW - 3 * D})], NOW), 0); done();
});
test('niveau : une minute = 1 XP, 60 × n XP pour passer du niveau n au suivant', async () => {
  await setup(); assert.deepEqual(level([]), {n: 1, xp: 0, need: 60});
  assert.deepEqual(level([rec({dur: 3600})]), {n: 2, xp: 0, need: 120}); assert.deepEqual(level([rec({dur: 5 * 3600}), rec({dur: undefined})]), {n: 3, xp: 120, need: 180}); done();
});
test('les défis : villes gagnées (celles choisies et celles déjà marchées), dénivelé du mois, séances de la semaine, semaine du plan', async () => {
  await setup(); ctx.plan = null; set.cityGift = []; const n = VILLES().length;
  assert.deepEqual(quest('ville', [rec({salle: 'ville', city: 'porto'}), rec({salle: 'ville', city: 'porto'}), rec({salle: 'ville', city: 'rome', done: false}), rec({salle: 'ville'})], NOW), ['Villes gagnées', '2 / ' + n]);
  assert.deepEqual(quest('nature', [rec({salle: 'nature', climb: 120}), rec({salle: 'nature', climb: 80, at: NOW - 30 * D}), rec({salle: 'nature', climb: undefined})], NOW), ['Dénivelé ce mois-ci', '120 m']);
  const wk = weekStart(NOW); assert.deepEqual(quest('fitness', [rec(), rec({at: wk - 1})], NOW), ['Défi : 3 séances cette semaine', '1 / 3']);
  assert.equal(quest('fitness', Array(5).fill(rec()), NOW)[1], '3 / 3');
  assert.deepEqual(quest('training', [], NOW), ['Pas encore de plan : choisis-en un', '']);
  ctx.plan = {id: 'reprise', start: weekStart(Date.now()), done: ['0-1']}; assert.deepEqual(quest('training'), ['Semaine 1 du plan', '1 / 3']); ctx.plan = null; done();
});
test('l\'onglet Marcher : quatre salles, leur décor, leur défi ; niveau et série en tête ; « Pour toi » sur une seule', async () => {
  const e = await setup(); ctx.hist = []; renderSalles(); assert.equal(e.el('pgame').innerHTML, '', 'pas encore marché : ni niveau ni défi');
  ctx.hist = [{id: 'o', at: 1, dur: 0}]; renderSalles();
  assert.match(e.el('pgame').innerHTML, /Niveau 1<\/b><span>60 XP avant le niveau 2/); assert.doesNotMatch(e.el('pgame').innerHTML, /affilée/);
  for (const s of SALLES) { const h = e.el(s.btn).innerHTML; assert.match(e.el(s.btn).className, new RegExp('^salle s-' + s.id + '( pick)?$')); assert.match(h, s.id === 'training' ? /^<span class="sdeco"><svg class="sart" viewBox="0 0 360 112"[^]*<\/svg><span class="stag">/ : /^<span class="sdeco"><span class="stag">/); assert.match(h, /class="squest"/); assert.match(h, /Entrer/); }
  assert.equal(SALLES.filter(s => / pick$/.test(e.el(s.btn).className)).length, 1, '« Pour toi » sur une seule');
  assert.match(e.el('pvil').innerHTML, /Salle 1 · Gaming mood.*<small>\d+ villes<\/small>/); assert.doesNotMatch(e.el('pmap').innerHTML, /<small>/);
  ctx.hist = [rec({at: Date.now(), salle: 'nature', dur: 4000})]; renderSalles();
  assert.match(e.el('pgame').innerHTML, /1 j d'affilée/); assert.equal(e.el('pmap').className, 'salle s-nature pick'); assert.match(e.el('pmap').innerHTML, /Pour toi/);
  assert.match(e.el('pgame').innerHTML, /<em style="width:\d+%">/); ctx.hist = []; done();
});
test('liste « Mes parcours » ouverte : les salles de l\'accueil se vident, et reviennent à la fermeture', async () => {
  const e = await setup(); ctx.hist = [{id: 'o', at: 1, dur: 0}]; const { showLib } = await import('../src/editor.js'); await import('../src/salles.js');
  showLib(true); assert.equal(e.el('pvil').innerHTML, ''); assert.equal(e.el('pgame').innerHTML, '');
  showLib(false); assert.match(e.el('pvil').innerHTML, /Ville en 3D/); assert.match(e.el('pgame').innerHTML, /Niveau 1/); done();
});
