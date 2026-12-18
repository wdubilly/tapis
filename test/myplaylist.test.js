import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { M, songs, tracks } from '../src/music.js';
import { bindPanel, renderPanel } from '../src/musicpanel.js';
import { addAll, inMy, move, toggle } from '../src/myplaylist.js';
import { PL } from '../src/playlists.js';
import { DB } from '../src/mediadb.js';
import { DEFAULTS, ctx, set } from '../src/store.js';
import { run } from '../src/runstate.js';

const reset = () => { Object.assign(M, {ctx: null, gain: null, src: null, mode: 'lib', playing: false, list: [], idx: 0, url: null, cur: null, want: null, timer: null, held: false}); M.aud.paused = true; DB.db = null; ctx.media = []; run.paused = false; set.myList = []; };
const btn = d => ({target: {closest: () => ({dataset: d})}});
const ids = () => tracks('my').map(m => m.id);

test('Ma playlist : ajouter, retirer, ordonner ; dans son ordre, sans morceau disparu ; enregistrée', async () => {
  const e = await setup(); reset(); assert.equal(songs('my'), true); assert.deepEqual(tracks('my'), []);
  toggle('lib:shine.mp3'); toggle('lib:ace.mp3'); assert.equal(inMy('lib:ace.mp3'), true); assert.deepEqual(ids(), ['lib:shine.mp3', 'lib:ace.mp3']);
  move('lib:ace.mp3', -1); assert.deepEqual(ids(), ['lib:ace.mp3', 'lib:shine.mp3']); move('lib:ace.mp3', -1); move('lib:shine.mp3', 1); move('x', 1); assert.deepEqual(ids(), ['lib:ace.mp3', 'lib:shine.mp3']);   // au bord, ou absent : rien
  toggle('lib:ace.mp3'); assert.deepEqual(ids(), ['lib:shine.mp3']); assert.deepEqual(DEFAULTS.myList, []);   // la liste par défaut reste vide
  set.myList = ['disparu', 'a', 'lib:shine.mp3']; ctx.media = [{id: 'a', type: 'audio', name: 'Perso'}]; assert.deepEqual(ids(), ['a', 'lib:shine.mp3']);
  const boom = PL.boom.tracks.map(([f]) => 'lib:' + f), n = new Set([...set.myList, ...boom]).size;   // un morceau déjà là n'est pas ajouté deux fois
  addAll(boom); assert.equal(set.myList.length, n); addAll(['a']); assert.equal(set.myList.length, n);
  assert.match(e.storage.getItem('tapis.settings.v1'), /"myList":\["disparu","a","lib:shine.mp3"/); done();
});
test('Ma playlist en lecture : jouée dans son ordre ; changée en route, le morceau en cours continue', async () => {
  await setup(); reset(); set.myList = ['lib:shine.mp3', 'lib:ace.mp3', 'lib:sluv.mp3']; M.mode = 'my'; M.start(); await flush();
  assert.deepEqual(M.list, set.myList); assert.equal(M.cur.id, 'lib:shine.mp3'); M.skip(); await flush(); assert.equal(M.cur.id, 'lib:ace.mp3');
  move('lib:ace.mp3', -1); assert.deepEqual(M.list, ['lib:ace.mp3', 'lib:shine.mp3', 'lib:sluv.mp3']); assert.equal(M.idx, 0);
  toggle('lib:ace.mp3'); assert.equal(M.idx, 0); M.mode = 'lib'; toggle('lib:ace.mp3'); assert.deepEqual(M.list, ['lib:shine.mp3', 'lib:sluv.mp3']);   // autre playlist en cours : sa liste ne bouge pas
  M.stop(); done();
});
test('liste de lecture : + et ✓ sur les autres playlists, « Tout ajouter », ↑ ↓ ✕ dans Ma playlist, vide expliquée', async () => {
  const e = await setup(); reset(); const modes = []; bindPanel(m => { modes.push(m); M.mode = m; }); e.el('mpanel').hidden = false; renderPanel();
  assert.match(e.el('mpchips').innerHTML, /data-pm="my" aria-pressed="false">Ma playlist \(0\)/);
  let h = e.el('mptracks').innerHTML; assert.match(h, /^<button class="mpall" data-pall="1">Tout ajouter à Ma playlist<\/button>/);
  assert.match(h, /<div class="mprow"><button data-pt="lib:sluv.mp3"[^]*?<\/button><button class="mpa" data-pa="lib:sluv.mp3" aria-label="Ajouter à Ma playlist">\+<\/button><\/div>/);
  e.el('mpanel').onclick(btn({pa: 'lib:sluv.mp3'})); assert.match(e.el('mptracks').innerHTML, /data-pa="lib:sluv.mp3" aria-label="Retirer de Ma playlist">✓/); assert.match(e.el('mpchips').innerHTML, /Ma playlist \(1\)/);
  e.el('mpanel').onclick(btn({pall: '1'})); assert.equal(set.myList.length, PL.lib.tracks.length); assert.equal(set.myList[0], 'lib:sluv.mp3');
  e.el('mpanel').onclick(btn({pm: 'my'})); assert.deepEqual(modes, ['my']); h = e.el('mptracks').innerHTML; assert.doesNotMatch(h, /mpall/);
  assert.match(h, /data-pu="lib:sluv.mp3" aria-label="Monter">↑<\/button><button class="mpa" data-pd="lib:sluv.mp3" aria-label="Descendre">↓<\/button><button class="mpa" data-pr="lib:sluv.mp3" aria-label="Retirer de Ma playlist">✕/);
  const second = set.myList[1]; e.el('mpanel').onclick(btn({pu: second})); assert.equal(set.myList[0], second); e.el('mpanel').onclick(btn({pd: second})); assert.equal(set.myList[1], second);
  e.el('mpanel').onclick(btn({pr: second})); assert.equal(inMy(second), false); e.el('mpanel').onclick(btn({})); assert.equal(e.el('mpanel').hidden, false);   // autre bouton : rien
  set.myList = []; renderPanel(); assert.match(e.el('mptracks').innerHTML, /Ma playlist est vide/); done();
});
