// Éditeur de parcours.
import { openMode } from './modes.js';
import { $ } from './dom.js';
import { chips } from './chips.js';
import { THEMES } from './themes.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { leaveSub, toUrl } from './router.js';
import { dplus, info, km } from './program.js';
import { mapScene, renderSamples } from './samples.js';
import { renderVilles } from './villes.js';
import { libHooks } from './libhooks.js';
import { profD, stepsEl, traceD } from './shape.js';
import { caption, scene } from './scene.js';
import { ctx, set } from './store.js';
import { inSpd, sU } from './units.js';
import { fitFilters, keep, tagsOf } from './fitlist.js';
import { hikeFilters, hikeKeep, hikeTags } from './hikelist.js';
import { stageBar } from './traverse.js';
const BIN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';

const PEN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

// écran Parcours : l'accueil (tuiles) ou la liste « Mes parcours » (#parcours/mes-parcours)
export const LIB = 'mes-parcours';
// cartes des séances construites salle ouverte seulement, et retirées en la quittant : l'accueil reste léger (moins d'éléments à afficher)
let stale = false;
export const showLib = on => { $('phome').hidden = on; $('plib').hidden = !on; if (on && stale) renderList(); if (!on) { $('plist').innerHTML = $('plibs').innerHTML = ''; stale = true; } for (const f of libHooks) f(on); };
export function renderList() {
  if ($('plib').hidden) { stale = true; renderSamples(); renderVilles(); return; }
  stale = false;
  // chaque parcours enregistré est rangé dans son mode : ville, randonnée sur carte ou parcours illustré
  // séance illustrée : ses repères (difficulté, type, faite), la carte entière la choisit, « Modifier » en petit crayon ; les filtres la cachent
  $('plist').innerHTML = ctx.progs.map(p => { const il = !p.city && !p.route; return '<div class="card pitem" data-k="' + (p.city ? 'ville' : p.route ? 'rando' : 'illus') + '"' + ((il ? !keep(p) : p.route && !hikeKeep(p.name, km(p), dplus(p))) ? ' hidden' : '') + '>' + (p.route ? mapScene(esc(p.name), esc(info(p)), [traceD(p.route), profD(stepsEl(p))]) + hikeTags(p.name, km(p), Math.round(dplus(p))) + stageBar(p)
      : '<div class="scene sm" data-r="' + esc(p.id) + '"><svg data-p="' + esc(p.id) + '" aria-hidden="true"></svg><div class="cap"></div></div>' + tagsOf(p)) +
    '<div class="row"><button class="pri grow" data-r="' + esc(p.id) + '">' + t('Choisir') + '</button>' + (!p.city ? '<button class="pen" data-e="' + esc(p.id) + '" aria-label="' + t('Modifier') + '" title="' + t('Modifier') + '">' + PEN + '</button>' : '<button data-e="' + esc(p.id) + '">' + t('Modifier') + '</button>') + (p.route ? '<button class="pen" data-d="' + esc(p.id) + '" aria-label="' + t('Supprimer') + '" title="' + t('Supprimer') + '">' + BIN + '</button>' : p.city ? '<button data-d="' + esc(p.id) + '">' + t('Supprimer') + '</button>' : '') + '</div></div>'; }).join('');
  fitFilters(renderList); hikeFilters(renderList); $('plib').classList.toggle('noroute', !ctx.progs.some(p => p.route)); drawList(); renderSamples(); renderVilles();
}
export function drawList() {
  for (const svg of $('plist').querySelectorAll('svg[data-p]')) { const p = ctx.progs.find(x => x.id === svg.dataset.p); if (!p) continue;
    scene(svg, p, null); caption(svg.nextElementSibling, p); }
}
// parcours en cours de modification, gardé pour l'actualisation de la page (le temps de l'onglet du navigateur)
const DRAFT = 'tapis.brouillon';
// stockage de l'onglet du navigateur : peut être refusé (navigation privée, quota), on fait alors sans
const sess = f => { try { return f(sessionStorage); } catch { return null; } };
const draft = () => sess(s => JSON.parse(s.getItem(DRAFT)));
export function openEdit(p) {
  ctx.edit = JSON.parse(JSON.stringify(p)); toUrl('prog', false, 'modifier/' + encodeURIComponent(ctx.edit.id));
  $('plistWrap').hidden = true; $('peditWrap').hidden = false; $('pname').value = ctx.edit.name; chips('ptheme', Object.entries(THEMES).map(([k, th]) => [k, t(th.n)]), ctx.edit.theme);
  $('pdel').hidden = $('pcopy').hidden = !ctx.progs.some(x => x.id === ctx.edit.id);
  ED.open = -1; renderSteps(); scrollTo(0, 0);
}
/** Étape ouverte dans l'éditeur (-1 : aucune) ; les autres tiennent sur une ligne, qu'on touche pour la modifier. */
export const ED = {open: -1};
const dec = v => String(v).replace('.', t(','));
const mini = (s, k) => '<div class="card step mini" data-k="' + k + '"><span class="n">' + (k + 1) + '</span><button class="sline" data-a="open" aria-expanded="false"><span><b>' +
  t('{n} min', {n: dec(Math.round(s.d / 6) / 10)}) + '</b> · ' + dec(inSpd(s.s)) + ' ' + sU() + ' · ' + s.i + ' %</span>' + (s.say ? '<small>' + esc(s.say) + '</small>' : '') + '</button></div>';
