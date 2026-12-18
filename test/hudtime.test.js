import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { leftCell, nextChange, stepCell } from '../src/hudtime.js';
import { arc } from '../src/gauge.js';
import { DEFAULT_HUD } from '../src/hudopts.js';
import { Vd } from '../src/video.js';
import { set } from '../src/store.js';

const STEPS = [{d: 60, s: 3, i: 0}, {d: 60, s: 3, i: 0}, {d: 60, s: 4, i: 5}, {d: 60, s: 4, i: 2}, {d: 60, s: 5, i: 2}];
const share = h => h.match(/class="gv" d="([^"]+)"/)?.[1];

test('prochain changement : vitesse, pente ou les deux, en sautant les étapes identiques ; rien après la dernière', async () => {
  const e = await setup(); const p = useProg(e, STEPS);
  assert.equal(nextChange(p, 0), '4,0 km/h · 5 %');   // l'étape 2 est pareille : le changement est à l'étape 3
  assert.equal(nextChange(p, 2), '2 %'); assert.equal(nextChange(p, 3), '5,0 km/h'); assert.equal(nextChange(p, 4), ''); done();
});
test('temps de l\'étape en jauge : elle se remplit au fil de l\'étape, le changement suivant écrit en petit', async () => {
  const e = await setup(); const p = useProg(e, STEPS); set.hudShow = [...DEFAULT_HUD]; await begin(e);
  const h = stepCell(p, 30, 0, 3); assert.match(h, /^<div class="g">/); assert.equal(share(h), arc(0.5));
  assert.match(h, /étape 1\/5<small class="nx">puis 4,0 km\/h · 5 %<\/small>/);
  assert.doesNotMatch(stepCell(p, 240, 4, 5), /class="nx"/);   // dernière étape : plus rien à annoncer
  set.hudGauge = false; assert.match(stepCell(p, 30, 0, 3), /^<div class=""><b>[^<]+<\/b><span>étape 1\/5<small/); set.hudGauge = true; done();
});
test('temps restant en jauge : un compte à rebours, la jauge se vide', async () => {
  const e = await setup(); const p = useProg(e, STEPS); set.hudShow = [...DEFAULT_HUD];
  assert.equal(share(leftCell(p, 0, 300, 3)), arc(1)); assert.equal(share(leftCell(p, 75, 300, 3)), arc(0.75));
  assert.equal(share(leftCell(p, 300, 300, 3)), undefined);   // terminé : l'arc vide seul
  set.hudGauge = false; assert.match(leftCell(p, 0, 300, 3), /^<div class=""><b>[^<]+<\/b><span>restant<\/span>/); set.hudGauge = true; done();
});
test('lecteur : l\'étape et le temps restant prennent leur place de jauge en tête', async () => {
  const e = await setup(); const p = useProg(e, STEPS); set.hudShow = [...DEFAULT_HUD]; await begin(e); Vd.cur = {id: 'v', type: 'video'};
  Vd.hud(p, 30, 300, 0, 0); const h = e.el('hud').innerHTML;
  assert.ok(h.indexOf('étape 1/5') < h.indexOf('restant')); assert.match(h, /puis 4,0 km\/h/); Vd.cur = null; done();
});
