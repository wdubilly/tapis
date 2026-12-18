// Onglet Médias : listes de musiques et de vidéos.
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { M } from './music.js';
import { PL } from './playlists.js';
import { curProg } from './runstate.js';
import { ctx, set } from './store.js';
import { Vd } from './video.js';
import { inSpd, sU } from './units.js';
import { renderVmore } from './vlist.js';

export const busy = new Set();
const has = f => ctx.media.some(m => m.lib === f);
function renderLib() {
  for (const [k, p] of Object.entries(PL)) $('msamples-' + k).innerHTML = p.tracks.map(([f, n, d]) => '<button data-mx="' + f + '"' + (has(f) || busy.has(f) ? ' disabled' : '') + '>' + (has(f) && !busy.has(f) ? '✓ ' : '') + esc(n) +
    ' <i>' + (busy.has(f) ? t(has(f) ? 'analyse du tempo…' : 'téléchargement…') : d) + '</i></button>').join('') +
    (p.tracks.some(([f]) => !has(f)) ? '<button data-mx="*">' + t('Tout ajouter') + ' <i>' + t('{n} Mo', {n: p.size}) + '</i></button>' : '');
}
export function renderMedia() {
  renderLib();
  const row = m => '<div class="mrow" data-id="' + esc(m.id) + '"><span class="nm">' + esc(m.name) + '</span>' +
    (m.type === 'audio'
      ? (m.bpm === null ? '<span class="mute">' + t('analyse du tempo…') + '</span>' : '<input type="number" min="40" max="220" data-f="bpm" value="' + (m.bpm || '') + '" placeholder="BPM" aria-label="' + t('Tempo en BPM') + '"><span class="mute">BPM</span>')
      : '<input type="number" min="' + inSpd(1) + '" max="' + inSpd(15) + '" step="0.1" data-f="kmh" value="' + inSpd(m.kmh || 5) + '" aria-label="' + t('Vitesse filmée en {u}', {u: sU()}) + '"><span class="mute">' + sU() + ' · ' + (m.type === 'yt' ? 'YouTube' : t('fichier')) + '</span><label class="mute"><input type="checkbox" data-f="sync"' + (m.sync ? ' checked' : '') + '> ' + t('Suivre la vitesse du tapis') + '</label>') +
    '<button data-rm="' + esc(m.id) + '" aria-label="' + t('Supprimer') + '">✕</button></div>';
  const a = ctx.media.filter(m => m.type === 'audio'), v = ctx.media.filter(m => m.type !== 'audio');
  $('mlist').innerHTML = a.length ? a.map(row).join('') : '<p class="mute">' + t('Aucune musique pour l\'instant.') + '</p>';
  $('vlist').innerHTML = v.length ? v.map(row).join('') : '<p class="mute">' + t('Aucune vidéo pour l\'instant.') + '</p>';
  fillMediaSelects();
}
export function fillMediaSelects() {
  const n = ctx.media.filter(m => m.type === 'audio').length;
  if (M.mode === 'mine' && !n) M.mode = 'off';
  $('msel').innerHTML = '<option value="off">' + t('Aucune') + '</option>' + Object.entries(PL).map(([k, p]) => '<option value="' + k + '">' + p.name + '</option>').join('') + '<option value="my">' + t('Ma playlist ({n})', {n: set.myList.length}) + '</option><option value="mix">' + t('Aléatoire') + '</option><option value="beat">' + t('Rythme intégré (suit tes pas)') + '</option><option value="mine"' + (n ? '' : ' disabled') + '>' + t('Mes musiques ({n})', {n}) + '</option>';
  $('msel').value = M.mode;
  const p = curProg(), vs = ctx.media.filter(m => m.type !== 'audio');
  $('vsel').innerHTML = '<option value="">' + t('Relief illustré') + '</option>' + vs.map(m => '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>').join('');
  $('vsel').value = vs.some(m => m.id === p?.video) ? p.video : '';
  renderVmore(p); Vd.load(p); M.bar();
}
