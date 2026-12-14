// Partage anonyme des ressentis (option, coupée par défaut : Réglages › Mes données) pour améliorer les programmes de Treadtrek.
// Au plus une fois par semaine, les ressentis notés depuis le dernier envoi partent au formulaire Netlify « ressentis » :
// seulement pour les parcours, villes et plans fournis par Treadtrek (r.ref), avec la durée arrondie et la version de l'appli.
// Jamais : profil, cœur, poids, parcours importés ou créés (leur nom ou leur tracé pourrait dire où vit la personne).
import { APP_V } from './config.js';
import { $ } from './dom.js';
import { PARCOURS, BASIC } from './courses.js';
import { ctx, load, save, saveSet, set } from './store.js';

export const SHARE_EVERY_MS = 7 * 864e5, KEY = 'tapis.feelshare';
/** La référence partageable d'un parcours : ville, séance d'un plan, parcours fourni ; rien pour ceux de l'utilisateur. */
export function refOf(p, planKey) {
  if (p.city) return 'ville:' + p.city;
  if (planKey && ctx.plan) return 'plan:' + ctx.plan.id + ':' + planKey;
  return [...PARCOURS(), ...BASIC()].some(x => x.id === p.id) ? 'parcours:' + p.id : '';
}
/** Lignes envoyées : référence ; ressenti (1 facile à 4 trop dur) ; durée arrondie à 5 min. */
export const lines = rows => rows.map(r => [r.ref, r.feel, Math.round(r.dur / 300) * 5].join(';')).join('\n');
export async function shareFeels(post = fetch, now = Date.now()) {
  if (!set.shareFeel) return false;
  const st = load(KEY, {at: 0, upto: 0}); if (now - st.at < SHARE_EVERY_MS) return false;
  const rows = ctx.hist.filter(r => r.feel && r.ref && r.at > st.upto); if (!rows.length) return false;
  try {
    const r = await post('/', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({'form-name': 'ressentis', ressentis: 'v' + APP_V + '\n' + lines(rows)}).toString()});
    if (!r.ok) return false;
  } catch { return false; }
  save(KEY, {at: now, upto: Math.max(...rows.map(r => r.at))}); return true;
}
export function bindFeelShare() {
  $('lfeelshare').checked = !!set.shareFeel;
  $('lfeelshare').onchange = e => { set.shareFeel = e.target.checked; saveSet(); };
}
