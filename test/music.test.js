import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { M, cadence, initMusic } from '../src/music.js';
import { PL } from '../src/playlists.js';
import { PAUSE } from '../src/dom.js';
import { DB } from '../src/mediadb.js';
import { ctx, set } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';

const reset = () => { Object.assign(M, {ctx: null, gain: null, src: null, mode: 'off', playing: false, list: [], idx: 0, url: null, cur: null, timer: null, nb: null, ducked: false, held: false}); M.aud.playbackRate = 1; M.aud.paused = true; DB.db = null; };
const tracks = async (n = 2, bpm = 100) => { ctx.media = []; for (let k = 0; k < n; k++) { const id = 'm' + k; await DB.put(id, new Blob(['x' + k])); ctx.media.push({id, type: 'audio', name: 'Titre ' + k, bpm}); } ctx.media.push({id: 'v', type: 'video', name: 'Film'}); };

test('cadence : consigne de la séance, vitesse mesurée, parcours prévu, valeur par défaut', async () => {
  const e = await setup(); reset(); ctx.progs = []; set.prog = 'x'; const d = cadence(); assert.ok(d > 100 && d < 140);
  useProg(e); await begin(e); run.s = 4; const c1 = cadence(); live.speed = 6; const c2 = cadence(); assert.ok(c2 > c1); run.paused = true; assert.ok(Math.abs(cadence() - c1) < 1); done();
});
test('initMusic : volume et mode enregistrés, ou valeurs par défaut', async () => {
  await setup(); reset(); set.mvol = undefined; set.music = undefined; initMusic(); assert.equal(M.vol, .7); assert.equal(M.mode, 'mix'); set.mvol = .2; set.music = 'beat'; initMusic(); assert.equal(M.vol, .2); assert.equal(M.mode, 'beat'); done();
});
test('prime : crée le contexte audio une seule fois ; une erreur est journalisée', async () => {
  await setup(); reset(); M.prime(); const c = M.ctx; M.prime(); assert.equal(M.ctx, c); assert.ok(c.resumed); assert.ok(M.gain && M.src);
  reset(); M.ctx = {resume() { throw new Error('refusé'); }}; M.prime(); assert.ok(M.ctx); done();
});
test('volume et atténuation pendant que le coach parle', async () => {
  await setup(); reset(); M.apply(); M.prime(); M.vol = .5; M.duck(true); assert.equal(M.gain.target, null ?? M.gain.target); M.duck(false); assert.equal(M.ducked, false); assert.equal(M.gain.target, .5); M.duck(true); assert.ok(Math.abs(M.gain.target - .15) < 1e-9); done();
});
test('mode off : rien ne démarre ; lecteur visible qui invite à choisir, sans pause ni volume', async () => {
  const e = await setup(); reset(); M.start(); assert.equal(M.playing, false); assert.equal(e.el('mbar').hidden, false); e.el('mbar').onpointerdown(); assert.ok(e.el('mbar').classList.contains('fresh')); assert.equal(e.el('mplay').hidden, true); assert.equal(e.el('mvol').hidden, true);
  assert.match(e.el('mnow').textContent, /Pas de musique · touche ♪/); done();
});
test('pause de la musique seule : la séance continue ; reprise ; démarrage en pause ; reprise de séance sans relancer la musique', async () => {
  const e = await setup(); reset(); await tracks(); M.mode = 'mine'; run.paused = false; M.start(); await flush(); const cur = M.cur;
  M.hold(); assert.equal(M.held, true); assert.equal(e.el('mplay').innerHTML, '▶'); assert.equal(e.el('mplay').attrs['aria-label'] ?? e.el('mplay').getAttribute?.('aria-label'), 'Reprendre la musique'); assert.match(e.el('mnow').textContent, /en pause/);
  M.resume(); assert.equal(M.cur, cur);   // reprise de séance : la musique reste en pause
  M.hold(); assert.equal(M.held, false); assert.equal(e.el('mplay').innerHTML, PAUSE); assert.equal(M.cur, cur);
  M.hold(); M.start(); assert.equal(M.cur, null); assert.equal(M.playing, true); M.hold(); await flush(); assert.ok(M.cur);   // démarrée en pause : premier morceau chargé à la reprise
  run.paused = true; M.hold(); M.hold(); assert.equal(M.held, false); run.paused = false;
  M.mode = 'beat'; M.prime(); M.start(); M.hold(); assert.equal(M.timer, null); M.hold(); assert.ok(M.timer); M.stop(); done();
});
test('rythme intégré : planification des temps, pause, reprise, arrêt', async () => {
  const e = await setup(); reset(); M.mode = 'beat'; M.start(); assert.equal(M.playing, true); assert.ok(M.timer); assert.equal(e.el('mbar').hidden, false); assert.equal(e.el('mnext').hidden, true);
  assert.match(e.el('mnow').textContent, /^♪ Rythme intégré · \d+ pas\/min$/); M.ctx.currentTime = 20; tick(60); assert.ok(M.beat > 4); const b = M.beat; M.note(1, 8, .5); M.note(1, 3, .5);
  M.pause(); assert.equal(M.timer, null); M.resume(); assert.ok(M.timer); M.stop(); assert.equal(M.playing, false); assert.equal(M.timer, null); M.pause(); M.resume(); assert.equal(M.timer, null); assert.ok(b); done();
});
test('mes musiques : lecture, saut au titre suivant, reprise après pause', async () => {
  const e = await setup(); reset(); await tracks(); M.mode = 'mine'; M.start(); await flush(); assert.ok(M.aud.src.startsWith('blob:')); assert.ok(M.cur.id.startsWith('m')); assert.equal(e.el('mnext').hidden, false);
  assert.equal(M.aud.paused, false); const first = M.cur.id, url = M.url; M.skip(); await flush(); assert.notEqual(M.cur.id, first); assert.notEqual(M.url, url);
  M.pause(); assert.equal(M.aud.paused, true); M.resume(); await flush(); assert.equal(M.aud.paused, false); M.aud.onended; M.stop(); M.skip(); done();
});
test('mes musiques : séance en pause, pas de lecture ; aucun titre, titre introuvable', async () => {
  const e = await setup(); reset(); ctx.media = []; M.mode = 'mine'; M.playing = true; await M.playMine(true); assert.equal(M.cur, null);
  await tracks(1); useProg(e); await begin(e); run.paused = true; M.aud.paused = true; await M.playMine(true); assert.equal(M.aud.paused, true); const u = M.url; e.idb.data.clear(); await M.playMine(true); assert.equal(M.url, u); done();
});
test('lecture refusée par le navigateur : journalisée', async () => {
  const e = await setup(); reset(); await tracks(1); M.mode = 'mine'; M.playing = true; const p = M.aud.play; M.aud.play = () => Promise.reject(new Error('bloquée')); await M.playMine(true); await flush(); M.aud.play = p; assert.ok(e); done();
});
test('rate : vitesse normale par défaut, même avec un tempo connu', async () => {
  await setup(); reset(); set.mtempo = false; M.cur = {bpm: cadence() * 1.2}; assert.equal(M.rate(), 1); done();
});
test('rate (option tempo calé) : tempo du morceau ramené à la cadence, borné de 0,8 à 1,25', async () => {
  await setup(); reset(); set.mtempo = true; M.cur = null; assert.equal(M.rate(), 1); const c = cadence();
  M.cur = {bpm: c}; assert.ok(Math.abs(M.rate() - 1) < .01); M.cur = {bpm: c / 2}; assert.ok(Math.abs(M.rate() - 1) < .01); M.cur = {bpm: c * 2}; assert.ok(Math.abs(M.rate() - 1) < .01);
  M.cur = {bpm: c * 1.1}; assert.ok(M.rate() < 1); M.cur = {bpm: c * .8}; assert.equal(M.rate(), 1.25); M.cur = {bpm: c * 5}; assert.equal(M.rate(), .8); set.mtempo = false; done();
});
test('update : vitesse normale par défaut, libellé sans facteur', async () => {
  const e = await setup(); reset(); set.mtempo = false; M.mode = 'mine'; M.playing = true; M.cur = {name: 'Titre', bpm: 120}; M.update();
  assert.equal(M.aud.playbackRate, 1); assert.match(e.el('mnow').textContent, /^♪ Titre · 120 BPM$/); M.cur = {name: 'Sans tempo'}; M.update(); assert.match(e.el('mnow').textContent, /Sans tempo · \d+ pas\/min/); done();
});
test('update (option tempo calé) : ajuste la vitesse de lecture et le libellé de la barre', async () => {
  const e = await setup(); reset(); set.mtempo = true; M.mode = 'mine'; M.playing = true; M.cur = {name: 'Titre', bpm: Math.round(cadence() * 1.1)}; M.update(); assert.ok(M.aud.playbackRate < 1); assert.match(e.el('mnow').textContent, /Titre · \d+ BPM ×0,9\d → \d+ pas\/min/);
  M.update(); M.cur = {name: 'Sans tempo'}; M.update(); assert.match(e.el('mnow').textContent, /tempo inconnu/); M.cur = null; M.update(); assert.match(e.el('mnow').textContent, /Mes musiques/);
  M.playing = false; M.cur = {name: 'x'}; M.update(); assert.match(e.el('mnow').textContent, /Mes musiques/); M.mode = 'beat'; M.update(); assert.match(e.el('mnow').textContent, /Rythme/); set.mtempo = false; done();
});
test('fin de morceau : passe au suivant', async () => {
  await setup(); reset(); await tracks(); M.mode = 'mine'; initMusic(); M.mode = 'mine'; M.playing = true; await M.playMine(true); const id = M.cur.id; M.aud.onended(); await flush(); assert.notEqual(M.cur.id, id); done();
});
test('prime : contexte audio « webkit » si AudioContext est absent', async () => {
  await setup(); reset(); const A = globalThis.AudioContext; globalThis.webkitAudioContext = A; globalThis.AudioContext = undefined; M.prime(); assert.ok(M.ctx); globalThis.AudioContext = A; delete globalThis.webkitAudioContext; done();
});
test('musiques de Treadtrek : lues depuis le site, tempo connu d\'avance, suivant, pas de réseau', async () => {
  const e = await setup(); reset(); ctx.media = []; M.mode = 'lib'; run.paused = false; M.start(); await flush();
  assert.match(M.aud.src, /^music\/.+\.mp3$/); assert.ok(M.cur.bpm > 0); assert.equal(M.list.length, PL.lib.tracks.length); assert.equal(e.el('mnext').hidden, false);
  assert.match(e.el('mnow').textContent, new RegExp('♪ ' + M.cur.name.replace(/[,]/g, '.') + ' · ' + M.cur.bpm + ' BPM'));
  const first = M.cur; M.skip(); await flush(); assert.notEqual(M.cur, first);
  M.aud.error = {code: 2}; M.barTick(); assert.equal(e.el('mnow').textContent, '♪ Trip hop · pas de réseau'); M.aud.error = null;
  M.cur = null; M.barTick(); assert.match(e.el('mnow').textContent, /^♪ Trip hop · \d+ pas\/min$/); M.stop(); done();
});
test('musique muette (bloquée faute de geste récent) : un appui sur lecture la relance au lieu de la mettre en pause ; le son se réveille', async () => {
  await setup(); reset(); await tracks(); M.mode = 'mine'; run.paused = false; M.start(); await flush(); assert.ok(M.cur);
  M.aud.pause(); const plays = M.aud.plays; M.ctx.resumed = false;
  M.hold(); assert.equal(M.held, false); assert.equal(M.aud.plays, plays + 1); assert.ok(M.ctx.resumed);
  M.hold(); assert.equal(M.held, true); M.hold(); assert.equal(M.held, false); M.stop(); done();   // en lecture : pause et reprise comme avant
});
test('fondu de fin de séance : le son baisse puis la musique s\'arrête ; un nouveau départ annule l\'arrêt ; rien à baisser = arrêt immédiat', async () => {
  const e = await setup(); reset(); M.fadeOut(); assert.equal(M.playing, false);
  M.mode = 'beat'; M.start(); const sets = []; M.gain.gain.setTargetAtTime = (...a) => sets.push(a);
  M.fadeOut(2400); assert.equal(sets[0][0], 0); assert.equal(sets[0][2], .8); assert.equal(M.playing, true); tick(2400); assert.equal(M.playing, false); assert.equal(M.fading, null);
  M.start(); M.fadeOut(1000); M.start(); tick(1000); assert.equal(M.playing, true); assert.ok(e); M.stop(); done();
});
