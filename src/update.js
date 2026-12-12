// Quand une nouvelle version de l'appli prend la main, on recharge la page pour ne pas mélanger d'anciens et de nouveaux fichiers.
// Jamais pendant une séance : le rechargement attendra le prochain lancement.
import { run } from './runstate.js';

export function reloadOnUpdate() {
  const sw = navigator.serviceWorker, had = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (had && !run.on) location.reload(); });
}
