// Liste de lecture de la séance (touche ♪ du lecteur) : choix de la playlist, puis d'un morceau ;
// ✕ ou un appui à côté de la liste la referme. Tenue à jour quand le morceau change (M.onchange).
// Ma playlist (myplaylist.js) : + ajoute un morceau d'une autre playlist (✓ le retire), « Tout ajouter » part d'une playlist entière ;
// dans Ma playlist, ↑ ↓ changent l'ordre et ✕ retire le morceau.
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { M, songs, tracks } from './music.js';
import { addAll, inMy, move, toggle } from './myplaylist.js';
import { PL } from './playlists.js';
import { ctx, set } from './store.js';

const MODES = () => [['off', t('Aucune')], ...Object.entries(PL).map(([k, p]) => [k, p.name]), ['my', t('Ma playlist') + ' (' + set.myList.length + ')'], ['mix', t('Aléatoire')], ['mine', t('Mes musiques')], ['beat', t('Rythme intégré')]];
const tool = (k, id, label, txt) => '<button class="mpa" data-' + k + '="' + esc(id) + '" aria-label="' + esc(label) + '">' + txt + '</button>';
// les boutons d'un morceau : dans Ma playlist, monter, descendre, retirer ; ailleurs, l'ajouter ou l'en retirer
const tools = m => M.mode === 'my' ? tool('pu', m.id, t('Monter'), '↑') + tool('pd', m.id, t('Descendre'), '↓') + tool('pr', m.id, t('Retirer de Ma playlist'), '✕')
  : inMy(m.id) ? tool('pa', m.id, t('Retirer de Ma playlist'), '✓') : tool('pa', m.id, t('Ajouter à Ma playlist'), '+');
const empty = () => '<p class="mute">' + (M.mode === 'beat' ? t('Un temps par pas, calé sur ta cadence.') : M.mode === 'my' ? t('Ma playlist est vide : ajoute des morceaux avec + depuis les autres playlists.') : t('Pas de musique pendant la séance.')) + '</p>';
export function renderPanel() {
  if ($('mpanel').hidden) return;
  const mine = ctx.media.some(m => m.type === 'audio'), now = M.playing ? M.cur?.id : M.want, ts = songs(M.mode) ? tracks(M.mode) : [];   // avant le départ : le morceau choisi pour commencer
  $('mpchips').innerHTML = MODES().map(([k, n]) => '<button data-pm="' + k + '" aria-pressed="' + (M.mode === k) + '"' + (k === 'mine' && !mine ? ' disabled' : '') + '>' + esc(n) + '</button>').join('');
  $('mptracks').innerHTML = ts.length
    ? (M.mode === 'my' ? '' : '<button class="mpall" data-pall="1">' + t('Tout ajouter à Ma playlist') + '</button>') +
      ts.map(m => '<div class="mprow"><button data-pt="' + esc(m.id) + '" aria-current="' + (now === m.id) + '"><span>' + esc(m.name) + '</span><i>' +
      [m.d, m.bpm && m.bpm + ' BPM'].filter(Boolean).join(' · ') + '</i></button>' + tools(m) + '</div>').join('')
    : empty();
}
// mode : changement de playlist (le même que le menu Musique de l'écran Séance)
export function bindPanel(mode) {
  // le focus suit le panneau : sa croix à l'ouverture, le bouton Musique à la fermeture (RGAA 7.1, 12.8)
  const open = on => { $('mpanel').hidden = !on; renderPanel(); $(on ? 'mpx' : 'mmode').focus(); };
  M.onchange = renderPanel;
  $('mmode').onclick = () => open($('mpanel').hidden);
  $('mpanel').onclick = e => {
    const b = e.target.closest?.('button'), d = b?.dataset ?? {};
    if (e.target === $('mpanel') || b?.id === 'mpx') { open(false); return; }
    if (d.pm) mode(d.pm);
    else if (d.pt) M.pick(d.pt);
    else if (d.pa) toggle(d.pa);
    else if (d.pr) toggle(d.pr);
    else if (d.pu) move(d.pu, -1);
    else if (d.pd) move(d.pd, 1);
    else if (d.pall) addAll(tracks(M.mode).map(m => m.id));
    else return;
    renderPanel();
  };
}
