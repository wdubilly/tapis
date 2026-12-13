import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, tick, done, flush } from './helpers/setup.js';
import { useProg, begin } from './helpers/prog.js';
import { bindMedia } from '../src/bind-media.js';
import { DB } from '../src/mediadb.js';
import { M } from '../src/music.js';
import { busy } from '../src/mediaview.js';
import { PL } from '../src/playlists.js';
import { Vd } from '../src/video.js';
import { ctx, set } from '../src/store.js';
import { run } from '../src/runstate.js';

const file = (name, size = 1) => Object.assign(new Blob(['x'.repeat(size)]), {name});
const init = async (o) => { const e = await setup(o); Vd.cur = null; M.mode = 'off'; M.playing = false; DB.db = null; ctx.media = []; bindMedia(); return e; };
const row = (el, id) => ({target: {dataset: {}, closest: s => s === '.mrow' ? {dataset: {id}} : null}});

test('ajout de musiques : stockage, analyse du tempo, vidage du champ', async () => {
  const e = await init(); const t = {files: [file('Un titre.mp3'), file('Deux.wav')], value: 'x'}; await e.el('maddf').onchange({target: t});
  assert.equal(ctx.media.length, 2); assert.equal(ctx.media[0].name, 'Un titre'); assert.equal(typeof ctx.media[0].bpm, 'number'); assert.equal(t.value, ''); assert.ok(e.idb.data.has(ctx.media[1].id)); assert.match(e.el('mlist').innerHTML, /Deux/); done();
});
test('ajout de musique : stockage impossible, navigateur sans stockage persistant', async () => {
  const e = await init(); delete navigator.storage; const put = DB.put; DB.put = async () => { throw new Error('plein'); }; await e.el('maddf').onchange({target: {files: [file('A.mp3')], value: ''}}); DB.put = put; assert.equal(ctx.media.length, 0);
  navigator.storage = {}; await e.el('maddf').onchange({target: {files: [], value: ''}}); done();
});
test('ajout d\'une vidéo : enregistrée, ignorée sans fichier, erreur affichée', async () => {
  const e = await init(); await e.el('vaddf').onchange({target: {files: [], value: 'x'}}); assert.equal(ctx.media.length, 0);
  const t = {files: [file('Balade.mp4')], value: 'x'}; await e.el('vaddf').onchange({target: t}); assert.equal(ctx.media[0].type, 'video'); assert.equal(ctx.media[0].kmh, 5); assert.equal(ctx.media[0].sync, false); assert.equal(t.value, '');
  const put = DB.put; DB.put = async () => { throw new Error('plein'); }; await e.el('vaddf').onchange({target: {files: [file('B.mp4')], value: ''}}); DB.put = put; assert.equal(ctx.media.length, 1); assert.match(e.el('dlgt').textContent, /n'a pas pu être enregistrée : plein/); done();
});
test('ajout YouTube : liens reconnus de plusieurs formes, vitesse bornée, nom par défaut', async () => {
  const e = await init(); const id = 'dQw4w9WgXcQ';
  for (const u of ['https://youtu.be/' + id, 'https://www.youtube.com/watch?v=' + id + '&t=3', 'https://youtube.com/shorts/' + id, id]) { e.el('yturl').value = u; e.el('ytname').value = ''; e.el('ytkmh').value = '99'; e.el('ytadd').onclick(); }
  assert.equal(ctx.media.length, 4); assert.ok(ctx.media.every(m => m.yt === id && m.kmh === 15 && m.name === 'Vidéo YouTube')); assert.equal(e.el('yturl').value, '');
  e.el('yturl').value = id; e.el('ytname').value = 'Ma vidéo'; e.el('ytkmh').value = ''; e.el('ytsync').checked = true; e.el('ytadd').onclick(); assert.equal(ctx.media[4].kmh, 5); assert.equal(ctx.media[4].sync, true); assert.equal(ctx.media[3].sync, false); assert.equal(ctx.media[4].name, 'Ma vidéo');
  e.el('yturl').value = 'n importe quoi'; e.el('ytadd').onclick(); assert.equal(ctx.media.length, 5); assert.match(e.el('dlgt').textContent, /Lien YouTube non reconnu/); done();
});
test('modification du tempo ou de la vitesse filmée', async () => {
  const e = await init(); ctx.media = [{id: 'a', type: 'audio', name: 'A', bpm: 100}, {id: 'v', type: 'video', name: 'V', kmh: 5}];
  e.el('mlist').onchange({target: {dataset: {f: 'bpm'}, value: '123.6', closest: () => ({dataset: {id: 'a'}})}}); assert.equal(ctx.media[0].bpm, 124);
  e.el('mlist').onchange({target: {dataset: {f: 'bpm'}, value: 'x', closest: () => ({dataset: {id: 'a'}})}}); assert.equal(ctx.media[0].bpm, 0);
  const r = v => e.el('vlist').onchange({target: {dataset: {f: 'kmh'}, value: v, closest: () => ({dataset: {id: 'v'}})}}); r('50'); assert.equal(ctx.media[1].kmh, 15); r('0'); assert.equal(ctx.media[1].kmh, 5); r('0.2'); assert.equal(ctx.media[1].kmh, 1);
  e.el('vlist').onchange({target: {dataset: {f: 'sync'}, checked: true, closest: () => ({dataset: {id: 'v'}})}}); assert.equal(ctx.media[1].sync, true);
  e.el('vlist').onchange({target: {dataset: {}, value: '1'}}); e.el('vlist').onchange({target: {dataset: {f: 'kmh'}, value: '7', closest: () => ({dataset: {id: 'zz'}})}}); assert.equal(ctx.media[1].kmh, 1); done();
});
test('suppression d\'un média : confirmation, parcours détachés, fichier effacé ; refus, inconnu', async () => {
  const e = await init(); await DB.put('a', new Blob(['x'])); ctx.media = [{id: 'a', type: 'audio', name: 'A', bpm: 1}, {id: 'y', type: 'yt', name: 'Y', yt: 'x'}]; ctx.progs = [{id: 'p', name: 'P', steps: [], video: 'y'}, {id: 'q', name: 'Q', steps: []}];
  const click = (el, id) => el.onclick({target: {closest: s => s === 'button[data-rm]' ? {dataset: {rm: id}} : null}});
  await click(e.el('mlist'), 'zz'); await e.el('mlist').onclick({target: {closest: () => null}}); assert.equal(ctx.media.length, 2);
  let p = click(e.el('mlist'), 'a'); await flush(); e.el('dlgno').onclick(); await p; assert.equal(ctx.media.length, 2);
  p = click(e.el('mlist'), 'a'); await flush(); e.el('dlgok').onclick(); await p; await flush(); assert.deepEqual(ctx.media.map(m => m.id), ['y']); assert.equal(e.idb.data.has('a'), false);
  p = click(e.el('vlist'), 'y'); await flush(); e.el('dlgok').onclick(); await p; assert.equal('video' in ctx.progs[0], false); assert.equal(ctx.media.length, 0);
  ctx.media = [{id: 'b', type: 'audio', name: 'B'}]; const del = DB.del; DB.del = () => Promise.reject(new Error('x')); p = click(e.el('mlist'), 'b'); await flush(); e.el('dlgok').onclick(); await p; await flush(); DB.del = del; assert.equal(ctx.media.length, 0); done();
});
test('choix de la musique : hors séance, en séance, en pause', async () => {
  const e = await init(); set.mtempo = false; assert.equal(e.el('mtempo').checked, false); e.el('mtempo').onchange({target: {checked: true}}); assert.equal(set.mtempo, true); set.mtempo = false;
  ctx.media = [{id: 'a', type: 'audio', name: 'A', bpm: 100}]; e.el('msel').onchange({target: {value: 'beat'}}); assert.equal(M.mode, 'beat'); assert.equal(set.music, 'beat'); assert.equal(M.playing, false);
  useProg(e); await begin(e); e.el('msel').onchange({target: {value: 'beat'}}); assert.equal(M.playing, true); run.paused = true; e.el('msel').onchange({target: {value: 'beat'}}); assert.equal(M.timer, null); M.stop(); done();
});
test('choix de la vidéo, volume, titre suivant', async () => {
  const e = await init(); ctx.media = [{id: 'v', type: 'video', name: 'V'}]; ctx.progs = []; set.prog = 'zz'; e.el('vsel').onchange({target: {value: 'v'}});
  const p = useProg(e); e.el('vsel').onchange({target: {value: 'v'}}); assert.equal(p.video, 'v'); e.el('vsel').onchange({target: {value: ''}}); assert.equal('video' in p, false);
  e.el('mvol').oninput({target: {value: '0.3'}}); assert.equal(M.vol, .3); assert.equal(set.mvol, .3); let n = 0; const sk = M.skip; M.skip = () => n++; e.el('mnext').onclick(); M.skip = sk; assert.equal(n, 1); done();
});
test('plein écran de la vidéo et de l\'appli', async () => {
  const e = await init(); const w = e.el('vwrap'); e.el('vfull').onclick(); assert.equal(w.classList.contains('theater'), false); Vd.cur = {id: 'v'}; e.el('vfull').onclick(); assert.equal(w.classList.contains('theater'), true); assert.deepEqual(e.doc.documentElement.calls.at(-1), ['fs']);
  e.doc.fullscreenElement = w; e.el('vfull').onclick(); assert.equal(w.classList.contains('theater'), false); e.doc.fullscreenElement = null; e.el('vfull').onclick(); e.doc.documentElement.requestFullscreen = undefined; e.doc.fullscreenElement = null; e.el('vfull').onclick();
  w.classList.add('theater'); e.doc.emit('fullscreenchange'); assert.equal(w.classList.contains('theater'), false); w.classList.add('theater'); e.doc.fullscreenElement = w; e.doc.emit('fullscreenchange'); assert.equal(w.classList.contains('theater'), true); Vd.cur = null; done();
});
test('plein écran de l\'appli : entrée avec verrouillage paysage, sortie, refus, absence de prise en charge', async () => {
  const e = await init(); await e.el('bfull').onclick(); assert.deepEqual(e.orient.locked, ['landscape']); e.doc.fullscreenElement = {}; await e.el('bfull').onclick();
  e.doc.fullscreenElement = null; e.doc.documentElement.requestFullscreen = () => Promise.reject(new Error('non')); await e.el('bfull').onclick(); assert.deepEqual(e.orient.locked, ['landscape']);
  e.doc.documentElement.requestFullscreen = undefined; bindMedia(); assert.equal(e.el('bfull').hidden, true); done();
});
test('plein écran : les infos s\'estompent après 4 s sans toucher, et reviennent au toucher', async () => {
  const e = await init(); const w = e.el('vwrap'); w.emit('pointerdown'); assert.equal(w.classList.contains('idle'), false); tick(3900); assert.equal(w.classList.contains('idle'), false); tick(200); assert.equal(w.classList.contains('idle'), true);
  w.emit('pointerdown'); assert.equal(w.classList.contains('idle'), false); tick(3000); w.emit('pointerdown'); tick(3000); assert.equal(w.classList.contains('idle'), false); tick(1100); assert.equal(w.classList.contains('idle'), true); done();
});
test('bouton « Son » : réactive le son de la vidéo', async () => {
  const e = await init(); e.el('vid').muted = true; e.el('vsnd').onclick(); assert.equal(e.el('vid').muted, false); done();
});
test('musiques de Treadtrek : une seule, puis toutes les autres ; échec réseau signalé ; déjà ajoutée ou en cours ignorée', async () => {
  const e = await init(); const got = []; globalThis.fetch = async u => { got.push(u); return u.endsWith('bot-rock.mp3') ? {ok: false, status: 404} : {ok: true, blob: async () => file('m')}; };
  const click = mx => e.el('msamples-lib').onclick({target: {closest: () => mx && {dataset: {mx}}}});
  await click(null); assert.equal(got.length, 0);
  await click('sluv.mp3'); assert.deepEqual(got, ['music/sluv.mp3']); assert.equal(ctx.media[0].lib, 'sluv.mp3'); assert.equal(ctx.media[0].name, 'Sluv'); assert.equal(typeof ctx.media[0].bpm, 'number');
  await click('sluv.mp3'); assert.equal(got.length, 1);
  busy.add('tav-light.mp3'); await click('*'); busy.clear(); const n = PL.lib.tracks.length; assert.equal(got.length, n - 1); assert.equal(ctx.media.length, n - 2);
  assert.ok(!ctx.media.some(m => m.lib === 'bot-rock.mp3')); assert.ok(busy.size === 0); assert.match(e.el('msamples-lib').innerHTML, /data-mx="bot-rock.mp3">Bot Rock/);
  await e.el('msamples-boom').onclick({target: {closest: () => ({dataset: {mx: 'ace.mp3'}})}}); assert.equal(got.at(-1), 'music/ace.mp3'); assert.equal(ctx.media.at(-1).name, 'Ace feat. Drw'); done();
});
test('♪ du lecteur : ouvre la liste de lecture ; précédent ; bouton pause', async () => {
  const e = await init(); e.el('mpanel').hidden = true; e.el('mmode').onclick(); assert.equal(e.el('mpanel').hidden, false); assert.deepEqual(e.el('mpx').calls.at(-1), ['focus']); assert.match(e.el('mpchips').innerHTML, /data-pm="boom"/);
  let p = 0; const pv = M.prev; M.prev = () => p++; e.el('mprev').onclick(); M.prev = pv; assert.equal(p, 1);
  let h = 0; const hd = M.hold; M.hold = () => h++; e.el('mplay').onclick(); M.hold = hd; assert.equal(h, 1); done();
});
