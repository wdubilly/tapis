// Les jauges du lecteur, comme les compteurs d'une voiture : un arc de 240° dont la part colorée dit où en est la mesure entre
// ses bornes (vitesse jusqu'au maximum du tapis, pente jusqu'à la sienne, cœur jusqu'à la fréquence maximale), le chiffre au centre.
// Réglable (tiroir ⚙ › Jauges) : sans elles, le chiffre et son libellé seuls (hudopts.js, metric).
import { shown } from './hudopts.js';
import { set } from './store.js';

/** L'arc : de 150° à 390° (bas gauche, haut, bas droit), centre (50, 50), rayon 40, dans une boîte de 100 × 78. */
export const SWEEP = 240;
const START = 150, R = 40;
const point = a => { const r = a * Math.PI / 180; return (50 + R * Math.cos(r)).toFixed(2) + ' ' + (50 + R * Math.sin(r)).toFixed(2); };
/** Le chemin SVG d'un arc de la jauge, de 0 à `share` (entre 0 et 1) de sa course. */
export function arc(share) {
  const k = Math.max(0, Math.min(1, share)), end = START + SWEEP * k;
  return 'M' + point(START) + 'A' + R + ' ' + R + ' 0 ' + (SWEEP * k > 180 ? 1 : 0) + ' 1 ' + point(end);
}
/** La part de la course : `v` entre `min` et `max` (0 si les bornes ne tiennent pas). */
export const share = (v, min, max) => max > min ? (v - min) / (max - min) : 0;
/** Une jauge du lecteur, à la place de la mesure `id` : même règle d'affichage que les autres mesures (cochée ou plein écran). */
export function gauge(id, v, min, max, big, label) {
  return '<div class="g' + (shown(id) ? '' : ' off') + '"><svg viewBox="0 0 100 78" aria-hidden="true"><path class="gt" d="' + arc(1) + '"/>' +
    (share(v, min, max) > 0 ? '<path class="gv" d="' + arc(share(v, min, max)) + '"/>' : '') + '</svg><b>' + big + '</b><span>' + label + '</span></div>';
}
/** La fréquence cardiaque maximale : celle des réglages, sinon 220 − l'âge, sinon 190. */
export const hrTop = () => +set.hrmax || (+set.age ? 220 - +set.age : 190);
