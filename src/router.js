// Petit routeur : l'onglet affiché est écrit dans l'adresse (…/#historique), pour que Précédent / Suivant
// et l'actualisation de la page fonctionnent ; l'éditeur ouvert y figure aussi (#parcours/modifier/<id>). Dièse plutôt que chemin : GitHub Pages ne sert que des fichiers.
export const ROUTES = {run:'seance', prog:'parcours', media:'medias', hist:'historique', dev:'tapis', reg:'reglages'};
const VIEWS = Object.fromEntries(Object.entries(ROUTES).map(([v, r]) => [r, v]));
export const HOME = 'prog';

const parts = hash => hash.replace(/^#\/?/, '').split('/');
// onglet de l'adresse (#parcours, #/parcours ou #Parcours) ; adresse vide ou inconnue : accueil
export const viewOf = hash => VIEWS[parts(hash)[0].toLowerCase()] || HOME;
// suite de l'adresse après l'onglet (#parcours/modifier/p12 → « modifier/p12 »), vide sinon
export const subOf = hash => parts(hash).slice(1).join('/');
// écrit l'onglet (et sa suite) dans l'adresse : nouvelle entrée d'historique, ou remplacement (démarrage, retour arrière) ;
// une entrée avec une suite est marquée {sub:true}, pour pouvoir la refermer par un retour arrière
export function toUrl(v, replace, sub = '') {
  const h = '#' + ROUTES[v] + (sub ? '/' + sub : '');
  if (location.hash !== h) history[replace ? 'replaceState' : 'pushState'](sub ? {sub:true} : null, '', h);
}
// referme la suite de l'adresse (#parcours/modifier/… → #parcours) : retour arrière si on l'avait ouverte, sinon remplacement
// then : suite à lancer une fois l'écran revenu (après le popstate du retour arrière, qui redessine l'écran)
export const leaveSub = (v, then) => {
  if (!history.state?.sub) { toUrl(v, true); then?.(); return; }
  let once = !then; if (then) addEventListener('popstate', () => { if (!once) { once = true; then(); } }, {once:true});
  history.back(); };
// Précédent / Suivant, ou adresse modifiée à la main (popstate couvre les deux) : on affiche ce que dit l'adresse
export const bindRouter = show => addEventListener('popstate', () => show(viewOf(location.hash), true, subOf(location.hash)));
