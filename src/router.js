// Petit routeur : l'onglet affiché est écrit dans l'adresse (…/#historique), pour que Précédent / Suivant
// et l'actualisation de la page fonctionnent. Dièse plutôt que chemin : GitHub Pages ne sert que des fichiers.
export const ROUTES = {run:'seance', prog:'parcours', media:'medias', hist:'historique', dev:'tapis', reg:'reglages'};
const VIEWS = Object.fromEntries(Object.entries(ROUTES).map(([v, r]) => [r, v]));
export const HOME = 'prog';

// onglet de l'adresse (#parcours, #/parcours ou #Parcours) ; adresse vide ou inconnue : accueil
export const viewOf = hash => VIEWS[hash.replace(/^#\/?/, '').toLowerCase()] || HOME;
// écrit l'onglet dans l'adresse : nouvelle entrée d'historique, ou remplacement (démarrage, retour arrière)
export function toUrl(v, replace) {
  const h = '#' + ROUTES[v];
  if (location.hash !== h) history[replace ? 'replaceState' : 'pushState'](null, '', h);
}
// Précédent / Suivant, ou adresse modifiée à la main (popstate couvre les deux) : on affiche l'onglet de l'adresse
export const bindRouter = show => addEventListener('popstate', () => show(viewOf(location.hash), true));
