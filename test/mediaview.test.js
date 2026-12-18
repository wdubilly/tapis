import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { renderMedia, fillMediaSelects, busy } from '../src/mediaview.js';
import { LIB } from '../src/playlists.js';
import { M } from '../src/music.js';
import { Vd } from '../src/video.js';
import { ctx, set } from '../src/store.js';
import { mkProg } from './helpers/prog.js';

const media = () => [{id: 'a1', type: 'audio', name: 'Chanson <1>', bpm: 120}, {id: 'a2', type: 'audio', name: 'Analyse', bpm: null}, {id: 'a3', type: 'audio', name: 'Sans tempo', bpm: 0},
  {id: 'v1', type: 'video', name: 'Film', kmh: 6}, {id: 'y1', type: 'yt', name: 'Tube', yt: 'abcdefghijk'}];
const init = () => { Vd.cur = null; M.mode = 'off'; ctx.media = media(); };
test('renderMedia : listes de musiques et de vidéos', async () => {
  const e = await setup(); init(); renderMedia(); const m = e.el('mlist').innerHTML, v = e.el('vlist').innerHTML;
  assert.match(m, /Chanson &lt;1&gt;/); assert.match(m, /value="120"/); assert.match(m, /analyse du tempo/); assert.match(m, /value="" placeholder="BPM"/);
  assert.match(v, /value="6"/); assert.match(v, /fichier/); assert.match(v, /YouTube/); assert.match(v, /value="5"/); assert.match(v, /data-rm="y1"/); done();
});
test('renderMedia : listes vides', async () => {
  const e = await setup(); init(); ctx.media = []; renderMedia(); assert.match(e.el('mlist').innerHTML, /Aucune musique/); assert.match(e.el('vlist').innerHTML, /Aucune vidéo/); done();
});
test('fillMediaSelects : choix de musique et de vidéo, mode « mes musiques » sans titre repasse à off', async () => {
  const e = await setup(); init(); M.mode = 'mine'; ctx.progs = [{...mkProg(), video: 'v1'}]; set.prog = 't'; fillMediaSelects();
  assert.match(e.el('msel').innerHTML, /Mes musiques \(3\)/); assert.match(e.el('msel').innerHTML, /<option value="lib">Trip hop<\/option><option value="boom">Boom bap<\/option><option value="my">Ma playlist \(0\)<\/option><option value="mix">Aléatoire</); assert.doesNotMatch(e.el('msel').innerHTML, /disabled/); assert.equal(e.el('msel').value, 'mine'); assert.equal(e.el('vsel').value, 'v1'); assert.match(e.el('vsel').innerHTML, /Relief illustré/);
  ctx.media = []; ctx.progs = [{...mkProg(), video: 'zz'}]; fillMediaSelects(); assert.equal(M.mode, 'off'); assert.match(e.el('msel').innerHTML, /disabled/); assert.equal(e.el('vsel').value, ''); done();
});
test('musiques de Treadtrek : ajoutées cochées, en cours « téléchargement… », « Tout ajouter » tant qu\'il en manque', async () => {
  const e = await setup(); init(); busy.add('bot-rock.mp3'); ctx.media.push({id: 'l1', type: 'audio', name: 'Sluv', bpm: 90, lib: 'sluv.mp3'}); renderMedia(); const h = e.el('msamples-lib').innerHTML;
  assert.match(h, /data-mx="sluv.mp3" disabled>✓ Sluv/); assert.match(h, /data-mx="bot-rock.mp3" disabled>Bot Rock <i>téléchargement…/); assert.match(h, /data-mx="tav-light.mp3">Tav Light <i>3:37/); assert.match(h, /Tout ajouter <i>36 Mo/); assert.match(e.el('msamples-boom').innerHTML, /data-mx="ace.mp3">Ace feat. Drw <i>1:54/);
  busy.add('sluv.mp3'); renderMedia(); assert.match(e.el('msamples-lib').innerHTML, /data-mx="sluv.mp3" disabled>Sluv <i>analyse du tempo…/);   // téléchargée, tempo pas encore connu : pas encore de ✓
  busy.clear(); ctx.media = LIB.map(([f]) => ({id: f, type: 'audio', name: f, bpm: 100, lib: f})); renderMedia(); assert.doesNotMatch(e.el('msamples-lib').innerHTML, /Tout ajouter/); assert.doesNotMatch(e.el('msamples-boom').innerHTML, /Tout ajouter/); done();
});
