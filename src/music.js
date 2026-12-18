// Musique : playlists de Treadtrek (Trip hop par défaut, Boom bap), rythme intégré ou « Mes musiques » de l'utilisateur.
import { $, PAUSE } from './dom.js';
import { stepLen } from './energy.js';
import { L, t } from './i18n.js';
import { live } from './live.js';
import { log } from './log.js';
import { PL } from './playlists.js';
import { paced } from './pace.js';
import { DB } from './mediadb.js';
import { curProg, run } from './runstate.js';
import { ctx, set } from './store.js';
import { flash } from './flash.js';

// morceaux du mode choisi : playlist de Treadtrek lue depuis le site (rien à télécharger d'avance), « mine » depuis le téléphone
const lib = k => PL[k].tracks.map(([f, name, d, bpm]) => ({id:'lib:' + f, name, d, bpm, url:'music/' + f})), mine = () => ctx.media.filter(m => m.type === 'audio');
// « mix » (aléatoire) : toutes les playlists et mes musiques (sans les morceaux de Treadtrek déjà dans les playlists)
// « my » (Ma playlist) : les morceaux choisis par l'utilisateur, dans son ordre (set.myList, myplaylist.js) ; ceux qui n'existent plus sont sautés
const all = () => [...Object.keys(PL).flatMap(lib), ...mine()];
const my = () => { const a = all(); return set.myList.map(id => a.find(m => m.id === id)).filter(Boolean); };
export const tracks = mode => PL[mode] ? lib(mode) : mode === 'mix' ? [...Object.keys(PL).flatMap(lib), ...mine().filter(m => !m.lib)] : mode === 'my' ? my() : mine();
export const songs = mode => !!PL[mode] || mode === 'mine' || mode === 'mix' || mode === 'my';
const plName = mode => PL[mode]?.name || (mode === 'mix' ? t('Aléatoire') : mode === 'my' ? t('Ma playlist') : t('Mes musiques'));
// cadence de pas actuelle (pas/min), ou prévue si la séance n'est pas lancée
export const cadence = () => { const sp = run.on && !run.paused ? (live.speed > .5 ? live.speed : run.s) : (run.s || paced(curProg())?.steps[0]?.s || 4.5);
  return sp / 3.6 / stepLen(sp) * 60; };
