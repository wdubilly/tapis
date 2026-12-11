import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { weekStart, dfmt, RECS, goalState, renderGoals } from '../src/history.js';
import { ctx, set } from '../src/store.js';

const DAY = 864e5;
const sess = (at, km = 5, climb = 100, extra = {}) => ({id: 's' + at, at, km, climb, dur: 3600, steps: 5000, load: 0, ...extra});
test('weekStart renvoie le lundi à minuit, même un dimanche', () => {
  assert.equal(weekStart(new Date(2023, 10, 15, 12).getTime()), new Date(2023, 10, 13).getTime());
  assert.equal(weekStart(new Date(2023, 10, 19, 23).getTime()), new Date(2023, 10, 13).getTime());
  assert.equal(weekStart(new Date(2023, 10, 13).getTime()), new Date(2023, 10, 13).getTime());
});
test('dfmt : jour et heure', () => assert.match(dfmt(new Date(2023, 10, 15, 8, 5).getTime()), /15 nov\.? · 08:05/));
test('formats des records', () => {
  const out = RECS.map(([, , f], i) => f([2.5, 1200, 5400, 12000, 7.5][i])); assert.deepEqual(out, ['2,5 km', '1 200 m', '1 h 30', '12 000', '7,5 kg']);
});
test('goalState : objectif en km, en dénivelé ou les deux', async () => {
  await setup(); const l = [{km: 3, climb: 100}, {km: 4}];
  assert.equal(goalState(l).ok, false); set.goalKm = 7; assert.equal(goalState(l).ok, true); set.goalKm = 8; assert.equal(goalState(l).ok, false);
  set.goalKm = ''; set.goalDp = 100; assert.equal(goalState(l).ok, true); set.goalKm = 7; set.goalDp = 200; assert.equal(goalState(l).ok, false); assert.equal(goalState(l).km, 7); done();
});
test('renderGoals sans objectif ni séance : invitation à en fixer un, pas de records', async () => {
  const e = await setup(); renderGoals(); assert.match(e.el('hgoal').innerHTML, /Fixe-toi un objectif/); assert.doesNotMatch(e.el('hgoal').innerHTML, /Records/); done();
});
test('renderGoals : barres, objectif atteint, série de semaines', async () => {
  const e = await setup(); const wk = weekStart(Date.now()); set.goalKm = 10; set.goalDp = 150;
  ctx.hist = [sess(wk + 1000, 12, 200), sess(wk - 3 * DAY, 11, 160), sess(wk - 10 * DAY, 11, 160), sess(wk - 24 * DAY, 11, 160)]; renderGoals();
  const h = e.el('hgoal').innerHTML; assert.match(h, /Objectif atteint cette semaine/); assert.match(h, /Série : 3 semaines d'affilée/); assert.match(h, /12,0 \/ 10 km/); assert.match(h, /class="goal ok"/); assert.match(h, /Records/); done();
});
test('renderGoals : semaine en cours non atteinte, série d\'une semaine, message d\'encouragement', async () => {
  const e = await setup(); const wk = weekStart(Date.now()); set.goalKm = 10; ctx.hist = [sess(wk - 3 * DAY, 11, 160)]; renderGoals();
  assert.match(e.el('hgoal').innerHTML, /Série : 1 semaine d'affilée/); assert.match(e.el('hgoal').innerHTML, /0 %/);
  ctx.hist = [sess(wk + 1000, 2, 0)]; renderGoals(); assert.match(e.el('hgoal').innerHTML, /Atteins-le pour lancer une série/); assert.match(e.el('hgoal').innerHTML, /20 %/); done();
});
test('renderGoals : objectif atteint sans série antérieure, et objectif de dénivelé seul', async () => {
  const e = await setup(); const wk = weekStart(Date.now()); set.goalDp = 100; ctx.hist = [sess(wk + 1000, 1, 150)]; renderGoals();
  assert.match(e.el('hgoal').innerHTML, /Objectif atteint cette semaine ! <\/b>Série : 1 semaine d'affilée\./); assert.doesNotMatch(e.el('hgoal').innerHTML, /km<\/span>/); assert.match(e.el('hgoal').innerHTML, /150 \/ 100 m de D\+/); done();
});
test('renderGoals : rappel de sauvegarde après cinq séances et 30 jours sans export', async () => {
  const e = await setup(); ctx.hist = Array.from({length: 5}, (_, k) => sess(1000 + k, 1, 0)); renderGoals(); assert.match(e.el('hgoal').innerHTML, /exporter tes données/);
  set.lastBackup = Date.now(); renderGoals(); assert.doesNotMatch(e.el('hgoal').innerHTML, /exporter tes données/); assert.doesNotMatch(e.el('hgoal').innerHTML, /<b>[^<]*lest/); done();
});
