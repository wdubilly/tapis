// Déménagement de treadtrek.netlify.app vers treadtrek.club (2.4.17). Le téléphone range les données par adresse : ouverte à la
// nouvelle, l'appli repartirait de zéro. À l'ancienne, un encadré propose de tout transférer (séances, parcours, plan, villes
// débloquées, réglages : chaque clé « tapis.* ») : il ouvre la nouvelle adresse, qui annonce qu'elle est prête, et reçoit les données
// par message entre les deux pages (rien ne passe par un serveur ni par l'adresse). Seules ces deux adresses sont écoutées.
import { ask } from './dialog.js';
import { $ } from './dom.js';
import { t } from './i18n.js';

export const OLD = 'https://treadtrek.netlify.app', NEW = 'https://treadtrek.club';
const MINE = k => k.startsWith('tapis.');
const pack = st => Object.fromEntries(Object.keys(st).filter(MINE).map(k => [k, st.getItem(k)]));
const filled = st => (JSON.parse(st.getItem('tapis.history.v1') || '[]') || []).length > 0;

/** Ancienne adresse : l'encadré, puis l'envoi quand la nouvelle page est prête. */
function fromOld(env) {
  const st = env.store, done = st.getItem('tapis.moved');
  $('pmove').hidden = false;
  $('pmovet').textContent = done ? t('Tes données ont été transférées. Treadtrek continue sur treadtrek.club : ouvre-le, et réinstalle l\'appli depuis là si elle est sur ton écran d\'accueil.')
    : t('Treadtrek déménage sur treadtrek.club. Transfère tes séances, parcours, villes et réglages, puis continue là-bas (réinstalle l\'appli depuis là si elle est sur ton écran d\'accueil).');
  $('pmoveb').textContent = done ? t('Ouvrir treadtrek.club') : t('Transférer et ouvrir treadtrek.club');
  $('pmoveb').onclick = () => { const w = env.win.open(NEW + '/app?transfert', '_blank');
    env.win.addEventListener('message', e => { if (e.origin !== NEW || e.data?.type !== 'treadtrek-pret') return;
      w?.postMessage({type: 'treadtrek-donnees', data: pack(st)}, NEW); }); };
  env.win.addEventListener('message', e => { if (e.origin === NEW && e.data?.type === 'treadtrek-recu') { st.setItem('tapis.moved', String(Date.now())); fromOld(env); } });
}
/** Nouvelle adresse ouverte par l'ancienne : prête, puis les données reçues remplacent celles d'ici (après accord si elle en a déjà). */
function toNew(env) {
  env.win.addEventListener('message', async e => {
    if (e.origin !== OLD || e.data?.type !== 'treadtrek-donnees' || typeof e.data.data !== 'object') return;
    const st = env.store, d = e.data.data;
    if (filled(st) && !await ask(t('Remplacer les données de Treadtrek sur ce téléphone par celles de l\'ancienne adresse ?'), t('Remplacer'), t('Garder les miennes'))) return;
    for (const k of Object.keys(st).filter(MINE)) st.removeItem(k);
    for (const [k, v] of Object.entries(d)) if (MINE(k) && typeof v === 'string') st.setItem(k, v);
    e.source?.postMessage({type: 'treadtrek-recu'}, OLD); env.win.location.replace(env.win.location.pathname);   // sans ?transfert : pas de second envoi
  });
  env.win.opener.postMessage({type: 'treadtrek-pret'}, OLD);
}
export function initMove(env = {host: location.origin, search: location.search, win: window, store: localStorage}) {
  if (env.host === OLD) fromOld(env);
  else if (env.host === NEW && env.search === '?transfert' && env.win.opener) toNew(env);
}
