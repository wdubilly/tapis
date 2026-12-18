import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { DEFAULT_HUD, METRICS, bindOpts, metric, renderOpts, shown, syncPlayer } from '../src/hudopts.js';
import { Vd } from '../src/video.js';
import { set } from '../src/store.js';

test('mesures du lecteur : cochées toujours visibles, les autres seulement en plein écran (off) ; liste par défaut', async () => {
  await setup(); set.hudShow = [...DEFAULT_HUD];
  assert.equal(shown('vitesse'), true); assert.equal(shown('kcal'), false);
  assert.match(metric('vitesse', '4,5', 'km/h'), /^<div class=""><b>4,5<\/b><span>km\/h/); assert.match(metric('kcal', '88', 'kcal'), /^<div class="off">/); done();
});
test('panneau ⚙ : une case par mesure, plus commandes du tapis et barre audio ; chaque case est enregistrée et le lecteur est rafraîchi', async () => {
  const e = await setup(); set.hudShow = [...DEFAULT_HUD]; set.vctlShow = false; set.audioFull = false; let n = 0; bindOpts(() => n++);
  assert.equal((e.el('cpmetrics').innerHTML.match(/data-opt=/g) || []).length, METRICS.length + 4); assert.match(e.el('cpmetrics').innerHTML, /data-opt="vitesse" checked/); assert.doesNotMatch(e.el('cpmetrics').innerHTML, /data-opt="kcal" checked/);
  const on = (opt, checked) => e.el('cpmetrics').onchange({target: {dataset: {opt}, checked}});
  e.el('cpmetrics').onchange({target: {dataset: {}}}); e.el('cpmetrics').onchange({target: {}}); assert.equal(n, 0);
  on('kcal', true); assert.equal(shown('kcal'), true); assert.deepEqual(set.hudShow.slice(0, 2), ['etape', 'restant']); on('vitesse', false); assert.equal(shown('vitesse'), false);
  on('vctl', true); assert.equal(set.vctlShow, true); assert.equal(e.el('vwrap').classList.contains('showctl'), true);
  on('audio', true); assert.equal(set.audioFull, true); assert.equal(e.el('vwrap').classList.contains('audiofull'), true);
  on('vctl', false); on('audio', false); assert.equal(e.el('vwrap').classList.contains('showctl'), false); assert.equal(n, 6); on('voix', false); assert.equal(set.voice, false); assert.equal(e.el('von').checked, false); on('voix', true); assert.equal(e.el('von').checked, true);
  assert.match(e.storage.getItem('tapis.settings.v1'), /"hudShow"/); renderOpts(); syncPlayer(); done();
});
test('lecteur : une mesure décochée passe en « off », la phrase du coach et la barre suivent leur case', async () => {
  const e = await setup(); const p = useProg(e); await begin(e); Vd.cur = {id: 'v', type: 'video'}; set.hudShow = ['restant'];
  Vd.hud(p, 5, 100, 0, 1); let h = e.el('hud').innerHTML; assert.match(h, /<div class="g"><svg[^>]*>.*?<\/svg><b>[^<]*<\/b><span>restant/); assert.match(h, /<div class="off"><b>[^<]*<\/b><span>km/); assert.doesNotMatch(h, /class="bar"/);
  set.hudShow = [...DEFAULT_HUD]; Vd.hud(p, 5, 100, 0, 1); assert.match(e.el('hud').innerHTML, /class="bar"/); Vd.cur = null; done();
});
