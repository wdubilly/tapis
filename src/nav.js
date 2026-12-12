// Navigation entre les onglets (l'adresse suit l'onglet : voir router.js).
import { ui } from './display.js';
import { $ } from './dom.js';
import { drawList, editSummary, renderList, reopenEdit, showLib } from './editor.js';
import { renderHist } from './histview.js';
import { renderMedia } from './mediaview.js';
import { Pv } from './mapview.js';
import { renderPlan } from './plan.js';
import { unparkView } from './views.js';
import { bindRouter, toUrl } from './router.js';
import { ctx } from './store.js';
import { renderWelcome } from './welcome.js';
import { renderNews } from './news.js';
import { showReg } from './regnav.js';

let last = 'prog'; // écran affiché avant les réglages, pour y revenir (l'appli s'ouvre sur Parcours)
// replace : l'adresse est remplacée au lieu d'ajouter une entrée d'historique (démarrage, Précédent / Suivant)
// sub : suite de l'adresse (éditeur ouvert : « modifier/<id> »)
export const showView = (v, replace, sub) => {
  unparkView(v); toUrl(v, replace, sub);
  if (v !== 'reg') last = v; $('bset').setAttribute('aria-pressed', v === 'reg');
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-current', x.dataset.v === v));
  for (const x of ['run', 'prog', 'media', 'hist', 'dev', 'reg']) $('v-' + x).hidden = x !== v;
  if (v === 'media') renderMedia();
  if (v === 'hist') renderHist();
  if (v === 'prog') { showLib(false); $('plistWrap').hidden = false; $('peditWrap').hidden = true; $('pgen').hidden = $('pgpx').hidden = $('pmapc').hidden = true; Pv.hide(); $('plan').hidden = !ctx.plan; renderWelcome(); renderNews(); renderPlan(); renderList(); if (sub) reopenEdit(sub); }
  if (v === 'reg') showReg(sub);
  if (v === 'run') ui();
  scrollTo(0, 0);
};
export function bindNav() {
  bindRouter(showView);
  $('bset').onclick = () => showView($('v-reg').hidden ? 'reg' : last);
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => showView(b.dataset.v));
  const ro = new ResizeObserver(() => { ui(); if (!$('v-prog').hidden) $('peditWrap').hidden ? drawList() : editSummary(); });
  ro.observe(document.querySelector('main'));
}
