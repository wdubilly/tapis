// Pastilles à toucher à la place des listes déroulantes, dans les pages de création (séance générée, éditeur, plan, avatar, promenade) :
// tous les choix se voient d'un coup d'œil, un appui suffit. Le conteneur (div.chips) se lit comme une liste : `.value` porte le choix,
// `onchange({target})` est appelé à chaque appui, donc le code qui lisait la liste reste le même.
import { $ } from './dom.js';
import { esc } from './format.js';

/** Les pastilles de `id` : [valeur, libellé déjà traduit], celle de `v` enfoncée (la première si `v` n'y est pas). */
export function chips(id, pairs, v) {
  const el = $(id), cur = pairs.some(p => String(p[0]) === String(v)) ? String(v) : String(pairs[0][0]);
  el.value = cur;
  el.innerHTML = pairs.map(([k, l]) => '<button type="button" class="chip" data-v="' + esc(String(k)) + '" aria-pressed="' + (String(k) === cur) + '">' + esc(l) + '</button>').join('');
  el.onclick = e => { const b = e.target.closest?.('[data-v]'); if (!b || b.dataset.v === el.value) return;
    chips(id, pairs, b.dataset.v); el.onchange?.({target: el}); };
}
