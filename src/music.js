// Musique : morceaux de Treadtrek (par défaut), rythme intégré ou morceaux de l'utilisateur, calés sur la cadence.
import { $, PAUSE } from './dom.js';
import { stepLen } from './energy.js';
import { L, t } from './i18n.js';
import { live } from './live.js';
import { log } from './log.js';
import { DB } from './mediadb.js';
import { curProg, run } from './runstate.js';
import { ctx, set } from './store.js';

// musiques de Treadtrek (dossier music/) : fichier, titre, durée, tempo (calculé par detectBpm, comme pour « Mes musiques »)
export const LIB = [['sluv.mp3', 'Sluv', '7:38', 104], ['this-is-not-live.mp3', 'This Is Not Live', '1:55', 100], ['bot-rock.mp3', 'Bot Rock', '3:16', 130],
  ['wilydoob-it-1.mp3', 'Wilydoob It, partie 1', '2:59', 106], ['wilydoob-it-2.mp3', 'Wilydoob It, partie 2', '3:36', 108], ['i-say-good.mp3', 'I Say Good', '3:49', 126],
  ['is-soloves.mp3', 'ISSoloves', '4:08', 84], ['tav-light.mp3', 'Tav Light', '3:37', 120], ['was-summer.mp3', 'Was Summer', '5:15', 120],
  ['4-tweetsa.mp3', '4 Tweetsa', '4:47', 157], ['like-crooking.mp3', 'Like Crooking', '4:50', 120], ['image-piano.mp3', 'Image Piano', '10:28', 120]];
// morceaux du mode choisi : « lib » lus directement depuis le site (rien à télécharger d'avance), « mine » depuis le téléphone
const tracks = mode => mode === 'lib' ? LIB.map(([f, name, , bpm]) => ({id:'lib:' + f, name, bpm, url:'music/' + f})) : ctx.media.filter(m => m.type === 'audio');
const songs = mode => mode === 'lib' || mode === 'mine';
// cadence de pas actuelle (pas/min), ou prévue si la séance n'est pas lancée
export const cadence = () => { const sp = run.on && !run.paused ? (live.speed > .5 ? live.speed : run.s) : (run.s || curProg()?.steps[0]?.s || 4.5);
  return sp / 3.6 / stepLen(sp) * 60; };
export const M = {
  ctx:null, gain:null, src:null, aud:new Audio(), vol:.7, ducked:false, mode:'off', playing:false, held:false,   // held : musique mise en pause par l'utilisateur, séance en cours
  list:[], idx:0, url:null, cur:null, timer:null, next:0, beat:0,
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
  resume() { if (!this.playing || this.held) return; if (this.mode === 'beat') this.beatStart(); else if (!this.cur) this.playMine(true); else this.aud.play().catch(() => {}); },
  // bouton pause / lecture du lecteur : ne touche pas à la séance
  hold() { this.held = !this.held; if (this.held) this.pause(); else if (!run.paused) this.resume(); this.bar(); },
  stop() { this.playing = false; this.aud.pause(); clearInterval(this.timer); this.timer = null; this.bar(); },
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
    if (fresh || !this.list.length) { this.list = ts.map(m => m.id).sort(() => Math.random() - .5); this.idx = 0; }
    const m = ts.find(x => x.id === this.list[this.idx % this.list.length]);
    let src = m?.url;
    if (!src) { const blob = m && await DB.get(m.id); if (!blob) { log('Musique introuvable :', m?.name); return; }
      if (this.url) URL.revokeObjectURL(this.url); src = this.url = URL.createObjectURL(blob); }
    this.cur = m;
    const a = this.aud; a.src = src; a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = true;
    this.update();
    if (this.playing && !run.paused && !this.held) a.play().catch(e => log('Musique :', e.message));
  },
  skip() { if (songs(this.mode) && this.playing) { this.idx++; this.playMine(false); } },
  rate() { const bpm = this.cur?.bpm; if (!bpm || !set.mtempo) return 1; const c = cadence();
    // on cale le morceau sur la cadence, ou sur sa moitié / son double, en choisissant le facteur le plus proche de 1
    const best = [.5, 1, 2].map(k => c / (bpm * k)).reduce((a, r) => Math.abs(Math.log(r)) < Math.abs(Math.log(a)) ? r : a);
    return Math.min(1.25, Math.max(.8, best)); },
  update() { if (songs(this.mode) && this.playing) { const r = this.rate(); if (Math.abs(this.aud.playbackRate - r) > .01) this.aud.playbackRate = r; } this.barTick(); },
  // lecteur toujours visible (aussi en plein écran) : ♪ change de musique ; pause et volume seulement s'il y en a une
  bar() { const off = this.mode === 'off'; $('mnext').hidden = !songs(this.mode); $('mplay').hidden = $('mvol').hidden = off; $('mvol').value = this.vol;
    $('mplay').innerHTML = this.held ? '▶' : PAUSE; $('mplay').setAttribute('aria-label', t(this.held ? 'Reprendre la musique' : 'Mettre la musique en pause')); this.barTick(); },
  barTick() { if (this.mode === 'off') { $('mnow').textContent = t('Pas de musique · touche ♪ pour en choisir'); return; } const c = t('{n} pas/min', {n: Math.round(cadence())});
    $('mnow').textContent = (this.mode === 'beat' ? '♪ ' + t('Rythme intégré') + ' · ' + c
      : this.mode === 'lib' && this.aud.error ? '♪ ' + t('Musiques de Treadtrek') + ' · ' + t('pas de réseau')
      : this.cur && this.playing ? '♪ ' + this.cur.name + ' · ' + (!set.mtempo ? this.cur.bpm ? this.cur.bpm + ' BPM' : c : this.cur.bpm ? this.cur.bpm + ' BPM ×' + this.aud.playbackRate.toLocaleString(L.loc, {minimumFractionDigits:2, maximumFractionDigits:2}) + ' → ' + c : t('tempo inconnu'))
      : '♪ ' + (this.mode === 'lib' ? t('Musiques de Treadtrek') : t('Mes musiques')) + ' · ' + c) + (this.held ? ' · ' + t('en pause') : ''); },
};
// musique jamais choisie : musiques de Treadtrek
export const initMusic = () => { M.vol = set.mvol ?? .7; M.mode = set.music || 'lib'; M.aud.onended = () => M.skip(); };
