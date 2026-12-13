// Réglages › Ville en 3D : qualité de l'image, lumière, pluie et sons de la ville. Une ville déjà ouverte est rechargée avec ses nouveaux réglages.
import { Ct } from './cityview.js';
import { $ } from './dom.js';
import { saveSet, set } from './store.js';

const FIELDS = {cvq:'cityQ', cvl:'cityL', cvw:'cityW', cvs:'cityS'};
export function bindCity() {
  for (const [id, k] of Object.entries(FIELDS)) {
    $(id).value = String(set[k]);
    $(id).onchange = e => { set[k] = k === 'cityS' ? +e.target.value : e.target.value; saveSet(); Ct.reload(); };
  }
}
