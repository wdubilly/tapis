import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { Vd } from '../src/video.js';
import { DB } from '../src/mediadb.js';
import { ctx } from '../src/store.js';
import { run } from '../src/runstate.js';
import { live } from '../src/live.js';

const media = [{id: 'f', type: 'video', name: 'Film', kmh: 5, sync: true}, {id: 'y', type: 'yt', name: 'Tube', yt: 'abc', kmh: 4, sync: true}, {id: 'g', type: 'video', name: 'Autre', sync: true}];
const init = () => { Object.assign(Vd, {cur: null, yt: null, url: null}); DB.db = null; ctx.media = media; live.speed = null; };
const player = (o = {}) => ({state: 1, rate: 1, calls: [], pauseVideo() { this.calls.push('pause'); }, playVideo() { this.calls.push('play'); }, seekTo(t) { this.calls.push('seek' + t); },
  getPlayerState() { return this.state; }, getPlaybackRate() { return this.rate; }, setPlaybackRate(r) { this.rate = r; this.calls.push('rate' + r); }, cueVideoById(id) { this.calls.push('cue' + id); }, ...o});

test('load : sans vidéo, relief illustré affiché', async () => {
  const e = await setup(); init(); Vd.load({}); assert.equal(e.el('vwrap').hidden, true); assert.equal(e.el('scnWrap').hidden, false); Vd.cur = media[0]; Vd.load({}); assert.equal(e.el('vwrap').hidden, true); assert.equal(e.el('scnWrap').hidden, false); assert.equal(Vd.cur, null); Vd.load(null); assert.equal(Vd.cur, null); done();
});
test('load : fichier vidéo lu depuis la base, ancienne adresse libérée', async () => {
  const e = await setup(); init(); await DB.put('f', new Blob(['v'])); Vd.url = 'blob:old'; Vd.load({video: 'f'}); await flush(); assert.equal(e.el('vwrap').hidden, false); assert.equal(e.el('vid').hidden, false); assert.equal(e.el('ytbox').hidden, true);
  assert.ok(e.el('vid').src.startsWith('blob:')); assert.notEqual(Vd.url, 'blob:old'); const c = Vd.cur; Vd.load({video: 'f'}); assert.equal(Vd.cur, c); done();
});
test('load : fichier introuvable, ou vidéo changée entre-temps', async () => {
  const e = await setup(); init(); Vd.load({video: 'f'}); await flush(); assert.match(e.el('vmsg').textContent, /introuvable/); assert.equal(e.el('vmsg').hidden, false);
  init(); await DB.put('g', new Blob(['v'])); e.el('vid').src = ''; Vd.load({video: 'g'}); Vd.cur = null; await flush(); assert.equal(e.el('vid').src, ''); done();
});
test('loadYt : script chargé une fois, erreur réseau signalée', async () => {
  const e = await setup(); init(); Vd.load({video: 'y'}); assert.equal(e.el('ytbox').hidden, false); assert.equal(e.el('vid').hidden, true); const s = e.doc.head.calls[0][1]; assert.equal(s.src, 'https://www.youtube.com/iframe_api');
  s.onerror(); assert.match(e.el('vmsg').textContent, /Impossible de charger YouTube/); e.doc.one['script[src*="youtube.com/iframe_api"]'] = s; Vd.loadYt('z'); assert.equal(e.doc.head.calls.length, 1); done();
});
test('loadYt : lecteur créé, prêt (muet et synchronisé), erreur de lecture intégrée', async () => {
  const e = await setup(); init(); let opts; globalThis.YT = {Player: class { constructor(id, o) { opts = o; this.o = o; Object.assign(this, player()); } mute() { this.muted = true; } }};
  Vd.load({video: 'y'}); window.onYouTubeIframeAPIReady(); assert.equal(opts.videoId, 'abc'); assert.equal(opts.playerVars.mute, 1); run.on = false; let n = 0; const sy = Vd.sync; Vd.sync = () => { n++; }; opts.events.onReady({target: {}}); assert.equal(n, 1); const um = Vd.unmute; let u = 0; Vd.unmute = () => { u++; }; opts.events.onReady({target: {}}); assert.equal(u, 0); run.on = true; opts.events.onReady({target: {}}); assert.equal(u, 1); run.on = false; Vd.unmute = um; Vd.sync = sy;
  opts.events.onError(); assert.match(e.el('vmsg').textContent, /auteur interdit/); Vd.cur = null; Vd.yt = null; window.onYouTubeIframeAPIReady(); assert.equal(opts.videoId, 'abc'); delete globalThis.YT; done();
});
test('loadYt : lecteur existant, on change de vidéo', async () => {
  await setup(); init(); Vd.yt = player(); Vd.load({video: 'y'}); assert.deepEqual(Vd.yt.calls, ['pause', 'cueabc']); Vd.yt = {}; Vd.cur = null; Vd.load({video: 'y'}); done();
});
test('resume et save : position mémorisée par vidéo, reprise vidéo et YouTube', async () => {
  const e = await setup(); init(); const v = e.el('vid'); Vd.resume(); Vd.save(); Vd.cur = media[0]; v.currentTime = .5; Vd.save(); v.currentTime = 90; Vd.save(); assert.equal(Vd.saved, 90);
  v.currentTime = 0; Vd.resume(); assert.equal(v.currentTime, 90); Vd.cur = media[2]; v.currentTime = 7; Vd.resume(); assert.equal(v.currentTime, 0);
  Vd.cur = media[1]; Vd.yt = player({getCurrentTime: () => 120}); Vd.save(); Vd.resume(); assert.deepEqual(Vd.yt.calls, ['seek120']); Vd.yt = {}; Vd.save(); Vd.resume(); Vd.yt = null; Vd.resume(); assert.equal(Vd.pos(), 0); done();
});
test('sync : la position est enregistrée toutes les 5 s de lecture', async () => {
  const e = await setup(); init(); const v = e.el('vid'); Vd.cur = media[0]; Vd.saved = 0; v.currentTime = 3; Vd.sync(); assert.equal(Vd.saved, 0); v.currentTime = 6; Vd.sync(); assert.equal(Vd.saved, 6); done();
});
test('sans synchro (par défaut) : lecture normale, ni pour un fichier ni pour YouTube', async () => {
  const e = await setup(); init(); useProg(e); await begin(e); live.speed = 8; const v = e.el('vid'); Vd.cur = {id: 'n', type: 'video', kmh: 5}; Vd.sync(); assert.equal(v.playbackRate, 1);
  Vd.cur = {id: 'm', type: 'yt', kmh: 5}; Vd.yt = player({rate: 2, getAvailablePlaybackRates: () => [.5, 1, 2]}); Vd.sync(); assert.equal(Vd.yt.rate, 1); done();
});
test('sync fichier : vitesse de lecture, lecture, pause', async () => {
  const e = await setup(); init(); Vd.sync(); const v = e.el('vid'); Vd.cur = media[0]; useProg(e); await begin(e); live.speed = 10; Vd.sync(); assert.equal(v.playbackRate, 2); assert.equal(v.paused, false);
  live.speed = 2.5; v.paused = false; Vd.sync(); assert.equal(v.playbackRate, .5); Vd.cur = media[2]; live.speed = 5; Vd.sync(); assert.equal(v.playbackRate, 1); Vd.sync();
  run.paused = true; Vd.sync(); assert.equal(v.paused, true); Vd.sync(); live.speed = null; run.paused = false; run.s = 5; v.paused = true; Vd.sync(); assert.equal(v.paused, false); done();
});
test('sync YouTube : cadence, relance, pause', async () => {
  const e = await setup(); init(); useProg(e); await begin(e); Vd.cur = media[1]; Vd.yt = {}; Vd.sync(); live.speed = 4;
  Vd.yt = player({getAvailablePlaybackRates: () => [.5, 1, 2], rate: 2}); Vd.sync(); assert.deepEqual(Vd.yt.calls, ['rate1']); Vd.sync(); assert.equal(Vd.yt.calls.length, 1);
  Vd.yt = player({state: 0}); Vd.sync(); assert.ok(!Vd.yt.calls.includes('seek0') && !Vd.yt.calls.includes('play'));   // vidéo finie : pas de boucle Vd.yt = player({state: 2}); Vd.sync(); assert.ok(Vd.yt.calls.includes('play')); Vd.yt = player({state: 3}); Vd.sync(); assert.ok(!Vd.yt.calls.includes('play'));
  Vd.yt = player(); live.speed = 4; Vd.sync(); assert.equal(Vd.yt.rate, 1); run.paused = true; Vd.sync(); assert.ok(Vd.yt.calls.includes('pause')); Vd.yt = player({state: 2}); Vd.sync(); assert.deepEqual(Vd.yt.calls, []); assert.ok(e); done();
});
test('hud : étape, restant, vitesse, pente, cœur, pas et commentaire', async () => {
  const e = await setup(); init(); const p = useProg(e); await begin(e); Vd.hud(p, 5, 100, 0); assert.equal(e.el('hud').innerHTML, ''); Vd.cur = media[0]; live.speed = 4; live.incline = 0; run.i = 3; run.steps = 1200; live.hrS = 120; live.hrSAt = Date.now();
  Vd.hud(p, 5, 100, 0); const h = e.el('hud').innerHTML; assert.match(h, /étape 1\/3/); assert.match(h, /<b>4,0<\/b><span>km\/h/); assert.match(h, /3 %/); assert.match(h, /♥ bpm/); assert.match(h, /1 200/); assert.match(h, /class="bar"/);
  p.steps[0].say = 'Allez <b>'; Vd.hud(p, 5, 100, 0); assert.match(e.el('hud').innerHTML, /Allez &lt;b&gt;/);
  assert.ok(e.el('hud').classList.contains('said')); e.el('hud').onclick(); assert.ok(e.el('hud').classList.contains('all'));   // plein écran épuré : coach en bulle, toutes les mesures après un appui done();
});
test('hud hors séance : sans étape ni cœur, valeurs à zéro', async () => {
  const e = await setup(); init(); const p = useProg(e); run.on = false; Vd.cur = media[0]; Vd.hud(p, 0, 60, 0); const h = e.el('hud').innerHTML; assert.doesNotMatch(h, /étape/); assert.doesNotMatch(h, /♥/); assert.match(h, /<b>0,0<\/b>/); done();
});
test('sync YouTube : lecteur sans liste de vitesses, vitesse normale', async () => {
  const e = await setup(); init(); useProg(e); await begin(e); Vd.cur = media[1]; live.speed = 4; Vd.yt = player({rate: 2}); Vd.sync(); assert.equal(Vd.yt.rate, 1); done();
});
test('sync YouTube : vitesse de lecture rapprochée de celles proposées', async () => {
  const e = await setup(); init(); useProg(e); await begin(e); Vd.cur = media[1]; live.speed = 7.6; Vd.yt = player({getAvailablePlaybackRates: () => [.5, 1, 1.5, 2]}); Vd.sync(); assert.equal(Vd.yt.rate, 2); done();
});
test('theater : sans vidéo rien ne change ; avec vidéo plein écran, puis sortie', async () => {
  const e = await setup(); init(); const w = e.el('vwrap'); Vd.theater(true); assert.equal(w.classList.contains('theater'), false); Vd.cur = media[0]; w.classList.add('idle'); Vd.theater(true);
  assert.equal(w.classList.contains('theater'), true); assert.equal(w.classList.contains('idle'), false); assert.deepEqual(e.doc.documentElement.calls.at(-1), ['fs']); e.doc.fullscreenElement = w; Vd.theater(false); assert.equal(w.classList.contains('theater'), false);
  e.doc.fullscreenElement = null; Vd.theater(false); done();
});
test('hud : distance, dénivelé et calories comme l\'écran Séance, la distance du tapis quand elle est donnée', async () => {
  const e = await setup(); init(); const p = useProg(e); await begin(e); Vd.cur = media[0]; run.climb = 42.4; run.kcal = 87.6; Vd.hud(p, 5, 100, 0, 1.234); const h = e.el('hud').innerHTML;
  assert.match(h, /<div class="off"><b>1,23<\/b><span>km/); assert.match(h, /<b>42 m<\/b><span>dénivelé/); assert.match(h, /<b>88<\/b><span>kcal/);
  Vd.hud(p, 5, 100, 0); assert.match(e.el('hud').innerHTML, /<b>0,00<\/b><span>km/); done();
});
test('vidéo avec son : lue avec le son ; si le navigateur refuse, repli sans le son plutôt que pas d\'image', async () => {
  const e = await setup(); init(); useProg(e); await begin(e); Vd.cur = media[0]; live.speed = 5; const v = e.el('vid'); v.paused = true; Vd.sync(); assert.notEqual(v.muted, true);
  v.paused = true; v.playResult = Promise.reject(new Error('bloqué')); Vd.sync(); await flush(); assert.equal(v.muted, true); done();
});
test('duck : le son baisse vite, remonte doucement, une seule minuterie', async () => {
  const e = await setup(); init(); const v = e.el('vid'); Vd.level = 1; Vd.goal = 1; Vd.yt = player(); const vols = []; Vd.yt.setVolume = x => vols.push(x);
  Vd.duck(true); const iv = Vd.fade; Vd.duck(true); assert.equal(Vd.fade, iv); tick(40); assert.ok(v.volume < .7 && v.volume > .25); tick(400); assert.equal(v.volume, .25); assert.equal(vols.at(-1), 25); assert.equal(Vd.fade, null);
  Vd.duck(false); tick(40); assert.ok(v.volume < .4); tick(120); assert.ok(v.volume < .9); tick(3000); assert.equal(v.volume, 1); assert.equal(vols.at(-1), 100); assert.equal(Vd.fade, null);
  Vd.yt = {}; Vd.duck(true); tick(500); assert.equal(v.volume, .25); Vd.yt = null; Vd.duck(false); tick(3000); assert.equal(v.volume, 1); done();
});
test('son : unmute réactive le son (fichier et YouTube), le bouton « Son » apparaît tant que la vidéo est muette', async () => {
  const e = await setup(); init(); const p = useProg(e); await begin(e); const v = e.el('vid'); Vd.cur = media[0]; v.muted = true; Vd.hud(p, 5, 100, 0); assert.equal(e.el('vsnd').hidden, false);
  Vd.unmute(); assert.equal(v.muted, false); Vd.hud(p, 5, 100, 0); assert.equal(e.el('vsnd').hidden, true);
  Vd.cur = media[1]; Vd.yt = {isMuted: () => true}; Vd.hud(p, 5, 100, 0); assert.equal(e.el('vsnd').hidden, false); const calls = []; Vd.level = .5; Vd.yt = {isMuted: () => false, unMute: () => calls.push('un'), setVolume: x => calls.push(x)};
  Vd.unmute(); assert.deepEqual(calls, ['un', 50]); Vd.hud(p, 5, 100, 0); assert.equal(e.el('vsnd').hidden, true); Vd.yt = null; Vd.hud(p, 5, 100, 0); assert.equal(e.el('vsnd').hidden, true); Vd.unmute(); Vd.level = 1; run.on = false; Vd.hud(p, 5, 100, 0); assert.equal(e.el('vsnd').hidden, true); done();
});
