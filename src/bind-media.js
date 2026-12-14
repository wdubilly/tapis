// Actions de l'onglet Médias et du plein écran.
import { detectBpm } from './bpm.js';
import { ask } from './dialog.js';
import { ui } from './display.js';
import { $ } from './dom.js';
import { newId } from './format.js';
import { t } from './i18n.js';
import { log } from './log.js';
import { DB } from './mediadb.js';
import { busy, renderMedia } from './mediaview.js';
import { M } from './music.js';
import { PL } from './playlists.js';
import { bindPanel } from './musicpanel.js';
import { curProg, run } from './runstate.js';
import { ctx, saveMedia, saveProgs, saveSet, set } from './store.js';
import { Vd } from './video.js';
import { toKmh } from './units.js';
import { bindVmore, renderVmore } from './vlist.js';

// enregistre un morceau sur le téléphone puis analyse son tempo (lib : fichier d'une musique de Treadtrek)
async function addAudio(blob, name, lib) {
  const m = {id:newId(), type:'audio', name, bpm:null, ...lib && {lib}};
  try { await DB.put(m.id, blob); } catch (err) { log('Stockage impossible :', err.message); return; }
  ctx.media.push(m); saveMedia(); renderMedia();
  m.bpm = await detectBpm(blob); saveMedia(); renderMedia();
}
export function bindMedia() {
  $('maddf').onchange = async e => {
    navigator.storage?.persist?.();
    for (const f of [...e.target.files]) await addAudio(f, f.name.replace(/\.[^.]+$/, ''));
    e.target.value = '';
  };
  // playlists de Treadtrek : morceaux ajoutés un à un à « Mes musiques » (« * » = tous ceux de la playlist pas encore ajoutés)
  for (const [k, p] of Object.entries(PL)) $('msamples-' + k).onclick = async e => {
    const b = e.target.closest('button[data-mx]'); if (!b) return; navigator.storage?.persist?.();
    const todo = p.tracks.filter(([f]) => (b.dataset.mx === '*' || f === b.dataset.mx) && !busy.has(f) && !ctx.media.some(m => m.lib === f));
    todo.forEach(([f]) => busy.add(f)); renderMedia();
    for (const [f, n] of todo) {
      try { const r = await fetch('music/' + f); if (!r.ok) throw new Error(t('erreur {n}', {n: r.status})); await addAudio(await r.blob(), n, f); }
      catch (err) { log('Musique non téléchargée :', n, err.message); }
      busy.delete(f); renderMedia();
    }
  };
  $('vaddf').onchange = async e => {
    navigator.storage?.persist?.();
    const f = e.target.files[0]; if (!f) return;
    const m = {id:newId(), type:'video', name:f.name.replace(/\.[^.]+$/, ''), kmh:5, sync:false};
    try { await DB.put(m.id, f); ctx.media.push(m); saveMedia(); renderMedia(); } catch (err) { ask(t('La vidéo n\'a pas pu être enregistrée :') + ' ' + err.message, 'OK', null); }
    e.target.value = '';
  };
  $('ytadd').onclick = () => {
    const u = $('yturl').value.trim(), id = (u.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1] || (/^[\w-]{11}$/.test(u) ? u : '');
    if (!id) { ask(t('Lien YouTube non reconnu. Copie le lien de partage de la vidéo (youtu.be/… ou youtube.com/watch?v=…).'), 'OK', null); return; }
    ctx.media.push({id:newId(), type:'yt', yt:id, name:$('ytname').value.trim() || t('Vidéo YouTube'), kmh:Math.min(15, Math.max(1, toKmh(+$('ytkmh').value) || 5)), sync:$('ytsync').checked});
    saveMedia(); $('yturl').value = $('ytname').value = ''; renderMedia();
  };
  for (const el of [$('mlist'), $('vlist')]) {
    el.onchange = e => { const f = e.target.dataset.f; if (!f) return; const m = ctx.media.find(x => x.id === e.target.closest('.mrow').dataset.id); if (!m) return;
      m[f] = f === 'bpm' ? Math.round(+e.target.value) || 0 : f === 'sync' ? e.target.checked : Math.min(15, Math.max(1, toKmh(+e.target.value) || 5)); saveMedia(); };
    el.onclick = async e => { const b = e.target.closest('button[data-rm]'); if (!b) return; const m = ctx.media.find(x => x.id === b.dataset.rm);
      if (!m || !await ask('Supprimer « ' + m.name + ' » ?', 'Supprimer')) return;
      ctx.media = ctx.media.filter(x => x !== m); saveMedia(); if (m.type !== 'yt') DB.del(m.id).catch(() => {});
      for (const p of ctx.progs) if (p.video === m.id) delete p.video; saveProgs(); renderMedia(); };
  }
  const mode = v => { M.mode = v; set.music = v; saveSet(); $('msel').value = v; if (run.on) { M.prime(); M.start(); if (run.paused) M.pause(); } else M.bar(); };
  $('msel').onchange = e => mode(e.target.value);
  $('mtempo').checked = set.mtempo; $('mtempo').onchange = e => { set.mtempo = e.target.checked; saveSet(); M.update(); };   // tempo calé sur la cadence : seulement sur demande
  // ♪ du lecteur : liste de lecture (playlist, puis morceau)
  bindPanel(mode);
  $('mplay').onclick = () => { M.hold(); if (Vd.cur && !M.held && !Vd.music()) Vd.swap(); };   // relancer la musique pendant une vidéo : la musique prend le son
  $('vsel').onchange = e => { const p = curProg(); if (!p) return; if (e.target.value) p.video = e.target.value; else delete p.video; saveProgs(); renderVmore(p); Vd.load(p); ui(); };
  bindVmore(curProg, p => { renderVmore(p); Vd.load(p); ui(); });
  $('mvol').oninput = e => { M.vol = +e.target.value; set.mvol = M.vol; saveSet(); M.apply(); };
  $('mnext').onclick = () => M.skip(); $('mprev').onclick = () => M.prev();
  $('vsnd').onclick = () => Vd.unmute();
  $('vpp').onclick = () => Vd.playKey(); $('vrw').onclick = () => Vd.seek(-30); $('vff').onclick = () => Vd.seek(30); $('vsrc').onclick = () => Vd.swap(); $('vprev').onclick = () => Vd.next(-1); $('vnext').onclick = () => Vd.next(1); $('vid').onended = () => Vd.ended();
  $('vfull').onclick = () => Vd.theater(!$('vwrap').classList.contains('theater'));
  // en plein écran, les infos s'estompent après 4 s sans toucher l'écran
  let idle; $('vwrap').addEventListener('pointerdown', () => { const w = $('vwrap'); w.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => w.classList.add('idle'), 4000); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('vwrap').classList.remove('theater'); });
  // plein écran de toute l'appli + verrouillage en paysage (Android ; sur iPhone, tourner le téléphone suffit)
  if (!document.documentElement.requestFullscreen) $('bfull').hidden = true;
  $('bfull').onclick = async () => {
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    try { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape'); } catch {}
  };
}
