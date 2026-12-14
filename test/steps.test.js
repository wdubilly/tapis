import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { goalDays, stepCoach, stepGauge, stepTip, stepsProg, todaySteps } from '../src/steps.js';
import { V } from '../src/voice.js';
import { ctx, load, set } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';
import { renderGoals } from '../src/history.js';
import { bindHistory } from '../src/histview.js';

const NOW = new Date(2027, 0, 6, 18).getTime(), H = 36e5;
const sp = s => s.replace(/\s/gu, ' ');
test('pas du jour : séances d\'aujourd\'hui et celle en cours ; jours où l\'objectif est atteint', async () => {
  await setup(); set.stepGoal = 10000; run.on = false;
  ctx.hist = [{at: NOW - H, steps: 4000}, {at: NOW - 2 * H, steps: 3000}, {at: NOW - 3 * H}, {at: NOW - 30 * H, steps: 11000}, {at: NOW - 50 * H, steps: 6000}, {at: NOW - 50 * H}, {at: NOW - 9 * 24 * H, steps: 20000}];
  assert.equal(todaySteps(NOW), 7000); run.on = true; run.steps = 1234.4; assert.equal(todaySteps(NOW), 8234); run.on = false;
  assert.equal(goalDays(NOW), 1); set.stepGoal = ''; assert.equal(goalDays(NOW), 0); set.stepGoal = 10000; ctx.hist = []; assert.ok(todaySteps() >= 0); done();
});
test('jauge de l\'écran Séance, conseil au départ, objectif salué une fois par jour', async () => {
  const e = await setup(); const said = [], say = V.say; V.say = x => said.push(x); set.stepGoal = 10000; run.on = false; ctx.hist = [];
  stepGauge(); assert.equal(e.el('stepday').hidden, true); assert.equal(stepTip(), '');   // rien marché aujourd'hui
  ctx.hist = [{at: Date.now(), steps: 6800}]; stepGauge(); assert.equal(e.el('stepday').hidden, false); assert.match(sp(e.el('stepday').innerHTML), /6 800 \/ 10 000 pas aujourd'hui<\/span><b>68 %/);
  assert.match(sp(stepTip()), /encore 3 200 pour tes 10 000/); stepCoach(); assert.equal(said.length, 0);
  ctx.hist[0].steps = 10500; stepGauge(); assert.match(e.el('stepday').innerHTML, /goal ok.*100%/); assert.equal(stepTip(), '');
  stepCoach(); stepCoach(); assert.equal(said.length, 1); assert.match(sp(said[0]), /10 000 pas aujourd'hui, bravo/); assert.equal(load('tapis.stepsaid'), new Date().toDateString());
  set.stepGoal = ''; stepGauge(); assert.equal(e.el('stepday').hidden, true); assert.equal(stepTip(), ''); stepCoach(); assert.equal(said.length, 1);
  set.stepGoal = 10000; ctx.hist = []; run.on = true; run.steps = 0; stepGauge(); assert.equal(e.el('stepday').hidden, false); run.on = false; V.say = say; done();
});
test('séance au nombre de pas : durée déduite de la cadence, nom, finie au compte même avant la fin prévue', async () => {
  const e = await setup(); set.height = 176; const p = stepsProg(10000, 1); assert.equal(p.stopSteps, 10000); assert.match(sp(p.name), /^10 000 pas · moyenne$/);
  const min = p.steps.reduce((s, x) => s + x.d, 0) / 60; assert.ok(min > 95 && min < 115, String(min)); assert.ok(stepsProg(3400, 2, 'inter').steps.length > 3); assert.ok(stepsProg(100, 9).steps.length);
  ctx.progs = [{...stepsProg(200, 0), id: 'sp'}]; e.el('psel').value = 'sp'; await begin(e); live.speed = 5;
  for (let k = 0; k < 200 && run.on; k++) tick(2000); assert.equal(run.on, false); assert.ok(run.steps >= 200 && run.steps < 260); done();
});
test('historique : l\'objectif de pas se règle avec ceux de la semaine (vide : aucun)', async () => {
  const e = await setup(); bindHistory(); set.stepGoal = 10000; ctx.hist = [{at: Date.now(), steps: 12000}]; renderGoals();
  assert.match(e.el('hgoal').innerHTML, /id="ggs"[^>]*value="10000"/); assert.match(e.el('hgoal').innerHTML, /atteint 1 jour\(s\)/);
  e.el('hgoal').onchange({target: {id: 'ggs', value: '8000'}}); assert.equal(set.stepGoal, 8000); e.el('hgoal').onchange({target: {id: 'ggs', value: ''}}); assert.equal(set.stepGoal, '');
  assert.doesNotMatch(e.el('hgoal').innerHTML, /atteint/); set.stepGoal = 10000; useProg(e); done();
});
