// Onglet Médias : listes de musiques et de vidéos.
import { $ } from './dom.js';
import { esc } from './format.js';
import { M } from './music.js';
import { curProg } from './runstate.js';
import { ctx } from './store.js';
import { Vd } from './video.js';

// musiques de Treadtrek (dossier music/) : fichier, titre, durée ; busy = en cours de téléchargement
export const LIB = [['sluv.mp3', 'Sluv', '7:38'], ['this-is-not-live.mp3', 'This Is Not Live', '1:55'], ['bot-rock.mp3', 'Bot Rock', '3:16'],
  ['wilydoob-it-1.mp3', 'Wilydoob It, partie 1', '2:59'], ['wilydoob-it-2.mp3', 'Wilydoob It, partie 2', '3:36'], ['i-say-good.mp3', 'I Say Good', '3:49'],
  ['is-soloves.mp3', 'ISSoloves', '4:08'], ['tav-light.mp3', 'Tav Light', '3:37'], ['was-summer.mp3', 'Was Summer', '5:15'],
  ['4-tweetsa.mp3', '4 Tweetsa', '4:47'], ['like-crooking.mp3', 'Like Crooking', '4:50'], ['image-piano.mp3', 'Image Piano', '10:28']];
export const busy = new Set();
const has = f => ctx.media.some(m => m.lib === f);
function renderLib() {
  $('msamples').innerHTML = LIB.map(([f, n, d]) => '<button data-mx="' + f + '"' + (has(f) || busy.has(f) ? ' disabled' : '') + '>' + (has(f) && !busy.has(f) ? '✓ ' : '') + esc(n) +
    ' <i>' + (busy.has(f) ? (has(f) ? 'analyse du tempo…' : 'téléchargement…') : d) + '</i></button>').join('') + (LIB.some(([f]) => !has(f)) ? '<button data-mx="*">Tout ajouter <i>39 Mo</i></button>' : '');
}
export function renderMedia() {
  renderLib();
  const row = m => '<div class="mrow" data-id="' + esc(m.id) + '"><span class="nm">' + esc(m.name) + '</span>' +
    (m.type === 'audio'
      ? (m.bpm === null ? '<span class="mute">analyse du tempo…</span>' : '<input type="number" min="40" max="220" data-f="bpm" value="' + (m.bpm || '') + '" placeholder="BPM" aria-label="Tempo en BPM"><span class="mute">BPM</span>')
      : '<input type="number" min="1" max="15" step="0.1" data-f="kmh" value="' + (m.kmh || 5) + '" aria-label="Vitesse filmée en km/h"><span class="mute">km/h · ' + (m.type === 'yt' ? 'YouTube' : 'fichier') + '</span><label class="mute"><input type="checkbox" data-f="sync"' + (m.sync ? ' checked' : '') + '> Suivre la vitesse du tapis</label>') +
    '<button data-rm="' + esc(m.id) + '" aria-label="Supprimer">✕</button></div>';
  const a = ctx.media.filter(m => m.type === 'audio'), v = ctx.media.filter(m => m.type !== 'audio');
  $('mlist').innerHTML = a.length ? a.map(row).join('') : '<p class="mute">Aucune musique pour l\'instant.</p>';
  $('vlist').innerHTML = v.length ? v.map(row).join('') : '<p class="mute">Aucune vidéo pour l\'instant.</p>';
  fillMediaSelects();
}
export function fillMediaSelects() {
  const n = ctx.media.filter(m => m.type === 'audio').length;
  if (M.mode === 'mine' && !n) M.mode = 'off';
  $('msel').innerHTML = '<option value="off">Aucune</option><option value="beat">Rythme intégré (suit tes pas)</option><option value="mine"' + (n ? '' : ' disabled') + '>Mes musiques (' + n + ')</option>';
  $('msel').value = M.mode;
  const p = curProg(), vs = ctx.media.filter(m => m.type !== 'audio');
  $('vsel').innerHTML = '<option value="">Relief illustré</option>' + vs.map(m => '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>').join('');
  $('vsel').value = vs.some(m => m.id === p?.video) ? p.video : '';
  Vd.load(p); M.bar();
}
