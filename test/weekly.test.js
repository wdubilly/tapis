import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { BONUS, CHALLENGES, bonusXp, challenge, challengeOf } from '../src/weekly.js';
import { weekStart } from '../src/history.js';
import { level } from '../src/unlock.js';
import { renderSalles } from '../src/salles.js';
import { ctx } from '../src/store.js';

const WEEK = 7 * 864e5, mon = weekStart(new Date(2026, 11, 14, 12).getTime());
// la semaine dont le défi a la clé `key`
const weekOf = key => { for (let k = 0; k < 6; k++) { const w = mon + k * WEEK; if (challengeOf(w)[0] === key) return w; } };
const at = (w, o) => ({at: w + 36e5, dur: 600, km: 1, climb: 0, ...o});
test('un défi différent chaque semaine, le même toute la semaine, les six tour à tour', async () => {
  await setup(); const keys = new Set();
  for (let k = 0; k < 6; k++) { const w = mon + k * WEEK; assert.equal(challengeOf(w + 6 * 864e5)[0], challengeOf(w)[0]); keys.add(challengeOf(w)[0]); }
  assert.equal(keys.size, CHALLENGES.length); done();
});
test('chaque défi compte ce qu\'il faut, sur un vrai tapis et dans sa semaine seulement', async () => {
  await setup(); let w = weekOf('km');
  assert.deepEqual(challenge([at(w, {km: 4.6}), at(w, {km: 5.5}), at(w, {km: 9, sim: true}), at(w - WEEK, {km: 9})], w), {key: 'km', label: 'Marche 10 km cette semaine', have: 10, goal: 10, done: true});
  w = weekOf('villes'); assert.equal(challenge([at(w, {city: 'rome'}), at(w, {city: 'rome-courte'}), at(w, {})], w).have, 1);
  assert.equal(challenge([at(w, {city: 'rome'}), at(w, {city: 'paris'})], w).done, true);
  w = weekOf('dp'); assert.equal(challenge([at(w, {climb: 80.4}), at(w, {})], w).have, 80);
  w = weekOf('relief'); assert.equal(challenge([at(w, {city: 'paris'}), at(w, {city: 'porto'}), at(w, {city: 'rome'})], w).done, true);
  w = weekOf('seances'); assert.equal(challenge([at(w, {dur: 1200}), at(w, {dur: 1199})], w).have, 1);
  w = weekOf('nature'); assert.equal(challenge([at(w, {salle: 'nature'})], w).label, '1 randonnée en Natural mood'); done();
});
test('un défi réussi rapporte 60 XP, une fois par semaine : de quoi passer un niveau', async () => {
  await setup(); const w = weekOf('seances'), four = [0, 1, 2, 3].map(k => at(w, {dur: 1200, at: w + k * 864e5}));
  assert.equal(bonusXp(four), BONUS); assert.equal(bonusXp([...four, ...four]), BONUS); assert.equal(bonusXp(four.slice(1)), 0); assert.equal(bonusXp([]), 0);
  assert.deepEqual([level(four).n, level(four).xp], [2, 80], '80 min + 60 XP = 140 XP : niveau 2, et 80 XP vers le 3'); done();
});
test('accueil : le défi de la semaine sous le niveau, avec où l\'on en est, puis « Réussi »', async () => {
  const e = await setup(); ctx.hist = [{id: 'o', at: 1, dur: 0}]; renderSalles(); assert.match(e.el('pgame').innerHTML, /<div class="gweek"><svg[^>]*>.*<\/svg><span><small>Défi de la semaine<\/small>[^<]+<\/span><strong>0 \/ \d+ · \+60 XP<\/strong>/);
  const c = challengeOf(Date.now()), now = Date.now();
  ctx.hist = [{at: now, dur: 1800, km: 20, climb: 400, city: 'porto', salle: 'nature'}, {at: now, dur: 1800, km: 1, climb: 1, city: 'lyon-fourviere'},
    {at: now, dur: 1800, km: 1, climb: 1}, {at: now, dur: 1800, km: 1, climb: 1}];
  renderSalles(); assert.match(e.el('pgame').innerHTML, /class="gweek ok".*Réussi · \+60 XP/, c[0]); ctx.hist = []; done();
});
