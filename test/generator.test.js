import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { SAY, GEN_N, LVL_N, genProg } from '../src/generator.js';
import { total } from '../src/program.js';

const ok = p => { assert.ok(p.steps.length >= 3); for (const s of p.steps) { assert.ok(s.d >= 30 && s.d % 30 === 0); assert.ok(s.s >= 1); assert.ok(s.i >= 0); } };
test('chaque type et chaque niveau produisent un parcours valide, nommé et thématisé', async () => {
  await setup(); const themes = {plat: 'cote', cotes: 'montagne', inter: 'ville', prog: 'montagne'};
  for (const t of Object.keys(GEN_N)) for (const l of [0, 1, 2]) { const p = genProg(30, l, t); ok(p); assert.equal(p.theme, themes[t]); assert.equal(p.name, `${GEN_N[t]} · 30 min · ${LVL_N[l]}`);
    assert.ok(Math.abs(total(p) - 1800) <= 180); assert.equal(p.steps[0].i, 0); assert.ok(SAY.wu.includes(p.steps[0].say)); assert.ok(SAY.cd.includes(p.steps.at(-1).say)); }
  done();
});
test('type ou niveau inconnus : valeurs par défaut', async () => {
  await setup(); const p = genProg(20, 9, 'bizarre'); ok(p); assert.equal(p.theme, 'foret'); assert.equal(p.name, 'Séance · 20 min · undefined'); assert.equal(p.steps[1].i, 1); done();
});
test('très courte séance : échauffement et retour au calme minimaux', async () => {
  await setup(); const p = genProg(5, 1, 'plat'); ok(p); assert.ok(p.steps.length >= 3); done();
});
test('commentaires : toujours sur les quatre premiers blocs, ensuite au hasard', async () => {
  await setup(); const r = mock.method(Math, 'random', () => 0.1); const a = genProg(60, 1, 'plat'); r.mock.restore();
  const r2 = mock.method(Math, 'random', () => 0.9); const b = genProg(60, 1, 'plat'); r2.mock.restore();
  const body = p => p.steps.slice(1, -1); assert.ok(body(a).every(s => s.say)); assert.ok(body(b).slice(0, 4).every(s => s.say)); assert.ok(body(b).slice(4).every(s => s.say === '')); assert.ok(body(b).length > 4); done();
});
test('montée progressive : sommet annoncé, redescente commentée', async () => {
  await setup(); const p = genProg(40, 1, 'prog'); const says = p.steps.map(s => s.say);
  assert.ok(says.some(s => SAY.up.includes(s))); assert.ok(says.some(s => SAY.top.includes(s))); assert.ok(says.includes('Ça redescend progressivement. Garde la cadence.'));
  const peak = Math.max(...p.steps.map(s => s.i)); assert.ok(peak >= 7); assert.ok(p.steps.at(-2).i < peak); done();
});
