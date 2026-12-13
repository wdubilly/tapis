// Réglages de la ville en 3D : qualité de l'image, lumière et pluie, dans Réglages › Ville en 3D et, pendant le parcours, dans le
// panneau ⚙ du lecteur (les deux restent d'accord). Une ville déjà ouverte est rechargée avec ses nouveaux réglages.
// Les sons de la ville, synthétisés, ont été retirés : un souffle de bruit gâchait plus qu'il n'apportait.
import { Ct } from './cityview.js';
import { $ } from './dom.js';
import { saveSet, set } from './store.js';

const FIELDS = {cityQ: ['cvq', 'rcq'], cityL: ['cvl', 'rcl'], cityW: ['cvw', 'rcw']};
export function bindCity() {
  for (const [k, ids] of Object.entries(FIELDS)) for (const id of ids) {
    $(id).value = set[k];
    $(id).onchange = e => { set[k] = e.target.value; for (const other of ids) $(other).value = set[k]; saveSet(); Ct.reload(); };
  }
  // le focus suit le panneau : son premier réglage à l'ouverture, le bouton ⚙ à la fermeture (RGAA 7.1, 12.8)
  const panel = on => { $('cpanel').hidden = !on; $(on ? 'rcq' : 'cset').focus(); };
  $('cset').onclick = () => panel($('cpanel').hidden);
  $('cpx').onclick = () => panel(false);
}
