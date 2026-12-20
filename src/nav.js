// Navigation entre les onglets (l'adresse suit l'onglet : voir router.js).
import { ui } from './display.js';
import { $ } from './dom.js';
import { t } from './i18n.js';
import { drawList, editSummary, renderList, reopenEdit, showLib } from './editor.js';
import { renderHist } from './histview.js';
import { renderMedia } from './mediaview.js';
import { Pv } from './mapview.js';
import { renderPlan } from './plan.js';
import { unparkView } from './views.js';
import { bindRouter, toUrl } from './router.js';
import { ctx } from './store.js';
import { renderWelcome } from './welcome.js';
import { newsBadge } from './news.js';
import { showReg } from './regnav.js';
import { focusMode, renderResume } from './modes.js';
import { run } from './runstate.js';
import { Orient } from './orient.js';

let last = 'prog'; // écran affiché avant les réglages, pour y revenir (l'appli s'ouvre sur Parcours)
// replace : l'adresse est remplacée au lieu d'ajouter une entrée d'historique (démarrage, Précédent / Suivant)
// sub : suite de l'adresse (éditeur ouvert : « modifier/<id> »)
// titre de l'onglet propre à chaque écran (RGAA 8.6)
const TITLES = {run: 'Séance', prog: 'Marcher', media: 'Médias', hist: 'Historique', dev: 'Tapis', reg: 'Réglages'};
export const showView = (v, replace, sub) => {
  document.title = t(TITLES[v]) + ' · Treadtrek';
  unparkView(v); toUrl(v, replace, sub);
  if (v !== 'reg') last = v; $('bset').setAttribute('aria-pressed', v === 'reg');
  // l'écran de départ fait partie de l'onglet Marcher (il n'a plus d'onglet à lui)
  document.querySelectorAll('nav button[data-v]').forEach(x => x.setAttribute('aria-current', x.dataset.v === (v === 'run' ? 'prog' : v)));
  for (const x of ['run', 'prog', 'media', 'hist', 'dev', 'reg']) $('v-' + x).hidden = x !== v;
  if (v === 'media') renderMedia();
  if (v === 'hist') renderHist();
  if (v === 'prog') { focusMode(false); renderResume(); showLib(false); $('plistWrap').hidden = false; $('peditWrap').hidden = true; $('pgen').hidden = $('pgpx').hidden = $('pmapc').hidden = true; Pv.hide(); $('plan').hidden = !ctx.plan; renderWelcome(); newsBadge(); renderPlan(); renderList(); if (sub) reopenEdit(sub); }
  if (v === 'reg') showReg(sub);
  if (v === 'run') ui(); else Orient.stop();   // en quittant l'écran Séance, l'orientation choisie pour la séance est rendue
  scrollTo(0, 0);
};
export function bindNav() {
  bindRouter(showView);
  $('skip').onclick = () => $('main').focus();   // « Aller au contenu » (RGAA 12.7) : saute le bandeau du haut
  $('bset').onclick = () => showView($('v-reg').hidden ? 'reg' : last);
  // pendant une séance, l'onglet Marcher ramène au lecteur
  document.querySelectorAll('nav button[data-v]').forEach(b => b.onclick = () => showView(b.dataset.v === 'prog' && run.on ? 'run' : b.dataset.v));
  const ro = new ResizeObserver(() => { ui(); if (!$('v-prog').hidden) $('peditWrap').hidden ? drawList() : editSummary(); });
  ro.observe(document.querySelector('main'));
}
