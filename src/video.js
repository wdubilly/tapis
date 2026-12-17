// Vidéo de parcours : fichier ou YouTube, lue à la vitesse du tapis. Même cadre, mêmes commandes pour la carte du parcours.
import { segs } from './display.js';
import { $, PAUSE } from './dom.js';
import { esc, fmt, n0, n1, nf } from './format.js';
import { L, t as tr } from './i18n.js';   // t est déjà le temps écoulé dans hud()
import { dU, dst, sU, spd } from './units.js';
import { heart, live } from './live.js';
import { inclineOf } from './adopt.js';
import { Ct } from './cityview.js';
import { Mp } from './mapview.js';
import { DB } from './mediadb.js';
import { leftSec, remainSec } from './route-pace.js';
import { run, stepEnd } from './runstate.js';
import { ctx, load, save, set } from './store.js';
import { gauge, hrTop } from './gauge.js';
import { metric, shown } from './hudopts.js';
import { flash } from './flash.js';
import { M } from './music.js';
import { vlist } from './vlist.js';
/** Plein écran épuré : toutes les mesures après un appui, le coach en bulle, pendant ce temps (ms). */
export const ALL_MS = 8000, SAY_MS = 6000;

export const Vd = {
  cur:null, yt:null, url:null, level:1, goal:1, fade:null, saved:0,
  // held : vidéo mise en pause (bouton ⏯) ; over : vidéo finie (pas de boucle) ; free : lue hors séance (après la fin, ou ▶) ; snd : son de la vidéo ou musique ; hush : musique tue par la vidéo
  held:false, over:false, free:false, snd:'video', hush:false, list:[], idx:0,   // list : les vidéos du parcours (vlist.js), idx : celle en cours
  load(p) {
    const list = vlist(p), keep = !!this.cur && list[this.idx] === this.cur.id; this.list = list; if (!keep) this.idx = 0;
    const m = keep ? this.cur : ctx.media.find(x => x.id === list[0]) || null;
    Mp.load(m ? null : p); Ct.load(m ? null : p);   // pas de vidéo mais un tracé ou une ville : carte ou ville 3D à la place de l'illustration
    $('vwrap').hidden = !m && !Mp.p && !Ct.p; $('scnWrap').hidden = !$('vwrap').hidden;
    if (m === this.cur) { this.bar(); return; }
    this.show(m);
  },
  show(m) {
    this.cur = m; this.saved = 0; $('vmsg').hidden = true; Object.assign(this, {held:false, over:false, free:false, snd:load('tapis.vsnd', 'video')}); this.bar();
    $('vid').hidden = m?.type !== 'video'; $('ytbox').hidden = m?.type !== 'yt';
    $('vid').pause(); this.yt?.pauseVideo?.();
    if (!m) return;
    if (m.type === 'video') DB.get(m.id).then(b => { if (!b) return this.msg(tr('Fichier vidéo introuvable.')); if (this.cur !== m) return;
      if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(b); $('vid').src = this.url; this.sync(); });
    else this.loadYt(m.yt);
  },
  loadYt(id) {
    if (this.yt?.cueVideoById) { this.yt.cueVideoById(id); return; }
    window.onYouTubeIframeAPIReady = () => {
      this.yt = new YT.Player('ytp', {host:'https://www.youtube-nocookie.com', videoId:this.cur?.yt || id, playerVars:{playsinline:1, controls:0, rel:0, mute:1, disablekb:1, iv_load_policy:3},
        events:{onReady: () => { if (run.on) { this.sound(); this.resume(); } this.sync(); }, onStateChange: e => { if (e.data === 0) this.ended(); },
                onError:() => this.msg(tr('Cette vidéo YouTube ne peut pas être lue ici : son auteur interdit la lecture intégrée. Essaie-en une autre.'))}});
    };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => this.msg(tr('Impossible de charger YouTube. Vérifie la connexion internet.')); document.head.append(s);
    }
  },
  msg(t) { $('vmsg').textContent = t; $('vmsg').hidden = false; },
  // Position mémorisée par vidéo : au redémarrage on reprend là où on s'était arrêté (documentaire, match…).
  pos() { return this.cur.type === 'video' ? $('vid').currentTime : this.yt?.getCurrentTime?.() || 0; },
  save() { if (!this.cur) return; const t = this.pos(); if (t < 1) return; this.saved = t; save('tapis.vpos.v1', {...load('tapis.vpos.v1', {}), [this.cur.id]: t}); },
  at() { return this.cur ? load('tapis.vpos.v1', {})[this.cur.id] || 0 : 0; },
  forget() { if (!this.cur) return; this.saved = 0; const o = load('tapis.vpos.v1', {}); delete o[this.cur.id]; save('tapis.vpos.v1', o); },
  resume() {
    if (!this.cur) return; const t = this.at();
    if (this.cur.type === 'video') $('vid').currentTime = t; else this.yt?.seekTo?.(t, true);
  },
  // la vidéo défile à la vitesse du tapis (vitesse de lecture = vitesse du tapis / vitesse filmée), uniquement si l'option « Suivre la vitesse du tapis » du média est cochée (sinon lecture normale)
  sync() {
    const m = this.cur; if (!m) return;
    const sp = live.speed ?? (run.on && !run.paused ? run.s : 0), go = this.go();
    if (Math.abs(this.pos() - this.saved) >= 5) this.save();
    let r = m.sync && run.on ? Math.min(2, Math.max(.25, sp / (m.kmh || 5))) : 1;
    if (m.type === 'video') { const v = $('vid');
      if (go) { if (Math.abs(v.playbackRate - r) > .02) v.playbackRate = r; if (v.paused) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); } else if (!v.paused) v.pause(); }
    else if (this.yt?.getPlayerState) { const st = this.yt.getPlayerState();
      if (go) { const rates = this.yt.getAvailablePlaybackRates?.() || [1]; r = rates.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a, 1);
        if (this.yt.getPlaybackRate() !== r) this.yt.setPlaybackRate(r);
        if (st !== 0 && st !== 1 && st !== 3) this.yt.playVideo(); }
      else if (st === 1) this.yt.pauseVideo(); }
  },
  // Mode plein écran : la vidéo (ou la carte) prend tout l'écran, les infos et commandes se superposent.
  // C'est la page entière qui passe en plein écran : le lecteur de musique et sa liste restent visibles par-dessus.
  theater(on) {
    const w = $('vwrap'); if (on && !this.cur && !Mp.p && !Ct.p) return;
    w.classList.toggle('theater', on); w.classList.remove('idle');
    if (on) { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  },
  // Baisse le son de la vidéo pendant que le coach parle : descente rapide, remontée douce.
  duck(on) {
    this.goal = on ? .25 : 1; if (this.fade) return;
    this.fade = setInterval(() => {
      const d = this.goal - this.level; this.level = Math.abs(d) < .02 ? this.goal : this.level + d * (d < 0 ? .5 : .12);
      $('vid').volume = this.level; this.yt?.setVolume?.(Math.round(this.level * 100));
      if (this.level === this.goal) { clearInterval(this.fade); this.fade = null; }
    }, 40);
  },
  // Le navigateur n'autorise le son qu'après un geste : appelé au démarrage, à la reprise ou par le bouton « Son ».
  unmute() { $('vid').muted = false; this.yt?.unMute?.(); this.yt?.setVolume?.(Math.round(this.level * 100)); },
  muted() { return this.cur.type === 'yt' ? !!this.yt?.isMuted?.() : $('vid').muted; },
  // lecture : pendant la séance si le tapis avance, ou librement (après la séance, ou ▶ avant), sauf pause ou vidéo finie
  go() { const sp = live.speed ?? (run.on && !run.paused ? run.s : 0); return !this.held && !this.over && (this.free || run.on && !run.paused && sp > .5); },
  // le son : celui de la vidéo ou la musique de l'appli, jamais les deux (bouton 🎬/🎵, choix gardé)
  music() { return this.snd === 'music' && M.mode !== 'off'; },
  sound() {
    const hush = !!this.cur && !this.music() && M.mode !== 'off';
    if (hush !== this.hush) { this.hush = M.held = hush; if (hush) M.pause(); else if (run.on && !run.paused) M.resume(); }
    if (this.cur) { if (this.music()) { $('vid').muted = true; this.yt?.mute?.(); } else this.unmute(); }
    M.bar(); this.bar();
  },
  swap() { this.snd = this.music() ? 'video' : 'music'; save('tapis.vsnd', this.snd); this.sound(); },
  begin() { this.free = this.held = false; this.sound(); },
  // fin de séance : la vidéo en cours continue, à vitesse normale et avec son son (la musique s'arrête)
  finish() { this.save(); this.free = !!this.cur && !this.held && !this.over && this.pos() > 0; if (this.free) this.unmute(); this.sync(); this.bar(); },
  // vidéo finie : elle ne recommence pas, la musique prend le relais
  // vidéo précédente ou suivante de la liste (la même vidéo deux fois de suite : elle repart du début) ; false s'il n'y en a pas
  next(d) {
    const m = ctx.media.find(x => x.id === this.list[this.idx + d]); if (!m) return false;
    this.idx += d; if (m === this.cur) { this.seek(-this.pos()); return true; }
    const free = this.free; this.show(m); this.free = free; this.sync(); this.bar(); return true;
  },
  ended() { this.over = true; this.forget(); if (this.next(1)) return; if (!this.music() && M.mode !== 'off') { this.snd = 'music'; this.sound(); } this.bar(); },
  playKey() { if (this.go()) this.held = true; else { this.held = this.over = false; if (!run.on) { this.free = true; this.unmute(); } } this.sync(); this.bar(); },
  seek(d) { if (!this.cur) return; const t = Math.max(0, this.pos() + d); if (this.cur.type === 'video') $('vid').currentTime = t; else this.yt?.seekTo?.(t, true); this.over = false; this.sync(); this.bar(); },
  bar() { $('vbar').hidden = !this.cur; if (!this.cur) return; $('vpp').innerHTML = this.over ? '↻' : this.go() ? PAUSE : '▶';
    for (const [id, off] of [['vprev', this.idx < 1], ['vnext', this.idx >= this.list.length - 1]]) { $(id).hidden = this.list.length < 2; $(id).disabled = off; } const s = $('vsrc'); s.hidden = M.mode === 'off'; s.textContent = this.music() ? '🎵' : '🎬'; },
  // `km` : la distance parcourue (celle du tapis si FTMS la donne), comme l'écran Séance.
  hud(p, t, tot, k, km = 0) {
    if (!this.cur && !Mp.p && !Ct.p) return;
    $('vsnd').hidden = !(run.on && this.cur && !this.music() && this.muted()); this.bar();
    const sp = live.speed ?? (run.on ? run.s : 0), inc = run.on ? inclineOf() : live.incline ?? 0, hb = heart(), st = run.on ? p.steps[k] : null;
    const hud = $('hud'); hud.onclick = () => flash(hud, ALL_MS, 'all');   // plein écran : un appui montre toutes les mesures
    if (st?.say && st.say !== this.said) flash(hud, SAY_MS, 'said');   // le coach, en bulle quelques secondes (il est aussi dit)
    this.said = st?.say;
    hud.innerHTML = (st ? metric('etape', fmt(leftSec(p, t, stepEnd(p, k), sp)), tr('étape {k}/{n}', {k: k + 1, n: p.steps.length})) : '') +
      metric('restant', fmt(remainSec(p, t, sp)), tr('restant')) + (set.hudGauge ? gauge('vitesse', sp, 0, set.smax, n1(spd(sp)), sU()) + gauge('pente', inc, 0, set.imax, n0(inc) + ' %', tr('pente')) +
        (hb ? gauge('coeur', hb.v, 50, hrTop(), hb.v, '♥ bpm') : '') :
        metric('vitesse', n1(spd(sp)), sU()) + metric('pente', n0(inc) + ' %', tr('pente')) + (hb ? metric('coeur', hb.v, '♥ bpm') : '')) +
      metric('distance', dst(km).toLocaleString(L.loc, {minimumFractionDigits: 2, maximumFractionDigits: 2}), dU()) +
      metric('denivele', Math.round(run.climb) + ' m', tr('dénivelé')) + metric('kcal', Math.round(run.kcal), 'kcal') + metric('pas', nf(run.steps || 0), tr('pas')) +
      (st?.say && shown('coach') ? '<div class="say">' + esc(st.say) + '</div>' : '') +
      (shown('barre') ? '<div class="bar">' + segs(p, t, false) + '</div>' : '');
  },
};