export function renderSteps() {
  $('psteps').innerHTML = ctx.edit.steps.map((s, k) => k !== ED.open ? mini(s, k) : '<div class="card step" data-k="' + k + '"><span class="n">' + (k + 1) + '</span>' +
    '<div><label>' + t('Durée (min)') + '</label><input type="number" step="0.5" min="0.5" inputmode="decimal" data-f="d" aria-label="' + t('Durée (min)') + '" value="' + (s.d / 60) + '"></div>' +
    '<div><label>' + t('Vitesse ({u})', {u: sU()}) + '</label><input type="number" step="0.1" aria-label="' + t('Vitesse ({u})', {u: sU()}) + '" min="' + inSpd(set.smin) + '" max="' + inSpd(set.smax) + '" inputmode="decimal" data-f="s" value="' + inSpd(s.s) + '"></div>' +
    '<div><label>' + t('Pente (%)') + '</label><input type="number" step="1" aria-label="' + t('Pente (%)') + '" min="0" max="' + set.imax + '" inputmode="numeric" data-f="i" value="' + s.i + '"></div>' +
    '<div class="act"><button data-a="up" aria-label="' + t('Monter') + '">↑</button><button data-a="dn" aria-label="' + t('Descendre') + '">↓</button><button data-a="dup" aria-label="' + t('Dupliquer') + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg></button><button data-a="rm" aria-label="' + t('Supprimer') + '">✕</button></div>' +
    '<div class="say"><label>' + t('Commentaire du coach (facultatif)') + '</label><input data-f="say" aria-label="' + t('Commentaire du coach (facultatif)') + '" maxlength="200" placeholder="' + t('Ex. : la montée commence, garde le rythme') + '" value="' + esc(s.say || '') + '"></div></div>').join('');
  editSummary();
}
export function editSummary() { if (!ctx.edit) return; ctx.edit.name = $('pname').value || t('Sans nom'); scene($('pscn'), ctx.edit, null); caption($('pcap'), ctx.edit);
  sess(s => s.setItem(DRAFT, JSON.stringify(ctx.edit))); }
// adresse #parcours/modifier/<id> : brouillon de ce parcours s'il existe, sinon le parcours enregistré ; introuvable : la liste
export function reopenEdit(sub) {
  if (sub.startsWith(LIB)) return openMode(sub.split('/')[1], false);
  const id = decodeURIComponent(sub.replace(/^modifier\//, '')), d = draft(), p = d?.id === id ? d : ctx.progs.find(x => x.id === id);
  if (p && sub.startsWith('modifier/')) openEdit(p); else toUrl('prog', true);
}
// fermeture de l'éditeur (Enregistrer, Annuler, Supprimer) : brouillon oublié, retour à la liste dans l'adresse
export function closeEdit() { sess(s => s.removeItem(DRAFT)); $('plistWrap').hidden = false; $('peditWrap').hidden = true; leaveSub('prog'); }
