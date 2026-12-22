// Langue de l'appli. Le français est la référence : chaque texte est écrit en français dans le code et les écrans,
// et sert de clé aux dictionnaires des autres langues (français → langue). Texte non traduit : affiché en français.
import { ctx, saveHist, saveProgs, set } from './store.js';

/** Les langues proposées, avec leur nom dans leur propre langue (Réglages › Langue et unités). */
export const LANGS = {fr: 'Français', en: 'English', de: 'Deutsch', es: 'Español', it: 'Italiano', pt: 'Português', nl: 'Nederlands', pl: 'Polski', ja: '日本語', zh: '简体中文'};
// format des nombres et des dates quand le téléphone ne parle pas la langue choisie : celui du pays de la langue
const LOC = {fr: 'fr-FR', en: 'en-US', de: 'de-DE', es: 'es-ES', it: 'it-IT', pt: 'pt-BR', nl: 'nl-NL', pl: 'pl-PL', ja: 'ja-JP', zh: 'zh-CN'};
// dictionnaires chargés à la demande : on ne télécharge que celui de sa langue (et l'anglais, qui le complète)
export const LOAD = {en: () => import('./lang/en.js').then(m => m.EN), de: () => import('./lang/de.js').then(m => m.DE), es: () => import('./lang/es.js').then(m => m.ES),
  it: () => import('./lang/it.js').then(m => m.IT), pt: () => import('./lang/pt.js').then(m => m.PT), nl: () => import('./lang/nl.js').then(m => m.NL),
  pl: () => import('./lang/pl.js').then(m => m.PL), ja: () => import('./lang/ja.js').then(m => m.JA), zh: () => import('./lang/zh.js').then(m => m.ZH)};
const DICTS = {};
export const L = {lang: 'fr', loc: 'fr-FR'};   // loc : format des nombres et des dates
// langue choisie dans les Réglages, sinon celle du téléphone (une des langues de l'appli, anglais sinon)
export function pickLang() {
  const nav = (navigator.language || 'fr').slice(0, 2).toLowerCase();
  L.lang = LANGS[set.lang] ? set.lang : LANGS[nav] ? nav : 'en';
  // format des nombres et des dates : celui du téléphone s'il parle la langue de l'appli (en-GB, es-MX…), sinon le pays de la langue
  L.loc = nav === L.lang && navigator.language ? navigator.language : LOC[L.lang];
  document.documentElement.lang = L.lang;
}
// texte d'une autre langue → texte français (parcours et séances enregistrés), pour les langues chargées
const BACK = {};
/** Charge le dictionnaire de la langue `l` et l'anglais ; sans réseau ni cache, l'appli reste en français. */
export async function loadLang(l = L.lang) {
  for (const k of l === 'fr' ? [] : new Set(['en', l])) if (!DICTS[k]) {
    try { DICTS[k] = await LOAD[k](); } catch { continue; }
    for (const [fr, x] of Object.entries(DICTS[k])) BACK[x] = fr;
  }
}
const norm = s => s.replace(/\s+/g, ' ');
// un texte pas encore traduit (anciens « Quoi de neuf ») s'affiche en anglais plutôt qu'en français
const look = k => L.lang === 'fr' ? undefined : DICTS[L.lang]?.[norm(k)] ?? DICTS.en?.[norm(k)];
/** Nom d'une ville du catalogue : son nom français, anglais, ou traduit (sinon l'anglais). */
export const cityLabel = c => L.lang === 'fr' ? c.label : L.lang === 'en' ? c.labelEn : DICTS[L.lang]?.[c.label] ?? c.labelEn;
// texte du code ; {nom} est remplacé par vars.nom
export const t = (fr, vars) => { const s = look(fr) ?? fr; return vars ? s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m) : s; };
// morceau de texte d'un écran : espaces autour conservés
const seg = s => { const k = s.trim(); const r = k && look(k); return r ? s.replace(k, r) : s; };
// écran HTML (texte entre les balises et attributs lus à voix haute ou affichés)
export const trHtml = h => L.lang === 'fr' ? h
  : h.replace(/(aria-label|placeholder|title|alt)="([^"]+)"/g, (m, a, s) => a + '="' + seg(s) + '"').replace(/>([^<]+)</g, (m, s) => '>' + seg(s) + '<');
// texte enregistré (parcours fournis, historique) dans une langue chargée : redonné dans la langue de l'appli
const fr = s => s && (BACK[s] ?? s);
export const retr = s => s && t(fr(s));
export const relang = progs => { for (const p of progs) { p.name = retr(p.name); for (const s of p.steps) s.say = retr(s.say); } };
/** Avant de changer de langue : parcours et historique enregistrés remis en français (la nouvelle langue les retraduit). */
export function toFrench() {
  for (const p of ctx.progs) { p.name = fr(p.name); for (const s of p.steps) s.say = fr(s.say); }
  for (const r of ctx.hist) r.name = fr(r.name);
  saveProgs(); saveHist();
}
// la page de l'appli (en-tête, onglets, dialogues), traduite une fois au démarrage, avant tout branchement
export function trShell() {
  if (L.lang === 'fr') return;
  document.body.innerHTML = trHtml(document.body.innerHTML);
  document.title = t(document.title);
}
