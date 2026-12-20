# À faire

Liste des demandes en attente, tenue à jour à chaque version (dernière mise à jour : 2.4.11, le 2026-12-20).
Avant de coder : lire [AGENTS.md](../AGENTS.md) (200 lignes par fichier, couverture 100 %, une branche par sujet, accord avant de fusionner dans `main`).
Une ligne terminée s'enlève d'ici et devient une entrée de `src/news.js`.

## Villes en 3D

5. **Plusieurs types de parcours par ville** : la boucle courte (~2 km) est faite en 2.4.0 dans 23 villes (entrées `variantOf`,
   `variant: "courte"` et `loop` de `ville/data/villes.json`, même extrait que la ville, tracées hors ligne sur ses rues, relief relu
   dans sa grille). Pas de boucle courte pour la Corniche, Erevan et Vidauban (pas de vraie boucle de 2 km dans l'extrait), ni pour les
   villes de moins de 2,8 km. Reste : la boucle longue (5 à 7 km), qui demande un extrait plus large, donc `npm run city` sur le PC.
6. **Rendu**, toujours par les recettes de région (`ville/assets/recette-regions.json`), jamais par ville : route plus claire, hauts-fonds plus visibles,
   toits (faits : gyrophares qui clignotent en 2.1.63, pierre rose à Erevan en 2.1.68). La route plus claire de la région par défaut
   (`ailleurs`) ne change presque rien à l'écran : la surface d'asphalte domine ; à revoir avec le propriétaire, ville par ville.
7. **Bibliothèques de matières photo** devenues inutiles depuis la 2.1.58 : les supprimer, **seulement avec l'accord du propriétaire**.

## Nouvelles villes (décidé le 2026-12-19)

11. **Nouvelles villes** : les quatorze de la liste du 2026-12-19 sont tracées (Londres, Lisbonne, Tokyo, Barcelone, Amsterdam, Marrakech,
    Florence, Marseille, San Francisco, Dubrovnik, Miami, Bruxelles, Québec, Lyon). `npm run city` marche depuis la session de Claude
    sur le PC, hors bac à sable ; deux villes à la fois au plus (Panoramax répond 429 au-delà). Reste : les regarder sur téléphone et
    refaire au besoin une capture face à un mur (`node tools/captures-villes.mjs --villes <id> --km 0.3`).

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

