import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { GAITS, RUN, gait, pace, paceAll, paced } from '../src/gait.js';
import { genProg } from '../src/generator.js';
import { cyclesFor, minsFor, stepsForMin } from '../src/villes.js';
import { ctx, set } from '../src/store.js';

const steps = () => [{d: 60, s: 3.5}, {d: 60, s: 4.2}, {d: 60, s: 5}, {d: 60, s: 4.2}, {d: 60, s: 5}, {d: 60, s: 3.5}];
test('l\'allure du profil : marche par défaut, sinon course ou les deux', async () => {
  await setup(); delete set.gait; assert.equal(gait(), 'walk'); set.gait = 'run'; assert.equal(gait(), 'run'); set.gait = 'nage'; assert.equal(gait(), 'walk');
  assert.deepEqual(GAITS, ['walk', 'run', 'mix']); done();
});
test('vitesses : à la course × 1,9, en marche-course seulement les moments soutenus, toujours dans les limites du tapis', async () => {
  await setup(); set.smin = 1; set.smax = 14;
  assert.equal(pace(4.2, false, 'walk'), 4.2); assert.equal(pace(4.2, false, 'run'), 8); assert.equal(pace(5, true, 'mix'), 8); assert.equal(pace(4.2, false, 'mix'), 4.2);
  set.smax = 6; assert.equal(pace(5, true, 'run'), 6); set.smax = 12; assert.equal(RUN, 1.9); done();
});
test('un parcours de marche passe à l\'allure, et la retrouve ; un parcours de course n\'est pas touché', async () => {
  await setup(); set.smax = 14;
  const st = paced(steps(), 'run'); assert.deepEqual(st.map(s => s.s), [6.7, 8, 9.5, 8, 9.5, 6.7]); assert.equal(st[1].s0, 4.2);
  paced(st, 'mix'); assert.deepEqual(st.map(s => s.s), [3.5, 4.2, 8, 4.2, 8, 3.5]);   // les moments soutenus se courent, doucement
  paced(st, 'walk'); assert.deepEqual(st.map(s => s.s), [3.5, 4.2, 5, 4.2, 5, 3.5]);
  const course = [{d: 60, s: 9}, {d: 60, s: 10}]; paced(course, 'walk'); assert.deepEqual(course.map(s => s.s), [9, 10]); assert.equal(course[0].s0, undefined);
  set.smax = 12; done();
});
test('tous les parcours à la nouvelle allure ; les séances générées et les villes naissent à l\'allure du profil', async () => {
  const e = await setup(); set.smax = 14; ctx.progs = [{id: 'a', steps: steps()}, {id: 'b', steps: [{d: 60, s: 10}]}];
  set.gait = 'run'; paceAll(); assert.equal(ctx.progs[0].steps[1].s, 8); assert.equal(ctx.progs[1].steps[0].s, 10); assert.match(e.storage.getItem('tapis.programs.v1'), /"s0":4.2/);
  const g = genProg(30, 1, 'plat'); assert.ok(g.steps.every(s => s.s >= 6.5), JSON.stringify(g.steps.map(s => s.s)));
  const walkC = (set.gait = 'walk', cyclesFor(4.8)), runC = (set.gait = 'run', cyclesFor(4.8)); assert.ok(runC < walkC, walkC + ' ' + runC);   // en courant, la boucle se fait en moins de cycles
  set.gait = 'run'; assert.ok(stepsForMin(30).every(s => s.s > 6)); assert.ok(minsFor(8000) < (set.gait = 'walk', minsFor(8000)));
  delete set.gait; set.smax = 12; ctx.progs = []; done();
});
