// Historique des versions (Réglages › À propos) : toutes les nouveautés, la dernière version dépliée. Après une mise à jour, une
// pastille sur ⚙ et la ligne « À propos » l'annoncent, jusqu'à ce qu'on ouvre la page.
import { APP_V } from './config.js';
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { ctx, saveSet, set } from './store.js';

// nouveautés, de la plus récente à la plus ancienne, écrites en français (traduites à l'affichage).
// À chaque mise en ligne : ajouter en tête la nouvelle version (un test vérifie que la première est APP_V).
// Les dix plus récentes ici ; les plus anciennes dans news-old.js (y descendre la dernière quand on en ajoute une).
export const NEWS = [
  ['2.6.1', ['Appli plus légère à l\'ouverture : polices réduites aux caractères utilisés, image des salles allégée, et cartes des séances construites seulement quand on ouvre une salle. Moins de données et un accueil plus rapide.']],
  ['2.6.0', ['Treadtrek parle maintenant dix langues : en plus du français et de l\'anglais, l\'allemand, l\'espagnol, l\'italien, le portugais, le néerlandais, le polonais, le japonais et le chinois. Toute l\'appli (écrans, coach vocal, plans, villes et leurs descriptions), les dates, les nombres et les pages du site. Choix dans Réglages › Langue et unités, ou automatique selon la langue du téléphone.']],
  ['2.5.0', ['Grande traversée : une randonnée de plus d\'une heure se fait en plusieurs étapes. Avant de partir, choisis l\'étape du jour (30 min, 45 min, 1 h ou tout d\'un coup) ; à son terme la séance s\'arrête d\'elle-même et l\'endroit est gardé, la fois suivante tu repars de là. La carte de la randonnée montre l\'avancement (étape, km faits sur le total) et l\'arrivée est saluée. Une étape ne compte pas pour le meilleur temps.']],
  ['2.4.23', ['« Reprendre » ne propose plus une séance arrêtée dans ses toutes dernières minutes (le retour au calme) : elle compte comme allée au bout.']],
  ['2.4.22', ['Natural mood plus clair : chaque randonnée montre son terrain (Plat, Vallonné, Montagne), sa difficulté et « Faite ✓ » avec ton meilleur temps ; des filtres en pastilles (5 km ou moins, Plates, Vallonnées, Pas encore faites) ; toucher la carte la choisit, « Voir la carte », « Modifier » et « Supprimer » deviennent de petits boutons ; « Ajouter ma randonnée » (gpx.studio, import GPX) passe sous la liste, et « Mes randonnées importées » n\'apparaît que s\'il y en a.']],
  ['2.4.21', ['Training mood rangé : sur l\'accueil, un plan en cours n\'est plus qu\'une ligne « ▶ plan : séance du jour » sous le bonjour (sa carte n\'est plus sous les salles) ; dans la salle, le titre, une barre d\'avancement par semaine et les séances faites sur le total, les séances de la semaine avec leur difficulté et un ▶ sur la prochaine, les jours des rappels en pastilles, « Arrêter le plan » en petit lien. Sans plan, chaque plan est une carte : objectif, semaines, séances par semaine, niveau.']],
  ['2.4.20', ['Fitness mood plus clair : chaque séance montre sa difficulté (Facile, Moyenne, Soutenue), son type (Plat, Côtes, Intervalles, Montée progressive) et « Faite ✓ » ; des filtres en pastilles (30 min ou moins, Facile, Côtes, Pas encore faites) ; toucher la carte la choisit, « Modifier » devient un crayon ; « Créer ma séance » passe sous la liste. Éditeur : une étape par ligne, touchée elle s\'ouvre ; « Enregistrer » toujours visible, « Supprimer » mis à part.']],
  ['2.4.19', ['Premier lancement plus simple : sans Bluetooth, un encadré discret sur l\'accueil (au lieu du bandeau rouge partout), qu\'on range avec « Compris » ; « Essayer sans tapis » ouvre directement une première séance prête à démarrer ; à la première visite, le bonjour ne montre que l\'essentiel (profil, niveau et défi après la première séance) ; « Démarrer » sans tapis propose le simulateur. Les salles portent le nom de leur mood (« Fitness mood », « Séances à essayer »…), « Expérimental » disparaît et la salle Training a un vrai dessin.']],
  ['2.4.18', ['Séance en paysage rangée : le parcours tout en haut, la musique, l\'annonce et les commandes en dessous, les chiffres à droite ; « Retour aux parcours », les pas du jour et les options de la séance disparaissent pendant la séance. Le bouton d\'orientation propose l\'inverse de la position du téléphone (« Portrait » quand il est couché).']],
  ['2.4.17', ['Treadtrek déménage sur treadtrek.club. À l\'ancienne adresse, un encadré transfère d\'un appui tes séances, parcours, plan, villes et réglages vers la nouvelle (les musiques ajoutées depuis ton téléphone sont à réimporter). Si l\'appli est sur ton écran d\'accueil, réinstalle-la depuis treadtrek.club.', 'Marche ou course : à l\'accueil seulement tant que tu n\'as pas choisi ; ensuite le choix reste dans Moi › Profil.']],
];
const num = v => v.split('.').reduce((a, x) => a * 1000 + +x, 0);
// nouveautés pas encore vues. Toute première ouverture (ni version vue, ni séance) : rien, tout est nouveau.
export const unseen = () => !set.seenV && !ctx.hist.length ? [] : NEWS.filter(([v]) => num(v) > num(set.seenV || '0.0.0')).slice(0, 3);
const seen = () => { if (set.seenV !== APP_V) { set.seenV = APP_V; saveSet(); } };

/** Une mise à jour pas encore regardée : pastille sur ⚙ (sinon, version retenue sans rien montrer). */
export function newsBadge() {
  const fresh = unseen().length > 0; $('bset').classList.toggle('fresh', fresh);
  if (!fresh) seen();
  return fresh;
}
// les anciennes versions, téléchargées à l'ouverture de l'historique ; sans réseau ni cache, seulement les récentes
export const OLDNEWS = {load: () => import('./news-old.js').then(m => m.OLD)};
const list = all => all.map(([v, items], i) => '<details' + (i ? '' : ' open') + '><summary>' + esc(t('Version {v}', {v})) + '</summary><ul>' +
  items.map(x => '<li>' + esc(t(x)) + '</li>').join('') + '</ul></details>').join('');
/** L'historique, dans la page À propos ; l'ouvrir vaut lecture des nouveautés. Les récentes tout de suite, les anciennes ensuite. */
export async function renderHistory() {
  $('vhist').innerHTML = list(NEWS); seen(); $('bset').classList.remove('fresh');
  $('vhist').innerHTML = list([...NEWS, ...await OLDNEWS.load().catch(() => [])]);
}
