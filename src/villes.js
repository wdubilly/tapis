// Promenades en ville 3D (moteur repris de drwil_walk, dossier ville/) : les villes proposées sous « Mes parcours », et le parcours
// créé au choix : plat, la ville défile de la distance marchée sur le tapis (la boucle recommence tant que la séance dure).
import { mkStep } from './courses.js';
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { n1 } from './format.js';
import { t } from './i18n.js';
import { ctx, saveProgs } from './store.js';
import { dU, dst } from './units.js';

// itinéraire (ville/data/villes.json), nom, longueur de la boucle (km)
export const VILLES = () => [['doha-souq-waqif', t('Doha, souk Waqif'), 1.45], ['doha-corniche', t('Doha, la Corniche'), 4.08],
  ['pune-vieille-ville', t('Pune, vieille ville'), 1.5], ['pune-fc-road', t('Pune, FC Road'), 3.53], ['rome', t('Rome, centre historique'), 3.11]];
const card = ([id, n, km]) => '<div class="card pitem"><div class="scene vil"><div class="cap"><b>' + n + '</b><span>' +
  t('Ville en 3D · boucle de {d}', {d: n1(dst(km)) + ' ' + dU()}) + '</span></div></div>' +
  '<div class="row"><button class="pri grow" data-city="' + id + '">' + t('Choisir') + '</button></div></div>';
export const renderVilles = () => { $('pvils').innerHTML = VILLES().map(card).join(''); };
// une ville déjà choisie garde son parcours (réglages compris) ; sinon 35 min : échauffement, 25 min à 4,5 km/h, retour au calme
export function villeProg(id) {
  let p = ctx.progs.find(x => x.city === id);
  if (p) return p;
  p = {id:'v' + Date.now(), theme:'ville', name:VILLES().find(v => v[0] === id)[1], city:id,
    steps:[mkStep([5, 3.5, 0, 'Échauffement, on démarre en douceur.']), mkStep([25, 4.5, 0]), mkStep([5, 3.5, 0, 'Retour au calme.'])]};
  ctx.progs.unshift(p); saveProgs(); fillSelect(); return p;
}
