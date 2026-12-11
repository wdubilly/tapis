import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { scene, caption } from '../src/scene.js';

const steps = [{d: 600, s: 4, i: 0}, {d: 1200, s: 4.5, i: 8}, {d: 20, s: 4, i: 5}, {d: 600, s: 4, i: -1}];
const svgOf = (w, h) => Object.assign(new El('s', 'svg'), {clientWidth: w, clientHeight: h});

for (const theme of ['foret', 'montagne', 'cote', 'ville', 'inconnu']) {
  test('relief du décor ' + theme, async () => {
    await setup(); const svg = svgOf(400, 220);
    scene(svg, {theme, steps}, null);
    assert.equal(svg.attrs.viewBox, '0 0 400 220'); assert.match(svg.innerHTML, /linearGradient/); assert.doesNotMatch(svg.innerHTML, /r="7"/);
    assert.match(svg.innerHTML, /8 %/); assert.doesNotMatch(svg.innerHTML, />5 %</);   // étape trop courte : pas d'étiquette
    done();
  });
}
test('le marcheur suit le temps écoulé, dans une étape puis jusqu\'à la fin', async () => {
  await setup(); const svg = svgOf(400, 220), p = {theme: 'foret', steps};
  scene(svg, p, 0); assert.match(svg.innerHTML, /r="7"/);
  scene(svg, p, 1000); assert.match(svg.innerHTML, /cx="/);
  scene(svg, p, 99999); assert.match(svg.innerHTML, /r="7"/); done();
});
test('petite vignette : pas d\'étiquettes de pente, tailles par défaut, identifiant réutilisé', async () => {
  await setup(); const svg = svgOf(0, 100);
  scene(svg, {theme: 'foret', steps}, null);
  assert.doesNotMatch(svg.innerHTML, /8 %/); assert.equal(svg.attrs.viewBox, '0 0 360 100');
  const id = svg.dataset.sid; scene(svg, {theme: 'foret', steps}, null); assert.equal(svg.dataset.sid, id);
  const big = svgOf(0, 0); scene(big, {theme: 'ville', steps: []}, null); assert.equal(big.attrs.viewBox, '0 0 360 200'); done();
});
test('légende : nom, décor et résumé, avec un décor inconnu repli sur la forêt', async () => {
  await setup(); const el = new El('c');
  caption(el, {theme: 'montagne', name: 'A <b>', steps}); assert.match(el.innerHTML, /A &lt;b&gt;/); assert.match(el.innerHTML, /Montagne/); assert.equal(el.style.color, '#122030');
  caption(el, {theme: 'x', name: 'B', steps}); assert.match(el.innerHTML, /Forêt/); done();
});
