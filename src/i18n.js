// Langue de l'appli. Le français est la référence : chaque texte est écrit en français dans le code et les écrans,
// et sert de clé aux dictionnaires des autres langues (français → langue). Texte non traduit : affiché en français.
import { EN } from './lang/en.js';
import { set } from './store.js';

const DICTS = {en: EN};
export const L = {lang: 'fr', loc: 'fr-FR'};   // loc : format des nombres et des dates
// langue choisie dans les Réglages, sinon celle du téléphone (français s'il le parle, anglais sinon)
export function pickLang() {
  L.lang = DICTS[set.lang] || set.lang === 'fr' ? set.lang : /^fr\b/i.test(navigator.language || 'fr') ? 'fr' : 'en';
  L.loc = L.lang === 'fr' ? 'fr-FR' : /^en\b/i.test(navigator.language) ? navigator.language : 'en-US';
  document.documentElement.lang = L.lang;
}
const norm = s => s.replace(/\s+/g, ' ');
const look = k => DICTS[L.lang]?.[norm(k)];
// texte du code ; {nom} est remplacé par vars.nom
export const t = (fr, vars) => { const s = look(fr) ?? fr; return vars ? s.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m) : s; };
// morceau de texte d'un écran : espaces autour conservés
const seg = s => { const k = s.trim(); const r = k && look(k); return r ? s.replace(k, r) : s; };
// écran HTML (texte entre les balises et attributs lus à voix haute ou affichés)
export const trHtml = h => L.lang === 'fr' ? h
  : h.replace(/(aria-label|placeholder|title|alt)="([^"]+)"/g, (m, a, s) => a + '="' + seg(s) + '"').replace(/>([^<]+)</g, (m, s) => '>' + seg(s) + '<');
// la page de l'appli (en-tête, onglets, dialogues), traduite une fois au démarrage, avant tout branchement
// texte enregistré (parcours fournis, historique) dans n'importe quelle langue : redonné dans la langue de l'appli
const BACK = Object.fromEntries(Object.values(DICTS).flatMap(d => Object.entries(d).map(([fr, x]) => [x, fr])));
export const retr = s => s && t(BACK[s] ?? s);
export const relang = progs => { for (const p of progs) { p.name = retr(p.name); for (const s of p.steps) s.say = retr(s.say); } };
export function trShell() {
  if (L.lang === 'fr') return;
  document.body.innerHTML = trHtml(document.body.innerHTML);
  document.title = t(document.title);
}
