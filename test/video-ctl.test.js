import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { Vd } from '../src/video.js';
import { M } from '../src/music.js';
import { ctx, load } from '../src/store.js';
import { run, } from '../src/runstate.js';
import { live } from '../src/live.js';
import { stopRun } from '../src/session.js';
import { bindMedia } from '../src/bind-media.js';

const media = [{id: 'f', type: 'video', name: 'Film', kmh: 5}, {id: 'y', type: 'yt', name: 'Tube', yt: 'abc', kmh: 4}];
const yt = (o = {}) => ({state: 1, t: 100, muted: false, calls: [], pauseVideo() { this.calls.push('pause'); }, playVideo() { this.calls.push('play'); }, seekTo(t) { this.t = t; this.calls.push('seek' + t); },
  getCurrentTime() { return this.t; }, getPlayerState() { return this.state; }, getPlaybackRate() { return 1; }, setPlaybackRate() {}, mute() { this.muted = true; }, unMute() { this.muted = false; }, setVolume() {}, ...o});
const init = () => { ctx.media = media; live.speed = null; M.mode = 'off'; bindMedia(); };

test('vidéo : boutons pause, ±30 s et choix du son, visibles avec une vidéo seulement', async () => {
  const e = await setup(); init(); Vd.bar(); assert.equal(e.el('vbar').hidden, true); Vd.seek(30);
  Vd.cur = media[0]; Vd.bar(); assert.equal(e.el('vbar').hidden, false); assert.equal(e.el('vsrc').hidden, true);   // sans musique choisie, rien à échanger
  const v = e.el('vid'); v.currentTime = 20; e.el('vrw').onclick(); assert.equal(v.currentTime, 0); e.el('vff').onclick(); assert.equal(v.currentTime, 30);
  Vd.cur = media[1]; Vd.yt = yt(); e.el('vff').onclick(); assert.equal(Vd.yt.t, 130); Vd.yt = null; Vd.seek(-5); done();
});
test('vidéo hors séance : ▶ la lance à vitesse normale et avec le son, ⏸ l\'arrête', async () => {
  const e = await setup(); init(); run.on = false; Vd.cur = media[1]; Vd.yt = yt({state: 2, muted: true}); e.el('vpp').onclick();
  assert.equal(Vd.free, true); assert.equal(Vd.yt.muted, false); assert.ok(Vd.yt.calls.includes('play')); assert.match(e.el('vpp').innerHTML, /svg|❚|⏸/u);
  Vd.yt.state = 1; e.el('vpp').onclick(); assert.equal(Vd.held, true); assert.ok(Vd.yt.calls.includes('pause')); assert.equal(e.el('vpp').innerHTML, '▶'); done();
});
test('séance : la vidéo garde le son, la musique attend ; 🎵 inverse, et le choix est gardé', async () => {
  const e = await setup(); init(); M.mode = 'lib'; useProg(e); Vd.cur = media[1]; Vd.yt = yt(); Vd.snd = 'video';
  await begin(e); assert.equal(M.held, true); assert.equal(Vd.yt.muted, false); assert.equal(e.el('vsrc').textContent, '🎬');
  e.el('vsrc').onclick(); assert.equal(M.held, false); assert.equal(Vd.yt.muted, true); assert.equal(load('tapis.vsnd'), 'music'); assert.equal(e.el('vsrc').textContent, '🎵');
  e.el('vsrc').onclick(); assert.equal(M.held, true); assert.equal(Vd.yt.muted, false);
  M.cur = {id: 'x'}; M.playing = true; e.el('mplay').onclick(); assert.equal(Vd.snd, 'music');   // relancer la musique : elle prend le son
  run.paused = true; Vd.swap(); Vd.swap(); assert.equal(M.held, false); run.paused = false;
  Vd.cur = null; Vd.sound(); assert.equal(M.held, false); await flush(); done();   // séance sans vidéo : la musique n'est plus tue
});
test('vidéo finie : pas de boucle, la musique prend le relais ; sans musique, rien ne change', async () => {
  const e = await setup(); init(); M.mode = 'lib'; useProg(e); Vd.cur = media[0]; await begin(e); assert.equal(M.held, true);
  e.el('vid').onended(); assert.equal(Vd.over, true); assert.equal(Vd.snd, 'music'); assert.equal(M.held, false); assert.equal(Vd.go(), false);
  Vd.playKey(); assert.equal(Vd.over, false); Vd.ended(); Vd.over = false;
  M.mode = 'off'; Vd.snd = 'video'; Vd.ended(); assert.equal(Vd.snd, 'video'); done();
});
test('fin de séance : la vidéo en cours continue à vitesse normale ; en pause ou finie, elle reste arrêtée', async () => {
  const e = await setup(); init(); useProg(e).video = 'y'; Vd.cur = media[1]; Vd.forget(); Vd.yt = yt({state: 2}); await begin(e); Vd.yt.t = 600; await stopRun(true); await flush();
  assert.equal(Vd.free, true); assert.ok(Vd.yt.calls.includes('play'));
  Vd.free = false; Vd.held = true; Vd.finish(); assert.equal(Vd.free, false); Vd.held = false; Vd.yt.t = 0; Vd.finish(); assert.equal(Vd.free, false);
  Vd.cur = null; Vd.finish(); assert.equal(Vd.free, false); done();
});
test('YouTube : la fin de la vidéo est signalée par le lecteur', async () => {
  await setup(); init(); let opts; globalThis.YT = {Player: class { constructor(id, o) { opts = o; Object.assign(this, yt()); } }};
  Vd.load({video: 'y'}); window.onYouTubeIframeAPIReady(); opts.events.onStateChange({data: 1}); assert.equal(Vd.over, false); opts.events.onStateChange({data: 0}); assert.equal(Vd.over, true);
  delete globalThis.YT; done();
});
