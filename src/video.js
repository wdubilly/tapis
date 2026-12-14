// Vidéo de parcours : fichier ou YouTube, lue à la vitesse du tapis. Même cadre, mêmes commandes pour la carte du parcours.
import { segs } from './display.js';
import { $ } from './dom.js';
import { esc, fmt, n0, n1, nf } from './format.js';
import { L, t as tr } from './i18n.js';   // t est déjà le temps écoulé dans hud()
import { dU, dst, sU, spd } from './units.js';
import { heart, live } from './live.js';
import { Ct } from './cityview.js';
import { Mp } from './mapview.js';
import { DB } from './mediadb.js';
import { run, stepEnd } from './runstate.js';
import { ctx, load, save } from './store.js';
import { flash } from './flash.js';
/** Plein écran épuré : toutes les mesures après un appui, le coach en bulle, pendant ce temps (ms). */
export const ALL_MS = 8000, SAY_MS = 6000;

export const Vd = {
  cur:null, yt:null, url:null, level:1, goal:1, fade:null, saved:0,
  load(p) {
    const m = ctx.media.find(x => x.id === p?.video) || null;
    Mp.load(m ? null : p); Ct.load(m ? null : p);   // pas de vidéo mais un tracé ou une ville : carte ou ville 3D à la place de l'illustration
    $('vwrap').hidden = !m && !Mp.p && !Ct.p; $('scnWrap').hidden = !$('vwrap').hidden;
    if (m === this.cur) return;
    this.cur = m; this.saved = 0; $('vmsg').hidden = true;
    $('vid').hidden = m?.type !== 'video'; $('ytbox').hidden = m?.type !== 'yt';
    $('vid').pause(); this.yt?.pauseVideo?.();
    if (!m) return;
    if (m.type === 'video') DB.get(m.id).then(b => { if (!b) return this.msg(tr('Fichier vidéo introuvable.')); if (this.cur !== m) return;
      if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(b); $('vid').src = this.url; });
    else this.loadYt(m.yt);
  },
  loadYt(id) {
    if (this.yt?.cueVideoById) { this.yt.cueVideoById(id); return; }
    window.onYouTubeIframeAPIReady = () => {
      this.yt = new YT.Player('ytp', {host:'https://www.youtube-nocookie.com', videoId:this.cur?.yt || id, playerVars:{playsinline:1, controls:0, rel:0, mute:1, disablekb:1, iv_load_policy:3},
        events:{onReady: () => { if (run.on) { this.unmute(); this.resume(); } this.sync(); },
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
    const sp = live.speed ?? (run.on && !run.paused ? run.s : 0), go = run.on && !run.paused && sp > .5;
    if (Math.abs(this.pos() - this.saved) >= 5) this.save();
    let r = m.sync ? Math.min(2, Math.max(.25, sp / (m.kmh || 5))) : 1;
    if (m.type === 'video') { const v = $('vid');
      if (go) { if (Math.abs(v.playbackRate - r) > .02) v.playbackRate = r; if (v.paused) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); } else if (!v.paused) v.pause(); }
    else if (this.yt?.getPlayerState) { const st = this.yt.getPlayerState();
      if (go) { const rates = this.yt.getAvailablePlaybackRates?.() || [1]; r = rates.reduce((a, b) => Math.abs(b - r) < Math.abs(a - r) ? b : a, 1);
        if (this.yt.getPlaybackRate() !== r) this.yt.setPlaybackRate(r);
        if (st === 0) this.yt.seekTo(0, true); else if (st !== 1 && st !== 3) this.yt.playVideo(); }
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
  // `km` : la distance parcourue (celle du tapis si FTMS la donne), comme l'écran Séance.
  hud(p, t, tot, k, km = 0) {
    if (!this.cur && !Mp.p && !Ct.p) return;
    $('vsnd').hidden = !(run.on && this.cur && this.muted());
    const sp = live.speed ?? (run.on ? run.s : 0), inc = live.incline ?? (run.on ? run.i : 0), hb = heart(), st = run.on ? p.steps[k] : null;
    const hud = $('hud'); hud.onclick = () => flash(hud, ALL_MS, 'all');   // plein écran : un appui montre toutes les mesures
    if (st?.say && st.say !== this.said) flash(hud, SAY_MS, 'said');   // le coach, en bulle quelques secondes (il est aussi dit)
    this.said = st?.say;
    hud.innerHTML = (st ? '<div class="x"><b>' + fmt(stepEnd(p, k) - t) + '</b><span>' + tr('étape {k}/{n}', {k: k + 1, n: p.steps.length}) + '</span></div>' : '') +
      '<div><b>' + fmt(tot - t) + '</b><span>' + tr('restant') + '</span></div><div><b>' + n1(spd(sp)) + '</b><span>' + sU() + '</span></div><div><b>' + n0(inc) + ' %</b><span>' + tr('pente') + '</span></div>' +
      (hb ? '<div><b>' + hb.v + '</b><span>♥ bpm</span></div>' : '') +
      // en plein écran seulement (classe f) : le petit lecteur garde l'essentiel, l'écran Séance montre le reste en dessous
      '<div class="f"><b>' + dst(km).toLocaleString(L.loc, {minimumFractionDigits: 2, maximumFractionDigits: 2}) + '</b><span>' + dU() + '</span></div>' +
      '<div class="f x"><b>' + Math.round(run.climb) + ' m</b><span>' + tr('dénivelé') + '</span></div><div class="f x"><b>' + Math.round(run.kcal) + '</b><span>kcal</span></div>' +
      '<div class="x"><b>' + nf(run.steps || 0) + '</b><span>' + tr('pas') + '</span></div>' +
      (st?.say ? '<div class="say">' + esc(st.say) + '</div>' : '') +
      '<div class="bar">' + segs(p, t, false) + '</div>';
  },
};
