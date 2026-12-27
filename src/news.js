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
  ['2.6.7', ['Ville en 3D : elle se charge plus vite. Poser la ville sur son relief prend trois fois moins de temps, et l\'écran reste moins longtemps figé avant le départ.', 'Historique plus rapide à ouvrir, même avec beaucoup de séances : dates et nombres sont écrits sans tout recalculer à chaque ligne.', 'Mise à jour : l\'appli est voilée le temps de la mise à jour et du redémarrage, pour qu\'aucun appui ne se perde.']],
  ['2.6.6', ['Statistiques anonymes : Treadtrek compte maintenant les séances lancées et terminées (leur type, leur durée arrondie) et le genre de tapis connecté, sans rien sur toi ni sur tes parcours. Ça aide à savoir ce qui sert vraiment.']],
  ['2.6.5', ['La ville en 3D n\'est plus « expérimentale » : elle est prête, sur l\'accueil de l\'appli comme sur le site.']],
  ['2.6.4', ['La basket à l\'éclair aussi en haut de l\'appli, avec la pastille de connexion du tapis sur son coin.']],
  ['2.6.3', ['La basket à l\'éclair partout : en haut des pages du site, dans le logo et dans l\'image qui accompagne un lien partagé.']],
  ['2.6.2', ['Nouvelle icône : une basket à l\'éclair sur fond de rayons, avec sa barre d\'XP, esprit jeu vidéo. Elle s\'affiche sur l\'écran d\'accueil du téléphone et dans l\'onglet du navigateur.']],
  ['2.6.1', ['Appli plus légère à l\'ouverture : polices réduites aux caractères utilisés, image des salles allégée, et cartes des séances construites seulement quand on ouvre une salle. Moins de données et un accueil plus rapide.']],
  ['2.6.0', ['Treadtrek parle maintenant dix langues : en plus du français et de l\'anglais, l\'allemand, l\'espagnol, l\'italien, le portugais, le néerlandais, le polonais, le japonais et le chinois. Toute l\'appli (écrans, coach vocal, plans, villes et leurs descriptions), les dates, les nombres et les pages du site. Choix dans Réglages › Langue et unités, ou automatique selon la langue du téléphone.']],
  ['2.5.0', ['Grande traversée : une randonnée de plus d\'une heure se fait en plusieurs étapes. Avant de partir, choisis l\'étape du jour (30 min, 45 min, 1 h ou tout d\'un coup) ; à son terme la séance s\'arrête d\'elle-même et l\'endroit est gardé, la fois suivante tu repars de là. La carte de la randonnée montre l\'avancement (étape, km faits sur le total) et l\'arrivée est saluée. Une étape ne compte pas pour le meilleur temps.']],
  ['2.4.23', ['« Reprendre » ne propose plus une séance arrêtée dans ses toutes dernières minutes (le retour au calme) : elle compte comme allée au bout.']],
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
