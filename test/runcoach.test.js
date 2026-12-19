import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { cue } from '../src/runcoach.js';
import { set } from '../src/store.js';

const st = (s, say, s0 = 4) => ({d: 60, s, s0, say});
test('en marche, ou pour un parcours écrit à la main : la phrase du parcours', async () => {
  await setup(); delete set.gait; const p = {steps: [st(4, 'Marche rapide !'), st(5, 'Pas souples.')]};
  assert.equal(cue(p, 1), 'Pas souples.'); set.gait = 'run'; assert.equal(cue({steps: [{d: 60, s: 9, say: 'Marche rapide !'}]}, 0), 'Marche rapide !'); delete set.gait; done();
});
test('à la course : une phrase de marche devient une phrase de coureur, selon l\'allure ; les autres restent', async () => {
  await setup(); set.gait = 'run'; const p = {steps: [st(7, 'Échauffement : pas souples.'), st(9.5, 'Accélère ! Marche rapide.'), st(8, 'On ralentit. Récupère en marchant.'), st(8, 'Allure de marche.'), st(8, 'Courage, c\'est le plus dur !'), st(8, '')]};
  assert.equal(cue(p, 0), 'Garde ta foulée, souffle régulier.'); assert.match(cue(p, 1), /^On accélère : foulée légère/); assert.match(cue(p, 2), /^On ralentit : relâche/);
  assert.equal(cue(p, 3), 'Garde ta foulée, souffle régulier.'); assert.equal(cue(p, 4), 'Courage, c\'est le plus dur !'); assert.equal(cue(p, 5), ''); delete set.gait; done();
});
test('se mettre à la course : chaque passage entre marche et course est annoncé', async () => {
  await setup(); set.gait = 'mix'; const p = {steps: [st(3.5, 'Échauffement.'), st(8, 'On accélère un peu.'), st(8, ''), st(4.2, 'On ralentit.'), st(4.2, 'Pas souples.')]};
  assert.equal(cue(p, 0), 'Échauffement.'); assert.match(cue(p, 1), /^On passe à la course/); assert.equal(cue(p, 2), ''); assert.match(cue(p, 3), /^On reprend la marche/);
  assert.equal(cue(p, 4), 'Garde ta foulée, souffle régulier.'); delete set.gait; done();
});
