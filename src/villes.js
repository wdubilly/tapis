// Promenades en ville 3D (moteur repris de drwil_walk, dossier ville/) : les villes proposées sous « Mes parcours », et le parcours
// créé au choix : plat, la ville défile de la distance marchée sur le tapis (la boucle recommence tant que la séance dure).
import catalog from '../ville/data/villes.json' with { type: 'json' };
import { mkStep } from './courses.js';
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { n1 } from './format.js';
import { L, t } from './i18n.js';
import { ctx, saveProgs } from './store.js';
import { dU, dst } from './units.js';

// itinéraire, nom dans la langue de l'appli, longueur de la boucle (km) : lus du catalogue, où `npm run city` ajoute une ville
export const VILLES = () => Object.values(catalog).map(c => [c.itinerary, L.lang === 'en' ? c.labelEn : c.label, c.lengthKm]);
const card = ([id, n, km]) => '<div class="card pitem"><div class="scene vil"><div class="cap"><b>' + n + '</b><span>' +
  t('Ville en 3D · boucle de {d}', {d: n1(dst(km)) + ' ' + dU()}) + '</span></div></div>' +
  '<div class="row"><button class="pri grow" data-city="' + id + '">' + t('Choisir') + '</button></div></div>';
export const renderVilles = () => { $('pvils').innerHTML = VILLES().map(card).join(''); };
// 31 min : échauffement de 3 min, puis 5 fois (3 min tranquilles à 4,2 km/h, 2 min plus soutenues à 5 km/h : 4,5 km/h en moyenne),
// retour au calme de 3 min, à plat (`flat` : le tapis ne suit pas la pente de la rue)
const CYCLES = 5, rythme = () => Array.from({length: CYCLES}, (_, k) => [mkStep([3, 4.2, 0, k ? 'On ralentit un peu, respire.' : '']), mkStep([2, 5, 0, 'On accélère un peu.'])]).flat();
// une ville déjà choisie garde son parcours (réglages compris) ; sinon celui-ci
export function villeProg(id) {
  let p = ctx.progs.find(x => x.city === id);
  if (p) return p;
  p = {id:'v' + Date.now(), theme:'ville', name:VILLES().find(v => v[0] === id)[1], city:id,
    steps:[mkStep([3, 3.5, 0, 'Échauffement, on démarre en douceur.']), ...rythme(), {...mkStep([3, 3.5, 0, 'Retour au calme.']), flat:true}]};
  ctx.progs.unshift(p); saveProgs(); fillSelect(); return p;
}
