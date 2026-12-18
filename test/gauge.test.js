import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, tick } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { SWEEP, arc, gauge, hrTop, share } from '../src/gauge.js';
import { DEFAULT_HUD } from '../src/hudopts.js';
import { NAME_MS, showName } from '../src/cityview.js';
import { Vd } from '../src/video.js';
import { set } from '../src/store.js';
import { live } from '../src/live.js';
import { bindOpts } from '../src/hudopts.js';

test('jauge : un arc de 240° du bas gauche au bas droit, rempli selon la mesure entre ses bornes, le chiffre au centre', async () => {
  await setup(); set.hudShow = [...DEFAULT_HUD];
  assert.equal(SWEEP, 240);
  assert.equal(arc(0), 'M15.36 70.00A40 40 0 0 1 15.36 70.00'); assert.equal(arc(1), 'M15.36 70.00A40 40 0 1 1 84.64 70.00');
  assert.match(arc(0.5), /A40 40 0 0 1 50\.00 10\.00$/);   // à mi-course : en haut
  assert.equal(arc(2), arc(1)); assert.equal(arc(-1), arc(0));
  assert.deepEqual([share(6, 0, 12), share(3, 5, 5)], [0.5, 0]);
  assert.match(gauge('vitesse', 6, 0, 12, '6,0', 'km/h'), /^<div class="g"><svg[^>]*><path class="gt" d="[^"]+"\/><path class="gv" d="[^"]+"\/><\/svg><b>6,0<\/b><span>km\/h<\/span><\/div>$/);
  assert.doesNotMatch(gauge('pente', 0, 0, 15, '0 %', 'pente'), /class="gv"/);   // à zéro : l'arc vide seul
  assert.match(gauge('kcal', 1, 0, 2, '1', 'kcal'), /^<div class="g off">/);
  Object.assign(set, {hrmax: '', age: ''}); assert.equal(hrTop(), 190);
  set.age = '40'; assert.equal(hrTop(), 180); set.hrmax = '172'; assert.equal(hrTop(), 172); Object.assign(set, {hrmax: '', age: ''}); done();
});
test('lecteur : temps, vitesse, pente et cœur en jauges par défaut, en chiffres si on les décoche (⚙ › Jauges)', async () => {
  const e = await setup(); const p = useProg(e); await begin(e); Vd.cur = {id: 'v', type: 'video'}; set.hudShow = [...DEFAULT_HUD];
  assert.equal(set.hudGauge, true);
  Vd.hud(p, 5, 100, 0, 1); let h = e.el('hud').innerHTML; assert.equal((h.match(/class="g"/g) || []).length, 4); assert.match(h, /<span>km\/h<\/span><\/div>/);
  set.hudGauge = false; Vd.hud(p, 5, 100, 0, 1); h = e.el('hud').innerHTML; assert.doesNotMatch(h, /class="g/); assert.match(h, /<div class=""><b>[^<]*<\/b><span>km\/h/);
  Object.assign(live, {hrS: 120, hrSAt: Date.now()}); Vd.hud(p, 5, 100, 0, 1); assert.match(e.el('hud').innerHTML, /<b>120<\/b><span>♥ bpm/); assert.doesNotMatch(e.el('hud').innerHTML, /class="g/);
  set.hudGauge = true; Vd.hud(p, 5, 100, 0, 1); assert.equal((e.el('hud').innerHTML.match(/class="g"/g) || []).length, 5); live.hrS = 0;
  bindOpts(() => {}); e.el('cpmetrics').onchange({target: {dataset: {opt: 'jauges'}, checked: false}}); assert.equal(set.hudGauge, false);
  set.hudGauge = true; Vd.cur = null; done();
});
test('nom de la ville et de la rue : visible NAME_MS à chaque nouvelle rue, puis effacé', async () => {
  const e = await setup(); const name = e.el('cname');
  showName(); assert.equal(name.classList.contains('fresh'), true);
  tick(NAME_MS - 100); showName(); tick(200); assert.equal(name.classList.contains('fresh'), true);   // une autre rue relance le compte
  tick(NAME_MS); assert.equal(name.classList.contains('fresh'), false); done();
});
