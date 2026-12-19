// L'atelier de mon avatar (Moi › Profil) : nuanciers, coupe, silhouette, barbe, lunettes et nom sur le sac, avec un aperçu en
// 3D qui tourne (ville/js/pc/preview.js), chargé seulement quand la page est ouverte. Retouché, il choisit « Avec mon avatar » et se
// refait aussitôt dans la ville en cours.
import { BUILD_NAMES, CUTS, GENDERS, NAME_MAX, SWATCHES, avatarOf, avatarWalk } from './avatar.js';
import { Ct } from './cityview.js';
import { $ } from './dom.js';
import { t } from './i18n.js';
import { saveSet, set } from './store.js';

export const AV = {open: () => import('../ville/js/pc/preview.js'), prev: null, want: false};   // open : remplacé dans les tests
const hex = c => '#' + c.toString(16).padStart(6, '0');
const opts = (o, v) => Object.entries(o).map(([k, n]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + t(n) + '</option>').join('');
/** Les réglages affichés comme l'avatar est. */
export function renderAvatar() {
  const a = avatarOf();
  for (const [k, list] of Object.entries(SWATCHES)) $('av-' + k).innerHTML = list.map((c, i) => '<button type="button" class="swatch" data-av="' + k + '" data-i="' + i +
    '" style="background:' + hex(c) + '" aria-pressed="' + (a[k] === i) + '" aria-label="' + t('Teinte {n}', {n: i + 1}) + '"></button>').join('');
  $('avgen').innerHTML = opts(GENDERS, a.gender); $('avcut').innerHTML = opts(CUTS, a.cut); $('avbuild').innerHTML = opts(BUILD_NAMES, a.build);
  $('avbeard').checked = !!a.beard; $('avglass').checked = !!a.glasses; $('avname').value = a.name;
}
/** Une retouche : gardée, l'avatar choisi pour marcher, l'aperçu et la ville refaits. */
export function change(k, v) {
  set.avatar = {...set.avatar, [k]: v};
  set.cityV = 'avatar'; for (const id of ['cvv', 'rcv']) $(id).value = 'avatar';
  saveSet(); if (k !== 'name') renderAvatar();
  const w = avatarWalk(); AV.prev?.set(w.style, w.name); Ct.walk?.view(set.cityV, set.sex, w);
}
/** La page Ville en 3D ouverte (on) ou quittée : l'aperçu ne tourne que pendant qu'on le voit. */
export function avatarPage(on) {
  AV.want = on;
  if (!on) { AV.prev?.stop(); AV.prev = null; return; }
  if (AV.prev) return;
  renderAvatar();
  AV.open().then(m => { if (!AV.want || AV.prev) return; const w = avatarWalk(); AV.prev = m.avatarPreview($('avprev'), w.style, w.name); }).catch(() => { $('avprev').hidden = true; });
}
export function bindAvatar() {
  $('avname').maxLength = NAME_MAX;
  $('avcard').onclick = e => { const b = e.target.closest?.('[data-av]'); if (b) change(b.dataset.av, +b.dataset.i); };
  $('avgen').onchange = e => { if (e.target.value === 'f') set.avatar = {...set.avatar, beard: false}; change('gender', e.target.value); };   // féminine : sans barbe (recochable)
  $('avcut').onchange = e => change('cut', e.target.value); $('avbuild').onchange = e => change('build', e.target.value);
  $('avbeard').onchange = e => change('beard', e.target.checked); $('avglass').onchange = e => change('glasses', e.target.checked);
  $('avname').oninput = e => change('name', e.target.value.slice(0, NAME_MAX));
  renderAvatar();
}
