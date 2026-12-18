# À faire

Liste des demandes en attente, tenue à jour à chaque version (dernière mise à jour : 2.1.69, le 2026-12-18).
Avant de coder : lire [AGENTS.md](../AGENTS.md) (200 lignes par fichier, couverture 100 %, une branche par sujet, accord avant de fusionner dans `main`).
Une ligne terminée s'enlève d'ici et devient une entrée de `src/news.js`.

## Villes en 3D

5. **Plusieurs types de parcours par ville** : court (~2 km), long (5 à 7 km), plat, avec D+. Une boucle de plus par type, tracée sur les rues
   avec `npm run city` ; chaque boucle a sa carte, ses km et son D+ (`climbM` dans `ville/data/villes.json`).
6. **Rendu**, toujours par les recettes de région (`ville/assets/recette-regions.json`), jamais par ville : route plus claire, hauts-fonds plus visibles,
   toits (faits : gyrophares qui clignotent en 2.1.63, pierre rose à Erevan en 2.1.68). La route plus claire de la région par défaut
   (`ailleurs`) ne change presque rien à l'écran : la surface d'asphalte domine ; à revoir avec le propriétaire, ville par ville.
7. **Bibliothèques de matières photo** devenues inutiles depuis la 2.1.58 : les supprimer, **seulement avec l'accord du propriétaire**.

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
