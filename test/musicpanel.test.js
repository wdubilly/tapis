import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { M, songs, tracks } from '../src/music.js';
import { bindPanel, renderPanel } from '../src/musicpanel.js';
import { PL } from '../src/playlists.js';
import { DB } from '../src/mediadb.js';
import { ctx } from '../src/store.js';
import { run } from '../src/runstate.js';

const reset = () => { Object.assign(M, {ctx: null, gain: null, src: null, mode: 'lib', playing: false, list: [], idx: 0, url: null, cur: null, want: null, timer: null, held: false}); M.aud.paused = true; DB.db = null; ctx.media = []; run.paused = false; };
const btn = d => ({target: {closest: () => ({dataset: d})}});

test('liste de lecture : playlists, morceaux avec durée et tempo, morceau en cours mis en avant', async () => {
  const e = await setup(); reset(); const modes = []; bindPanel(m => { modes.push(m); M.mode = m; }); e.el('mpanel').hidden = true;
  renderPanel(); assert.equal(e.el('mptracks').innerHTML, '');   // fermée : rien à dessiner
  e.el('mmode').onclick(); const c = e.el('mpchips').innerHTML;
  assert.match(c, /data-pm="lib" aria-pressed="true">Trip hop/); assert.match(c, /data-pm="boom" aria-pressed="false">Boom bap/); assert.match(c, /data-pm="mine" aria-pressed="false" disabled/);
  assert.match(e.el('mptracks').innerHTML, /data-pt="lib:sluv.mp3" aria-current="false"><span>Sluv<\/span><i>7:38 · 104 BPM/);
  e.el('mpanel').onclick(btn({pm: 'boom'})); assert.deepEqual(modes, ['boom']); assert.match(e.el('mptracks').innerHTML, /Ace feat. Drw/);
  M.pick('lib:shine.mp3'); renderPanel(); assert.match(e.el('mptracks').innerHTML, /data-pt="lib:shine.mp3" aria-current="true"/);
  M.start(); await flush(); assert.match(e.el('mptracks').innerHTML, new RegExp('data-pt="' + M.cur.id + '" aria-current="true"'));
  ctx.media = [{id: 'a', type: 'audio', name: 'Perso'}]; e.el('mpanel').onclick(btn({pm: 'mine'})); assert.doesNotMatch(e.el('mpchips').innerHTML, /disabled/);
  assert.match(e.el('mptracks').innerHTML, /<span>Perso<\/span><i><\/i>/);
  e.el('mpanel').onclick(btn({pm: 'beat'})); assert.match(e.el('mptracks').innerHTML, /Un temps par pas/);
  e.el('mpanel').onclick(btn({pm: 'off'})); assert.match(e.el('mptracks').innerHTML, /Pas de musique/); M.stop(); done();
});
test('liste de lecture : choix d\'un morceau, fermeture par ✕ ou à côté, appui ailleurs ignoré', async () => {
  const e = await setup(); reset(); bindPanel(m => { M.mode = m; }); e.el('mpanel').hidden = false; let got = null; const pk = M.pick; M.pick = id => { got = id; };
  e.el('mpanel').onclick(btn({pt: 'lib:bot-rock.mp3'})); M.pick = pk; assert.equal(got, 'lib:bot-rock.mp3');
  e.el('mpanel').onclick({target: {closest: () => null}}); assert.equal(e.el('mpanel').hidden, false);
  e.el('mpanel').onclick({target: {closest: () => ({id: 'mpx', dataset: {}})}}); assert.equal(e.el('mpanel').hidden, true);
  e.el('mmode').onclick(); assert.equal(e.el('mpanel').hidden, false); e.el('mpanel').onclick({target: e.el('mpanel')}); assert.equal(e.el('mpanel').hidden, true); done();
});
test('pick : avant la séance, le morceau choisi passe en premier ; pendant, il est joué tout de suite (même en pause)', async () => {
  await setup(); reset(); M.mode = 'boom'; M.pick('lib:shine.mp3'); M.start(); await flush(); assert.equal(M.cur.id, 'lib:shine.mp3'); assert.equal(M.want, null);
  M.held = true; M.pick('lib:ace.mp3'); await flush(); assert.equal(M.cur.id, 'lib:ace.mp3'); assert.equal(M.held, false); assert.equal(M.aud.paused, false);
  M.pick('lib:inconnu.mp3'); await flush(); assert.equal(M.cur.id, 'lib:ace.mp3');
  M.mode = 'beat'; M.pick('lib:ace.mp3'); assert.equal(M.want, null); M.stop(); done();
});
test('prev : morceau précédent, en boucle ; sans effet hors lecture', async () => {
  await setup(); reset(); M.mode = 'lib'; M.prev(); assert.equal(M.cur, null); M.start(); await flush(); const n = PL.lib.tracks.length, first = M.cur.id;
  M.prev(); await flush(); assert.equal(M.idx, n - 1); assert.notEqual(M.cur.id, first); M.skip(); await flush(); assert.equal(M.cur.id, first);
  assert.equal(M.list.length, n); M.stop(); done();
});
test('aléatoire : pioche dans toutes les playlists et mes musiques, sans doublon des morceaux de Treadtrek', async () => {
  const e = await setup(); reset(); await DB.put('p', new Blob(['x']));
  ctx.media = [{id: 'p', type: 'audio', name: 'Perso', bpm: 90}, {id: 'c', type: 'audio', name: 'Sluv', bpm: 104, lib: 'sluv.mp3'}, {id: 'v', type: 'video', name: 'Film'}];
  const all = tracks('mix'); assert.equal(all.length, PL.lib.tracks.length + PL.boom.tracks.length + 1); assert.ok(all.some(m => m.id === 'p')); assert.ok(!all.some(m => m.id === 'c'));
  assert.equal(songs('mix'), true); M.mode = 'mix'; M.start(); await flush(); assert.equal(M.list.length, all.length); M.cur = null; M.barTick(); assert.match(e.el('mnow').textContent, /^♪ Aléatoire · /);
  e.el('mpanel').hidden = false; renderPanel(); assert.match(e.el('mpchips').innerHTML, /data-pm="mix" aria-pressed="true">Aléatoire/); assert.match(e.el('mptracks').innerHTML, /Ace feat. Drw/); M.stop(); done();
});
