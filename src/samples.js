// Randonnées d'exemple livrées avec l'appli (dossier gpx/) : fichier, nom, distance (km), dénivelé positif (m).
// Proposées dans la carte d'import « Randonnée sur carte » et, tant qu'elles ne sont pas ajoutées, sous « Mes parcours ».
import { $ } from './dom.js';
import { n1 } from './format.js';
import { t } from './i18n.js';
import { ctx } from './store.js';
import { dU, dst } from './units.js';

export const SAMPLES = [
  ['vidauban-thoronet.gpx', 'Vidauban, boucle du Thoronet', 3.1, 7], ['vidauban-hauteurs.gpx', 'Vidauban, les hauteurs', 3.5, 3],
  ['vidauban-entraygues.gpx', 'Vidauban, boucle d\'Entraygues', 5.2, 16], ['cannet-des-maures-escarce.gpx', 'Le Cannet-des-Maures, boucle d\'Escarcé', 7, 49],
  ['vidauban-chateauneuf.gpx', 'Vidauban, colline de Châteauneuf', 7.7, 155], ['avelan-vidauban.gpx', 'De L\'Avelan à Vidauban', 11.7, 73],
  ['cantal-jou-sous-monjou.gpx', 'Cantal, collines de Jou-sous-Monjou', 11.8, 237]];
const btns = list => list.map(([f, n, km, dp]) => '<button data-gx="' + f + '">' + n + ' <i>' + t('{d} · D+ {m} m', {d: n1(dst(km)) + ' ' + dU(), m: dp}) + '</i></button>').join('');
// toutes dans la carte d'import ; sous « Mes parcours », seulement celles pas encore ajoutées (carte masquée sinon)
export function renderSamples() {
  const todo = SAMPLES.filter(([f]) => !ctx.progs.some(p => p.route && p.src === f));
  $('samples').innerHTML = btns(SAMPLES); $('plibs').innerHTML = btns(todo); $('plibx').hidden = !todo.length;
}