export const M = {
  ctx:null, gain:null, src:null, aud:new Audio(), vol:.7, ducked:false, mode:'off', playing:false, held:false,   // held : musique mise en pause par l'utilisateur, séance en cours
  list:[], idx:0, url:null, cur:null, want:null, timer:null, next:0, beat:0,   // want : morceau choisi avant le départ, joué en premier
  prime() { try {
    this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume();
    if (!this.gain) { this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); }
    if (!this.src) { this.src = this.ctx.createMediaElementSource(this.aud); this.src.connect(this.gain); }
    this.apply(); } catch (e) { log('Audio :', e.message); } },
  apply() { if (this.gain) this.gain.gain.setTargetAtTime(this.vol * (this.ducked ? .3 : 1), this.ctx.currentTime, this.ducked ? .08 : .35); },
  duck(on) { this.ducked = on; this.apply(); },
  start() { this.stop(); if (this.mode === 'off') return; this.prime(); this.playing = true;
    if (this.held) { this.cur = null; this.bar(); return; }
    if (this.mode === 'beat') this.beatStart(); else this.playMine(true); this.bar(); },
  pause() { if (!this.playing) return; this.aud.pause(); clearInterval(this.timer); this.timer = null; },
  // reprise par un geste de l'utilisateur : le son peut repartir (prime réveille le son du navigateur)
  resume() { if (!this.playing || this.held) return; this.prime(); if (this.mode === 'beat') this.beatStart(); else if (!this.cur) this.playMine(true); else this.aud.play().catch(() => {}); },
  // bouton pause / lecture du lecteur : ne touche pas à la séance
  // musique censée jouer mais muette (bloquée par le navigateur faute de geste récent) : un appui la relance
  hold() { this.prime();
    if (!this.held && this.playing && this.cur && this.mode !== 'beat' && this.aud.paused && !run.paused) { this.aud.play().catch(() => {}); this.bar(); return; }
    this.held = !this.held; if (this.held) this.pause(); else if (!run.paused) this.resume(); this.bar(); },
  // fin de séance : le son baisse doucement, puis s'arrête (un nouveau départ pendant ce temps annule l'arrêt : start appelle stop)
  fadeOut(ms = 2500) { if (!this.playing || !this.gain) { this.stop(); return; }
    const token = this.fading = {}; this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, ms / 3000);
    setTimeout(() => { if (this.fading === token) { this.stop(); this.apply(); } }, ms); },
  stop() { this.fading = null; this.playing = false; this.aud.pause(); clearInterval(this.timer); this.timer = null; this.bar(); },
  // rythme intégré : un temps = un pas
  beatStart() { clearInterval(this.timer); this.next = this.ctx.currentTime + .1; this.timer = setInterval(() => this.sched(), 50); },
  sched() { const spb = 60 / cadence(); while (this.next < this.ctx.currentTime + .25) { this.note(this.next, this.beat, spb); this.next += spb; this.beat++; } },
  noise() { const c = this.ctx; if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate * .2, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(); s.buffer = this.nb; return s; },
  note(t, b, spb) {
    const c = this.ctx, env = (node, a, dur, at = t) => { const e = c.createGain(); e.gain.setValueAtTime(a, at); e.gain.exponentialRampToValueAtTime(.001, at + dur); node.connect(e).connect(this.gain); };
    if (b % 2 === 0) { const o = c.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); env(o, .9, .25); o.start(t); o.stop(t + .3); }
    else { const n = this.noise(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; n.connect(f); env(f, .3, .12); n.start(t); n.stop(t + .15); }
    { const h = t + spb / 2, n = this.noise(), f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; n.connect(f); env(f, .1, .04, h); n.start(h); n.stop(h + .05); }
    const root = [55, 43.65, 65.41, 49][Math.floor(b / 8) % 4], o = c.createOscillator(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = b % 4 === 3 ? root * 1.5 : root; f.type = 'lowpass'; f.frequency.value = 400; o.connect(f); env(f, .25, spb * .8); o.start(t); o.stop(t + spb);
    if (b % 2 === 0) { const a = c.createOscillator(); a.type = 'triangle'; a.frequency.value = root * 4 * [1, 1.2, 1.5, 2][(b / 2) % 4]; env(a, .06, spb * 1.5); a.start(t); a.stop(t + spb * 1.6); }
  },
  // morceaux : vitesse normale ; tempo ajusté à la cadence (×0,8 à ×1,25, hauteur conservée) seulement si on l'a choisi (Médias)
  async playMine(fresh) {
    const ts = tracks(this.mode); if (!ts.length) return;
    if (fresh || !this.list.length) { this.list = ts.map(m => m.id); if (this.mode !== 'my') this.list.sort(() => Math.random() - .5); this.idx = 0;   // Ma playlist : dans son ordre
      if (this.list.includes(this.want)) this.list = [this.want, ...this.list.filter(x => x !== this.want)]; this.want = null; }
    const m = ts.find(x => x.id === this.list[this.idx % this.list.length]);
    let src = m?.url;
    if (!src) { const blob = m && await DB.get(m.id); if (!blob) { log('Musique introuvable :', m?.name); return; }
      if (this.url) URL.revokeObjectURL(this.url); src = this.url = URL.createObjectURL(blob); }
    this.cur = m; this.onchange?.(); flash($('mbar'));   // plein écran : le titre s'affiche quelques secondes   // liste de lecture ouverte : morceau en cours mis en avant
    const a = this.aud; a.src = src; a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = true;
    this.update();
    if (this.playing && !run.paused && !this.held) a.play().catch(e => log('Musique :', e.message));
  },
  skip() { if (songs(this.mode) && this.playing) { this.idx++; this.playMine(false); } },
  prev() { const n = this.list.length; if (songs(this.mode) && this.playing && n) { this.idx = (this.idx % n + n - 1) % n; this.playMine(false); } },
  // morceau choisi dans la liste : joué tout de suite pendant la séance (même mis en pause), sinon en premier au départ
  pick(id) { if (!songs(this.mode)) return;
    if (!this.playing) { this.want = id; this.list = []; return; }
    const i = this.list.indexOf(id); if (i < 0) return; this.idx = i; this.held = false; this.playMine(false); this.bar(); },
  rate() { const bpm = this.cur?.bpm; if (!bpm || !set.mtempo) return 1; const c = cadence();
    // on cale le morceau sur la cadence, ou sur sa moitié / son double, en choisissant le facteur le plus proche de 1
    const best = [.5, 1, 2].map(k => c / (bpm * k)).reduce((a, r) => Math.abs(Math.log(r)) < Math.abs(Math.log(a)) ? r : a);
    return Math.min(1.25, Math.max(.8, best)); },
  update() { if (songs(this.mode) && this.playing) { const r = this.rate(); if (Math.abs(this.aud.playbackRate - r) > .01) this.aud.playbackRate = r; } this.barTick(); },
  // lecteur toujours visible (aussi en plein écran) : ♪ change de musique ; pause et volume seulement s'il y en a une
  bar() { const off = this.mode === 'off'; $('mbar').onpointerdown = () => flash($('mbar'));   /* plein écran : un appui déplie la pastille */ $('mprev').hidden = $('mnext').hidden = !songs(this.mode); $('mplay').hidden = $('mvol').hidden = off; $('mvol').value = this.vol;
    $('mplay').innerHTML = this.held ? '▶' : PAUSE; $('mplay').setAttribute('aria-label', t(this.held ? 'Reprendre la musique' : 'Mettre la musique en pause')); this.barTick(); },
  barTick() { if (this.mode === 'off') { $('mnow').textContent = t('Pas de musique · touche ♪ pour en choisir'); return; } const c = t('{n} pas/min', {n: Math.round(cadence())});
    $('mnow').textContent = (this.mode === 'beat' ? '♪ ' + t('Rythme intégré') + ' · ' + c
      : this.cur?.url && this.aud.error ? '♪ ' + plName(this.mode) + ' · ' + t('pas de réseau')
      : this.cur && this.playing ? '♪ ' + this.cur.name + ' · ' + (!set.mtempo ? this.cur.bpm ? this.cur.bpm + ' BPM' : c : this.cur.bpm ? this.cur.bpm + ' BPM ×' + this.aud.playbackRate.toLocaleString(L.loc, {minimumFractionDigits:2, maximumFractionDigits:2}) + ' → ' + c : t('tempo inconnu'))
      : '♪ ' + plName(this.mode) + ' · ' + c) + (this.held ? ' · ' + t('en pause') : ''); },
};
// musique jamais choisie : playlist Trip hop
// Aléatoire par défaut, tant que l'utilisateur n'a pas choisi sa playlist (son choix, lui, est gardé).
export const initMusic = () => { M.vol = set.mvol ?? .7; M.mode = set.music || 'mix'; M.aud.onended = () => M.skip(); };
