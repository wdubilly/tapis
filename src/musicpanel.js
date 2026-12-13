// Liste de lecture de la séance (touche ♪ du lecteur) : choix de la playlist, puis d'un morceau ;
// ✕ ou un appui à côté de la liste la referme. Tenue à jour quand le morceau change (M.onchange).
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { M, songs, tracks } from './music.js';
import { PL } from './playlists.js';
import { ctx } from './store.js';

const MODES = () => [['off', t('Aucune')], ...Object.entries(PL).map(([k, p]) => [k, p.name]), ['mix', t('Aléatoire')], ['mine', t('Mes musiques')], ['beat', t('Rythme intégré')]];
export function renderPanel() {
  if ($('mpanel').hidden) return;
  const mine = ctx.media.some(m => m.type === 'audio'), now = M.playing ? M.cur?.id : M.want;   // avant le départ : le morceau choisi pour commencer
  $('mpchips').innerHTML = MODES().map(([k, n]) => '<button data-pm="' + k + '" aria-pressed="' + (M.mode === k) + '"' + (k === 'mine' && !mine ? ' disabled' : '') + '>' + esc(n) + '</button>').join('');
  $('mptracks').innerHTML = songs(M.mode)
    ? tracks(M.mode).map(m => '<button data-pt="' + esc(m.id) + '" aria-current="' + (now === m.id) + '"><span>' + esc(m.name) + '</span><i>' +
      [m.d, m.bpm && m.bpm + ' BPM'].filter(Boolean).join(' · ') + '</i></button>').join('')
    : '<p class="mute">' + (M.mode === 'beat' ? t('Un temps par pas, calé sur ta cadence.') : t('Pas de musique pendant la séance.')) + '</p>';
}
// mode : changement de playlist (le même que le menu Musique de l'écran Séance)
export function bindPanel(mode) {
  // le focus suit le panneau : sa croix à l'ouverture, le bouton Musique à la fermeture (RGAA 7.1, 12.8)
  const open = on => { $('mpanel').hidden = !on; renderPanel(); $(on ? 'mpx' : 'mmode').focus(); };
  M.onchange = renderPanel;
  $('mmode').onclick = () => open($('mpanel').hidden);
  $('mpanel').onclick = e => {
    const b = e.target.closest?.('button');
    if (e.target === $('mpanel') || b?.id === 'mpx') open(false);
    else if (b?.dataset.pm) { mode(b.dataset.pm); renderPanel(); }
    else if (b?.dataset.pt) { M.pick(b.dataset.pt); renderPanel(); }
  };
}
