import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { useProg } from './helpers/prog.js';
import { Vd } from '../src/video.js';
import { M } from '../src/music.js';
import { DB } from '../src/mediadb.js';
import { ctx, load } from '../src/store.js';
import { run } from '../src/runstate.js';
import { bindMedia } from '../src/bind-media.js';
import { fillMediaSelects } from '../src/mediaview.js';
import { renderVmore, vlist } from '../src/vlist.js';

const media = [{id: 'a', type: 'yt', name: 'Col', yt: 'aa'}, {id: 'b', type: 'yt', name: 'Lac <b>', yt: 'bb'}, {id: 'f', type: 'video', name: 'Film'}, {id: 'm', type: 'audio', name: 'Son'}];
const yt = () => ({state: 1, t: 50, calls: [], pauseVideo() {}, playVideo() { this.calls.push('play'); }, seekTo(t) { this.t = t; this.calls.push('seek' + t); }, getCurrentTime() { return this.t; },
  getPlayerState() { return this.state; }, getPlaybackRate() { return 1; }, setPlaybackRate() {}, cueVideoById(id) { this.calls.push('cue' + id); }, unMute() {}, setVolume() {}, isMuted() { return false; }});
const init = async () => { const e = await setup(); ctx.media = media; DB.db = null; M.mode = 'off'; bindMedia(); return e; };

test('liste : la vidéo du parcours puis celles à la suite, sans les vidéos supprimées ni les musiques', async () => {
  await init(); assert.deepEqual(vlist(null), []); assert.deepEqual(vlist({vmore: ['a']}), []);
  assert.deepEqual(vlist({video: 'a', vmore: ['b', 'zz', 'm', 'a']}), ['a', 'b', 'a']); assert.deepEqual(vlist({video: 'a'}), ['a']); done();
});
test('réglages : ajouter une vidéo à la suite (même deux fois), la retirer ; rien sans vidéo de parcours', async () => {
  const e = await init(); const p = useProg(e); Vd.yt = yt(); renderVmore(p); assert.equal(e.el('vmorebox').hidden, true);
  p.video = 'a'; fillMediaSelects(); assert.equal(e.el('vmorebox').hidden, false); assert.match(e.el('vadd').innerHTML, /Lac &lt;b&gt;/); assert.doesNotMatch(e.el('vadd').innerHTML, /Son/);
  const add = id => { e.el('vadd').value = id; e.el('vadd').onchange({target: {value: id}}); };
  add(''); assert.equal(p.vmore, undefined); add('b'); add('a'); assert.deepEqual(p.vmore, ['b', 'a']); assert.deepEqual(load('tapis.progs.v1', null)?.[0]?.vmore ?? p.vmore, ['b', 'a']);
  assert.match(e.el('vmore').innerHTML, /2\. Lac &lt;b&gt;.*3\. Col/); assert.deepEqual(Vd.list, ['a', 'b', 'a']);
  const rm = i => e.el('vmore').onclick({target: {closest: () => i == null ? null : {dataset: {vrm: String(i)}}}});
  rm(null); rm(0); assert.deepEqual(p.vmore, ['a']); ctx.progs = []; add('b'); rm(0); done();
});
test('lecture : ⏭ et ⏮ dans la liste, enchaînement à la fin, la même vidéo repart du début, la dernière laisse la musique', async () => {
  const e = await init(); const p = useProg(e); p.video = 'a'; p.vmore = ['b', 'b']; Vd.yt = yt(); Vd.cur = null; Vd.load(p); run.on = false;
  assert.equal(Vd.cur.id, 'a'); assert.equal(e.el('vprev').hidden, false); assert.equal(e.el('vprev').disabled, true); assert.equal(e.el('vnext').disabled, false);
  e.el('vnext').onclick(); assert.equal(Vd.cur.id, 'b'); assert.equal(Vd.idx, 1); assert.ok(Vd.yt.calls.includes('cuebb'));
  Vd.load(p); assert.equal(Vd.cur.id, 'b');   // un rafraîchissement de l'écran ne ramène pas au début de la liste
  Vd.yt.t = 80; Vd.ended(); assert.equal(Vd.idx, 2); assert.equal(Vd.yt.t, 0); assert.equal(Vd.over, false);   // la même vidéo : du début
  assert.equal(e.el('vnext').disabled, true); assert.equal(Vd.next(1), false);
  M.mode = 'lib'; Vd.ended(); assert.equal(Vd.over, true); assert.equal(Vd.snd, 'music'); assert.equal(e.el('vpp').innerHTML, '↻');   // fin de liste : la musique
  e.el('vprev').onclick(); assert.equal(Vd.idx, 1); e.el('vprev').onclick(); assert.equal(Vd.cur.id, 'a'); done();
});
test('fichier vidéo de la liste : lu dès qu\'il est chargé, hors séance aussi si la lecture libre est en cours', async () => {
  const e = await init(); await DB.put('f', new Blob(['v'])); const p = useProg(e); p.video = 'a'; p.vmore = ['f']; Vd.yt = yt(); Vd.cur = null; Vd.load(p); run.on = false;
  Vd.free = true; Vd.next(1); await flush(); assert.equal(Vd.cur.id, 'f'); assert.equal(Vd.free, true); assert.equal(e.el('vid').paused, false); done();
});
