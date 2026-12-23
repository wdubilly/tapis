import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { El } from './helpers/dom.js';
import { renderList, drawList, openEdit, renderSteps, editSummary, ED, showLib } from '../src/editor.js';
import { ctx } from '../src/store.js';
import { mkProg } from './helpers/prog.js';
import { FIT } from '../src/fitlist.js';

test('renderList : une carte par parcours, avec boutons', async () => {
  const e = await setup(); ctx.progs = [mkProg(), {...mkProg(), id: 'u2', name: 'Autre'}]; renderList();
  FIT.f = 'neuf'; ctx.hist = [{id: 'h', name: 'Autre', at: 1, dur: 0}]; renderList(); assert.match(e.el('plist').innerHTML, /data-k="illus" hidden>.*data-r="u2"/, 'déjà faite : cachée par le filtre'); FIT.f = 'all'; ctx.hist = []; renderList();
  const h = e.el('plist').innerHTML; assert.equal((h.match(/class="card pitem"/g) || []).length, 2); assert.match(h, /data-r="u2"/); assert.match(h, /data-e="t"/); assert.doesNotMatch(h, /Copier/); done();
});
test('drawList : dessine chaque scène, ignore les parcours inconnus', async () => {
  const e = await setup(); ctx.progs = [mkProg()]; const ok = new El('', 'svg'), bad = new El('', 'svg'), cap = new El('', 'div');
  ok.dataset.p = 't'; ok.nextElementSibling = cap; bad.dataset.p = 'zz'; e.el('plist').all['svg[data-p]'] = [ok, bad]; drawList();
  assert.ok(ok.innerHTML.length > 0); assert.equal(bad.innerHTML, ''); assert.ok(cap.textContent.length > 0 || cap.innerHTML.length > 0); done();
});
test('openEdit : copie du parcours, bouton supprimer seulement pour un parcours existant', async () => {
  const e = await setup(); const p = mkProg(); ctx.progs = [p]; e.el('pname').value = 'Test'; openEdit(p);
  assert.notEqual(ctx.edit, p); assert.deepEqual(ctx.edit, p); assert.equal(e.el('plistWrap').hidden, true); assert.equal(e.el('peditWrap').hidden, false);
  assert.equal(e.el('pname').value, 'Test'); assert.equal(e.el('pdel').hidden, false); assert.match(e.el('psteps').innerHTML, /data-k="2"/); assert.ok(e.win.scrolls?.length ?? true);
  openEdit({...p, id: 'neuf'}); assert.equal(e.el('pdel').hidden, true); done();
});
test('renderSteps : un bloc par étape, commentaire échappé', async () => {
  const e = await setup(); ctx.edit = {id: 'x', name: 'N', theme: 'foret', steps: [{d: 90, s: 3.5, i: 2, say: 'a"<b'}, {d: 60, s: 4, i: 0}]}; e.el('pname').value = '';
  ED.open = -1; renderSteps(); let h = e.el('psteps').innerHTML;
  assert.match(h, /^<div class="card step mini" data-k="0"><span class="n">1<\/span><button class="sline" data-a="open" aria-expanded="false"><span><b>1,5 min<\/b> · 3,5 km\/h · 2 %<\/span><small>a&quot;&lt;b<\/small><\/button><\/div>/);
  assert.match(h, /data-k="1"><span class="n">2<\/span><button[^>]*><span><b>1 min<\/b> · 4 km\/h · 0 %<\/span><\/button>/, 'sans commentaire : rien de plus');
  ED.open = 0; renderSteps(); h = e.el('psteps').innerHTML; assert.match(h, /value="1.5"/); assert.match(h, /value="3.5"/); assert.match(h, /value="a&quot;&lt;b"/); assert.match(h, /class="card step mini" data-k="1"/); ED.open = -1;
  assert.equal(ctx.edit.name, 'Sans nom'); done();
});
test('editSummary sans édition en cours : aucun effet', async () => {
  const e = await setup(); ctx.edit = null; editSummary(); assert.equal(e.el('pcap').textContent, ''); done();
});
test('renderList : aperçu de carte (tracé, profil, départ) dessiné à la volée pour les parcours importés d\'un GPX', async () => {
  const e = await setup(); ctx.progs = [mkProg(), {...mkProg(), id: 'g', name: 'Rando <A>', route: [[45, 6], [45.01, 6], [45.01, 6.01]]}]; renderList(); const h = e.el('plist').innerHTML;
  assert.equal(h.match(/class="scene rmap"/g).length, 1); assert.equal(h.match(/svg data-p=/g).length, 1); assert.match(h, /<b>Rando &lt;A&gt;<\/b>/);
  assert.match(h, /<path d="M\d+ \d+(L\d+ \d+){64}"\/><circle cx="\d+" cy="\d+" r="5"\/>/); assert.match(h, /<path d="M0 30L0 \d+(L\d+ \d+){64}L100 30Z"\/>/); done();
});
test('renderList : « Supprimer » seulement pour un parcours importé d\'un GPX', async () => {
  const e = await setup(); ctx.progs = [mkProg(), {...mkProg(), id: 'g', route: [[45, 6], [45.01, 6]]}]; renderList(); const h = e.el('plist').innerHTML;
  assert.match(h, /class="pen" data-d="g" aria-label="Supprimer"/); assert.equal((h.match(/data-d=/g) || []).length, 1); done();
});
test('cartes des séances construites salle ouverte seulement, retirées en la quittant (accueil léger)', async () => {
  const e = await setup(); ctx.progs = [mkProg()]; e.el('plib').hidden = true; renderList(); assert.equal(e.el('plist').innerHTML, '');
  showLib(true); assert.match(e.el('plist').innerHTML, /class="card pitem"/); assert.notEqual(e.el('plibs').innerHTML, '');
  renderList(); assert.match(e.el('plist').innerHTML, /class="card pitem"/, 'salle ouverte : liste actualisée');
  showLib(false); assert.equal(e.el('plist').innerHTML, ''); assert.equal(e.el('plibs').innerHTML, ''); showLib(true); assert.match(e.el('plist').innerHTML, /pitem/); done();
});
