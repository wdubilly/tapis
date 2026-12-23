// Randonnées d'exemple livrées avec l'appli (dossier gpx/) : fichier, nom, distance (km), dénivelé positif (m).
// Proposées dans la carte d'import « Randonnée sur carte » et, tant qu'elles ne sont pas ajoutées, sous « Mes parcours ».
import { $ } from './dom.js';
import { hm, n1 } from './format.js';
import { t } from './i18n.js';
import { SHAPES } from './sample-shapes.js';
import { startOf } from './shape.js';
import { ctx } from './store.js';
import { dU, dst } from './units.js';
import { hikeKeep, hikeTags } from './hikelist.js';

export const MAPI = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>';

export const SAMPLES = [
  ['vidauban-thoronet.gpx', 'Vidauban, boucle du Thoronet', 3.1, 7], ['vidauban-hauteurs.gpx', 'Vidauban, les hauteurs', 3.5, 3],
  ['vidauban-entraygues.gpx', 'Vidauban, boucle d\'Entraygues', 5.2, 16], ['cannet-des-maures-escarce.gpx', 'Le Cannet-des-Maures, boucle d\'Escarcé', 7, 49],
  ['vidauban-chateauneuf.gpx', 'Vidauban, colline de Châteauneuf', 7.7, 155], ['avelan-vidauban.gpx', 'De L\'Avelan à Vidauban', 11.7, 73],
  ['cantal-jou-sous-monjou.gpx', 'Cantal, collines de Jou-sous-Monjou', 11.8, 237]];
const btns = list => list.map(([f, n, km, dp]) => '<button data-gx="' + f + '">' + n + ' <i>' + t('{d} · D+ {m} m', {d: n1(dst(km)) + ' ' + dU(), m: dp}) + '</i></button>').join('');
// carte d'aperçu, comme celles de « Mes parcours » : profil du dénivelé, tracé vu du ciel (départ marqué), distance, D+ et durée à 4,5 km/h
// aperçu d'une randonnée sur carte (exemples et randonnées importées) : nom et mesures déjà échappés
export const mapScene = (name, line, [tr, pr]) => { const [x, y] = startOf(tr);
  return '<div class="scene rmap"><svg class="rprof" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="' + pr + '"/></svg>' +
    '<svg class="rtrace" viewBox="-8 -8 116 116" aria-hidden="true"><path d="' + tr + '"/><circle cx="' + x + '" cy="' + y + '" r="5"/></svg>' +
    '<div class="cap"><b>' + name + '</b><span>' + line + '</span></div></div>'; };
const card = ([f, n, km, dp]) =>
  '<div class="card pitem"' + (hikeKeep(n, km, dp) ? '' : ' hidden') + '><div data-gx="' + f + '" data-go="1">' + mapScene(n, t('{d} · D+ {m} m', {d: n1(dst(km)) + ' ' + dU(), m: dp}) + ' · ' + t('≈ {h} à pied', {h: hm(km * 1000 / 1.25 * 1.08)}), SHAPES[f]) + '</div>' + hikeTags(n, km, dp) +
    '<div class="row"><button class="pri grow" data-gx="' + f + '" data-go="1">' + t('Choisir') + '</button><button class="pen" data-gx="' + f + '" aria-label="' + t('Voir la carte') + '" title="' + t('Voir la carte') + '">' + MAPI + '</button></div></div>';
// toutes dans la carte d'import ; sous « Mes parcours », en cartes, seulement celles pas encore ajoutées (rubrique masquée sinon)
export function renderSamples() {
  const todo = SAMPLES.filter(([f]) => !ctx.progs.some(p => p.route && p.src === f));
  $('samples').innerHTML = btns(SAMPLES); $('plibs').innerHTML = $('plib').hidden ? '' : todo.map(card).join(''); $('plibx').hidden = !todo.length;   // cartes : salle ouverte seulement (editor.js)
}
