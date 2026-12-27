// Mise à jour de l'appli. Une nouvelle version télécharge d'abord ses fichiers (SHELL de sw.js, environ 135) : un bandeau l'annonce dès que
// son service worker s'installe (updatefound), avec son numéro dès qu'il le donne (message envoyé à l'installation), puis « Prête,
// redémarrage » quand elle prend la main, juste avant de recharger la page pour ne pas mélanger d'anciens et de nouveaux fichiers.
// Pendant ce temps un voile couvre l'appli (#updveil) : pas d'appui perdu dans une page qui va se recharger ; s'il ne se passe plus rien
// (installation échouée), il s'en va au bout d'une minute. Jamais pendant une séance : ni bandeau, ni voile, ni rechargement.
import { $ } from './dom.js';
import { t } from './i18n.js';
import { run } from './runstate.js';

/** Le temps de lire « Prête, redémarrage » avant le rechargement (ms). */
export const READY_MS = 800;
/** Au-delà, la mise à jour est tenue pour abandonnée : le voile et le bandeau disparaissent (ms). */
export const GIVEUP_MS = 60000;
let until = 0;   // l'heure où l'on renonce : chaque message la repousse (une minuterie trop tôt ne fait rien)
const show = on => { $('updbar').hidden = $('updveil').hidden = !on; };
const say = msg => { $('updbar').textContent = msg; show(!run.on); until = Date.now() + GIVEUP_MS; setTimeout(() => { if (Date.now() >= until) show(false); }, GIVEUP_MS); };
export function reloadOnUpdate() {
  const sw = navigator.serviceWorker, had = !!sw.controller;   // sans page déjà servie par un service worker : première installation, rien à annoncer
  sw.addEventListener('controllerchange', () => {
    if (!had) return;
    if (run.on) { show(false); return; }
    say(t('Prête, redémarrage…')); setTimeout(() => location.reload(), READY_MS);
  });
  sw.addEventListener('message', e => { if (had && e.data?.maj) say(t('Mise à jour vers la version {v}…', {v: e.data.maj})); });
}
/** L'enregistrement du service worker : une nouvelle version qui s'installe est annoncée (sans écraser son numéro, s'il est déjà là). */
export function watchUpdate(reg) {
  const found = () => { if (navigator.serviceWorker.controller && $('updbar').hidden) say(t('Mise à jour de l\'appli…')); };
  reg?.addEventListener('updatefound', found);
  if (reg?.installing) found();   // déjà en route avant la fin du démarrage : son signal est passé, le bandeau s'affiche quand même
}
