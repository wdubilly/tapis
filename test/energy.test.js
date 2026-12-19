import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { profileOk, restKcalMin, kcalPerSec, stepLen, kcalMode } from '../src/energy.js';
import { set } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';

const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
test('profileOk demande sexe, âge et taille', async () => {
  await setup(); assert.equal(profileOk(), false);
  Object.assign(set, {sex: 'h', age: 40, height: 180}); assert.equal(profileOk(), true);
  set.sex = 'f'; assert.equal(profileOk(), true); set.sex = ''; assert.equal(profileOk(), false); set.sex = 'h'; set.age = ''; assert.equal(profileOk(), false); set.age = 40; set.height = ''; assert.equal(profileOk(), false); done();
});
test('métabolisme de repos : Mifflin-St Jeor ou valeur standard', async () => {
  await setup(); set.weight = 80; close(restKcalMin(), 3.5 * 80 / 1000 * 5);
  Object.assign(set, {sex: 'h', age: 40, height: 180}); close(restKcalMin(), (800 + 1125 - 200 + 5) / 1440);
  set.sex = 'f'; close(restKcalMin(), (800 + 1125 - 200 - 161) / 1440); done();
});
test('calories de marche (ACSM), avec lest', async () => {
  await setup(); set.weight = 80; run.load = 0; const base = kcalPerSec(5, 10, 0), withLoad = (run.load = 10, kcalPerSec(5, 10, 0));
  assert.ok(withLoad > base); const v = 5000 / 60; close(base, ((.1 * v + 1.8 * v * .1) * 80 / 1000 * 5) / 60);
  run.load = 0; assert.ok(kcalPerSec(5, -4, 0) < base); done();
});
test('calories par la fréquence cardiaque (Keytel), homme et femme, jamais sous le repos', async () => {
  await setup(); Object.assign(set, {kcalM: 'cardio', weight: 80, age: 40, height: 180, sex: 'h'});
  close(kcalPerSec(5, 0, 130), ((-55.0969 + .6309 * 130 + .1988 * 80 + .2017 * 40) / 4.184 - restKcalMin()) / 60);   // calories actives : sans le repos
  set.sex = 'f'; close(kcalPerSec(5, 0, 130), ((-20.4022 + .4472 * 130 - .1263 * 80 + .074 * 40) / 4.184 - restKcalMin()) / 60);
  close(kcalPerSec(5, 0, 40), 0);
  set.kcalM = 'marche'; assert.ok(kcalPerSec(5, 0, 130) !== (-20.4022 + .4472 * 130 - .1263 * 80 + .074 * 40) / 4.184 / 60);
  set.kcalM = 'cardio'; set.sex = ''; const noProfile = kcalPerSec(5, 0, 130); set.kcalM = 'marche'; close(noProfile, kcalPerSec(5, 0, 130));
  set.kcalM = 'cardio'; set.sex = 'h'; set.age = ''; close(kcalPerSec(5, 0, 130), kcalPerSec(5, 0, 0)); done();
});
test('longueur de pas : taille connue ou valeur par défaut, vitesse bornée', async () => {
  await setup(); set.height = 170; close(stepLen(4.5), 1.7 * (.26 + .033 * 4.5)); close(stepLen(1), 1.7 * (.26 + .033 * 2)); close(stepLen(7.5), 1.7 * (.26 + .033 * 7.5));
  close(stepLen(10), 1.7 * .57); close(stepLen(20), 1.7 * (.45 + .012 * 16));   // en courant : foulée plus longue, bornée à 16 km/h
  set.height = ''; set.sex = 'f'; close(stepLen(4.5), 1.63 * (.26 + .033 * 4.5)); set.sex = 'h'; close(stepLen(4.5), 1.76 * (.26 + .033 * 4.5)); done();
});
test('kcalMode annonce le calcul par le cœur seulement s\'il est possible', async () => {
  await setup(); assert.equal(kcalMode(), 'Calories');
  Object.assign(set, {kcalM: 'cardio', sex: 'h', age: 40}); assert.equal(kcalMode(), 'Calories');
  live.hrT = 100; live.hrTAt = Date.now(); assert.equal(kcalMode(), 'Calories (cœur)'); set.age = ''; assert.equal(kcalMode(), 'Calories'); done();
});
test('kcalMode : le sexe peut être « f » ou « h », sinon calcul de marche', async () => {
  await setup(); Object.assign(set, {kcalM: 'cardio', sex: 'f', age: 40}); live.hrT = 120; live.hrTAt = Date.now(); assert.equal(kcalMode(), 'Calories (cœur)'); set.sex = ''; assert.equal(kcalMode(), 'Calories'); done();
});
test('calories en courant (dès 8 km/h) : l\'équation de course de l\'ACSM, moins coûteuse par mètre que la marche rapide', async () => {
  await setup(); set.weight = 70; run.load = 0; set.kcalM = 'formule';
  const v = 10 * 1000 / 60; close(kcalPerSec(10, 2, 0), ((.2 * v + .9 * v * .02) * 70 / 1000 * 5) / 60);
  const w = 7.9 * 1000 / 60; close(kcalPerSec(7.9, 0, 0), (.1 * w * 70 / 1000 * 5) / 60); done();
});
