import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { CARD, H, W, drawCard, shareCard } from '../src/sharecard.js';

// un faux contexte de dessin : il note les textes et les traits
const fakeCtx = () => { const g = {texts: [], strokes: 0, paths: [], measureText: s => ({width: s.length * 20}), createLinearGradient: () => ({addColorStop() {}}),
  fillText: (s, x, y) => g.texts.push(s), stroke: p => { g.strokes++; if (p) g.paths.push(p); }, lineTo() {}, moveTo() {}, beginPath() {}, fillRect() {}, save() {}, restore() {}, translate() {}, scale() {}};
  return g; };
globalThis.Path2D = class { constructor(d) { this.d = d; } };
const REAL = CARD.canvas;
const sess = o => ({id: 's1', at: new Date(2026, 11, 20, 12).getTime(), name: 'Rome, centre historique', km: 3.11, dur: 2760, climb: 14, kcal: 212, steps: 4210, samples: [[0, 3, 0], [60, 5, 0], [120, 4, 0]], ...o});
test('le bilan dessine le parcours, la date, la distance en grand et les quatre chiffres ; la boucle d\'une ville, ou la courbe de vitesse', async () => {
  await setup(); assert.ok(REAL()); let g = fakeCtx(); drawCard(g, sess({city: 'rome'}));
  for (const s of ['tread', 'trek', 'Rome, centre historique', '3,1', 'km', '46 min', '14 m', '212', '4 210', 'Marché sur mon tapis avec Treadtrek']) assert.ok(g.texts.some(x => x.replace(/\s/g, ' ') === s), s + ' : ' + g.texts.join(' | '));
  assert.equal(g.paths.length, 1); assert.match(g.paths[0].d, /^M/);
  g = fakeCtx(); drawCard(g, sess({city: 'ville-inconnue', climb: 0, kcal: 0, steps: 0})); assert.equal(g.paths.length, 0); assert.equal(g.strokes, 1); assert.ok(g.texts.includes('0 m'));
  g = fakeCtx(); drawCard(g, sess({samples: undefined})); assert.equal(g.strokes, 1); done();
});
test('partager : l\'image passe par la feuille de partage ; sans elle, elle est enregistrée ; un partage annulé ne fait rien', async () => {
  const e = await setup(); const made = []; CARD.canvas = () => { const c = {getContext: () => fakeCtx(), toBlob: (ok, type) => { made.push([c.width, c.height, type]); ok(new Blob(['png'])); }}; return c; };
  globalThis.File ||= class { constructor(b, name, o) { this.name = name; this.type = o.type; } };
  let shared; e.nav.canShare = () => true; e.nav.share = async o => { shared = o; }; await shareCard(sess()); assert.deepEqual(made[0], [W, H, 'image/png']);
  assert.equal(shared.files[0].name, 'treadtrek-2026-12-20.png'); assert.equal(shared.text, 'Rome, centre historique');
  e.nav.share = async () => { throw new Error('annulé'); }; await shareCard(sess());
  const clicks = []; const real = document.createElement; e.nav.canShare = undefined;
  document.createElement = tag => { const el = real.call(document, tag); if (tag === 'a') el.click = () => clicks.push(el.download); return el; };
  await shareCard(sess()); await flush(); assert.deepEqual(clicks, ['treadtrek-2026-12-20.png']); document.createElement = real; done();
});
