import test from 'node:test';
import { avatarWalk } from '../src/avatar.js';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { kcalNote, fillZones, bindProfile } from '../src/bind-profile.js';
import { set } from '../src/store.js';
import { Ct } from '../src/cityview.js';

const ev = v => { const t = {value: v}; return {target: t}; };
const check = (e, id, input, key, expected, shown = expected) => { const x = ev(input); e.el(id).onchange(x); assert.equal(set[key], expected, id + ' ' + input); assert.equal(x.target.value, shown); };
test('kcalNote : formule choisie et FC max saisie, estimée ou inconnue', async () => {
  const e = await setup(); const n = () => e.el('kcalnote').textContent;
  kcalNote(); assert.match(n(), /Formule de marche de l'ACSM/); assert.match(n(), /inconnue : renseigne ton âge/);
  set.kcalM = 'cardio'; set.age = 50; kcalNote(); assert.match(n(), /Keytel/); assert.match(n(), /estimée à 173/); set.hrmax = 180; kcalNote(); assert.match(n(), /FC max saisie/); done();
});
test('fillZones : zones désactivées sans âge, calculées avec, zone perso', async () => {
  const e = await setup(); set.zone = 'z2'; fillZones(); assert.match(e.el('zsel').innerHTML, /disabled>Zone 1 · récupération \(renseigne ton âge\)/); assert.match(e.el('zsel').innerHTML, /à régler/); assert.equal(set.zone, ''); assert.equal(e.el('zsel').value, '');
  set.age = 50; set.zlo = 100; set.zhi = 120; set.zone = 'z2'; fillZones(); assert.match(e.el('zsel').innerHTML, /Zone 2 · endurance · 104–121/); assert.match(e.el('zsel').innerHTML, /Zone perso · 100–120/); assert.equal(e.el('zsel').value, 'z2'); done();
});
test('valeurs initiales reprises des réglages', async () => {
  const e = await setup(); set.smin = 2; set.smax = 9; set.imax = 12; set.beep = false; set.load = 0; set.weight = 80; set.sex = 'f'; set.age = 40; set.height = 170; set.kcalM = 'cardio'; set.hrmax = 190; set.zlo = 100; set.zhi = 130; bindProfile();
  assert.deepEqual(['lsmin', 'lsmax', 'limax', 'lweight', 'lsex', 'lage', 'lheight', 'lkcal', 'lhrmax', 'lzlo', 'lzhi'].map(i => e.el(i).value), [2, 9, 12, 80, 'f', 40, 170, 'cardio', 190, 100, 130]);
  assert.equal(e.el('lbeep').checked, false); assert.equal(e.el('pload').value, ''); assert.equal(e.el('pload').placeholder, '0'); done();
});
test('limites de vitesse et de pente : bornées et corrigées dans le champ', async () => {
  const e = await setup(); bindProfile(); check(e, 'lsmin', '2', 'smin', 2); check(e, 'lsmin', '0', 'smin', 1); check(e, 'lsmin', '0.1', 'smin', .5); check(e, 'lsmax', '9', 'smax', 9); check(e, 'lsmax', '', 'smax', 12); set.smin = 3; check(e, 'lsmax', '2', 'smax', 3);
  check(e, 'lname', '  Wil  ', 'name', 'Wil'); check(e, 'lcd', '5', 'cd', 5); check(e, 'lcd', '99', 'cd', 10); check(e, 'lcd', '-2', 'cd', 0); check(e, 'lcd', 'x', 'cd', 0); check(e, 'limax', '10', 'imax', 10); check(e, 'limax', '-4', 'imax', 0); check(e, 'limax', 'x', 'imax', 0); e.el('lbeep').onchange({target: {checked: false}}); assert.equal(set.beep, false); done();
});
test('lest : arrondi au demi-kilo, virgule acceptée, borné de 0 à 60', async () => {
  const e = await setup(); bindProfile(); check(e, 'pload', '7,3', 'load', 7.5, 7.5); check(e, 'pload', '99', 'load', 60, 60); check(e, 'pload', '-5', 'load', 0, ''); check(e, 'pload', 'x', 'load', 0, ''); done();
});
test('poids, sexe, âge, taille, FC max et zone perso : validés', async () => {
  const e = await setup(); bindProfile(); check(e, 'lweight', '82', 'weight', 82); check(e, 'lweight', '10', 'weight', 30); check(e, 'lweight', '400', 'weight', 250); check(e, 'lweight', '', 'weight', 70);
  e.el('lsex').onchange({target: {value: 'h'}}); assert.equal(set.sex, 'h'); check(e, 'lage', '45', 'age', 45); check(e, 'lage', '5', 'age', ''); check(e, 'lage', '101', 'age', ''); assert.match(e.el('zsel').innerHTML, /renseigne ton âge/);
  check(e, 'lheight', '171', 'height', 171); check(e, 'lheight', '50', 'height', ''); check(e, 'lhrmax', '185', 'hrmax', 185); check(e, 'lhrmax', '100', 'hrmax', '');
  check(e, 'lzlo', '110', 'zlo', 110); check(e, 'lzhi', '140', 'zhi', 140); check(e, 'lzlo', '20', 'zlo', ''); check(e, 'lzhi', '300', 'zhi', ''); done();
});
test('zone, méthode de calcul : enregistrées, note mise à jour', async () => {
  const e = await setup(); bindProfile(); e.el('zsel').onchange({target: {value: 'perso'}}); assert.equal(set.zone, 'perso'); e.el('lkcal').onchange({target: {value: 'cardio'}}); assert.equal(set.kcalM, 'cardio'); assert.match(e.el('kcalnote').textContent, /Keytel/);
  e.el('lsex').onchange({target: {value: 'f'}}); assert.match(e.el('kcalnote').textContent, /Keytel/); assert.ok(e.storage.getItem('tapis.settings.v1').includes('perso')); done();
});
test('vitesse de départ préférée : bornée aux limites du tapis, virgule acceptée, vide pour revenir au parcours', async () => {
  const e = await setup(); set.smin = 2; set.smax = 8; set.vdep = 4.5; bindProfile(); assert.equal(e.el('lvdep').value, 4.5);
  check(e, 'lvdep', '5,2', 'vdep', 5.2); check(e, 'lvdep', '12', 'vdep', 8); check(e, 'lvdep', '1', 'vdep', 2); check(e, 'lvdep', '', 'vdep', '');
  set.vdep = ''; bindProfile(); assert.equal(e.el('lvdep').value, ''); done();
});
test('sexe du profil : le personnage « auto » de la ville ouverte est redemandé, sans recharger la ville', async () => {
  const e = await setup(); bindProfile(); const calls = []; const was = Ct.walk;
  e.el('lsex').onchange({target: {value: 'f'}}); assert.deepEqual(calls, []);   // aucune ville ouverte : rien à faire
  Ct.walk = {view: (...a) => calls.push(a)}; set.cityV = 'auto'; e.el('lsex').onchange({target: {value: 'h'}});
  assert.deepEqual(calls, [['auto', 'h', avatarWalk()]]); Ct.walk = was; set.cityV = 'moi'; done();
});
test('marche ou course : l\'allure choisie passe à tous les parcours, avec son explication ; un tapis lent est signalé', async () => {
  const { ctx } = await import('../src/store.js'); const e = await setup(); delete set.gait; set.smax = 12; ctx.hist = [{at: 1}]; ctx.progs = [{id: 'a', name: 'A', steps: [{d: 60, s: 4.2}, {d: 60, s: 5}, {d: 60, s: 4.2}]}]; bindProfile();
  assert.equal(e.el('lgait').value, 'walk'); assert.match(e.el('pgait').innerHTML, /data-v="walk" aria-pressed="true">Je marche</); assert.equal(e.el('pgait').hidden, false, 'pas encore choisi : à l\'accueil'); assert.match(e.el('lgaitn').textContent, /allures de marche/);
  e.el('pgait').onchange(ev('run')); assert.equal(set.gait, 'run'); assert.equal(e.el('lgait').value, 'run', 'les deux pastilles suivent'); assert.equal(e.el('pgait').hidden, true, 'choisi : l\'accueil ne le montre plus'); assert.equal(ctx.progs[0].steps[0].s, 8); assert.match(e.el('lgaitn').textContent, /footing/); assert.doesNotMatch(e.el('lgaitn').textContent, /limitées/);
  set.smax = 6; e.el('lgait').onchange(ev('mix')); assert.match(e.el('lgaitn').textContent, /débuter la course\. Ton tapis va jusqu'à 6 km\/h : les allures de course seront limitées/);
  e.el('lgait').onchange(ev('walk')); assert.equal(ctx.progs[0].steps[0].s, 4.2); delete set.gait; set.smax = 12; ctx.progs = []; done();
});
