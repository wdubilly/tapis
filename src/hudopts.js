// Options du lecteur (tiroir ⚙), communes à la ville 3D, à la carte et à la vidéo : les mesures affichées (celles qu'on coche restent
// toujours à l'écran ; les autres n'apparaissent qu'en plein écran, après un appui), les commandes du tapis et la barre audio.
import { $ } from './dom.js';
import { t } from './i18n.js';
import { saveSet, set } from './store.js';

/** Les mesures du lecteur : identifiant et libellé (français : clé de traduction). */
export const METRICS = [['etape', 'Temps de l\'étape'], ['restant', 'Temps restant'], ['vitesse', 'Vitesse'], ['pente', 'Pente'], ['coeur', 'Cœur'],
  ['distance', 'Distance'], ['denivele', 'Dénivelé'], ['kcal', 'Calories'], ['pas', 'Pas'], ['coach', 'Phrase du coach'], ['barre', 'Barre des étapes']];
/** Celles qu'on voit sans rien régler. */
export const DEFAULT_HUD = ['etape', 'restant', 'vitesse', 'pente', 'coeur', 'coach', 'barre'];
export const shown = id => set.hudShow.includes(id);
/** Une mesure du lecteur : visible si cochée, sinon seulement quand le plein écran montre tout. */
export const metric = (id, big, label) => '<div class="' + (shown(id) ? '' : 'off') + '"><b>' + big + '</b><span>' + label + '</span></div>';
/** Les classes de lecteur : commandes du tapis toujours là, barre audio complète en plein écran. */
export function syncPlayer() { const w = $('vwrap'); w.classList.toggle('showctl', set.vctlShow); w.classList.toggle('audiofull', set.audioFull); }
const box = (id, label, on) => '<label class="chk"><input type="checkbox" data-opt="' + id + '"' + (on ? ' checked' : '') + '> ' + label + '</label>';
export function renderOpts() {
  $('cpmetrics').innerHTML = METRICS.map(([id, n]) => box(id, t(n), shown(id))).join('') + box('jauges', t('Jauges (temps, vitesse, pente, cœur)'), set.hudGauge) + box('vctl', t('Commandes du tapis (vitesse, pente, ▶ ■)'), set.vctlShow) +
    box('audio', t('Barre audio complète en plein écran'), set.audioFull) + box('voix', t('Voix du coach'), set.voice);
}
export function bindOpts(refresh) {
  renderOpts(); syncPlayer();
  $('cpmetrics').onchange = e => {
    const id = e.target.dataset?.opt; if (!id) return;
    if (id === 'vctl') set.vctlShow = e.target.checked;
    else if (id === 'jauges') set.hudGauge = e.target.checked;
    else if (id === 'audio') set.audioFull = e.target.checked;
    else if (id === 'voix') { set.voice = e.target.checked; $('von').checked = set.voice; }   // le même réglage que Réglages › Voix
    else set.hudShow = METRICS.map(([m]) => m).filter(m => (m === id ? e.target.checked : shown(m)));
    saveSet(); syncPlayer(); refresh();
  };
}
