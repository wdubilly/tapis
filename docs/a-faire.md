# À faire

Liste des demandes en attente, tenue à jour à chaque version (dernière mise à jour : 2.1.59, le 2026-12-18).
Avant de coder : lire [AGENTS.md](../AGENTS.md) (200 lignes par fichier, couverture 100 %, une branche par sujet, accord avant de fusionner dans `main`).
Une ligne terminée s'enlève d'ici et devient une entrée de `src/news.js`.

## Lecteur de séance

1. **Jauges de temps** : le temps de l'étape et le temps restant deviennent des jauges, comme celles de la vitesse et de la pente
   (`src/display.js`, `views/run.html`, `css/media.css`). La couleur avance avec le temps ; le temps restant est un compte à rebours, sa jauge se vide.
2. **Prochaine étape** : écrire en petit, près de « étape n/N », le prochain changement du tapis (vitesse ou pente) avant qu'il arrive.
3. **Lecteur réduit** : la roue ⚙ (`.vopt`, `css/media.css`) recouvre la distance. Le plein écran est déjà corrigé en 2.1.59.

## Mise à jour de l'appli

14. **Indicateur de mise à jour** : à l'ouverture, une nouvelle version télécharge ses fichiers (`SHELL` de `sw.js`, environ 135) sans rien montrer,
    puis la page se recharge d'un coup (`src/update.js`, `controllerchange`) : on croit à un blocage. Afficher un bandeau « Mise à jour vers la
    version x… » dès que le nouveau service worker s'installe (`updatefound` sur l'enregistrement de `src/main.js`), puis « Prête, redémarrage »
    juste avant le rechargement. Jamais pendant une séance (déjà respecté par `run.on`).

## Villes en 3D

4. **Durée choisie par l'utilisateur** : par défaut, une boucle, avec sa durée toujours annoncée sur la carte de la ville (`src/villes.js`).
   - On peut forcer 20 min, 30 min… Plus court que la boucle : la carte ne montre que le morceau marché. Plus long : plusieurs boucles,
     la carte indique le nombre de tours.
   - Ou un **nombre de pas**, affiché avec une icône d'empreinte de pas (carte, choix de la durée, lecteur).
   - Une durée forcée remplace l'allongement automatique `refit` de la 2.1.59 (qui allonge un parcours trop court pour sa boucle).
5. **Plusieurs types de parcours par ville** : court (~2 km), long (5 à 7 km), plat, avec D+. Une boucle de plus par type, tracée sur les rues
   avec `npm run city` ; chaque boucle a sa carte, ses km et son D+ (`climbM` dans `ville/data/villes.json`).
6. **Rendu**, toujours par les recettes de région (`ville/assets/recette-regions.json`), jamais par ville : route plus claire, hauts-fonds plus visibles,
   toits, pierre rose à Erevan, gyrophares qui clignotent (aujourd'hui fixes, `ville/js/city/service-cars.js`).
7. **Bibliothèques de matières photo** devenues inutiles depuis la 2.1.58 : les supprimer, **seulement avec l'accord du propriétaire**.

## Musique

8. **Gérer sa playlist** : choisir, ordonner, retirer des morceaux, en partant des playlists existantes (voir `src/` et `music/`).

## En attente d'un retour

9. **Tapis « Treadmill Linker »** d'une autre personne : il lit les données mais n'obéit pas ; la prise de contrôle FTMS (code 0x00) reste sans réponse.
   Attendre son journal Bluetooth détaillé.
10. **Sur téléphone** : fluidité de la 3D, disparition du nom de rue, parcours New York allongé à environ 1 h.

## Idées plus anciennes

11. Un bouton « Proposer une ville » (sans collecter les parcours personnels).
12. Refaire les captures de la présentation.
13. Comptes utilisateurs.

## À ne pas reproposer

- Une appli Android (APK) : écartée, le propriétaire ne veut rien payer.
- Un chapeau pour drwil : refusé en 2.1.59 (il garde ses lunettes de soleil).
- Le tapis du propriétaire annonce toujours 0 % de pente mais suit les consignes : l'appli affiche la pente comptée, ce n'est pas un défaut à corriger.
