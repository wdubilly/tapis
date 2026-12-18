# Documentation

Chaque document tient en moins de 200 lignes. Lire du plus général au plus précis.

| Niveau | Document | Contenu |
|---|---|---|
| 1 | [README](../README.md) | utilisation de l'appli, compatibilité, commandes |
| 1 | [AGENTS](../AGENTS.md) | règles et pièges pour les agents et contributeurs |
| 2 | [Structure du code](structure.md) | rôle de chaque fichier, une ligne par module |
| 1 | [À faire](a-faire.md) | demandes en attente, ce qui a été refusé, à lire avant de choisir une tâche |
| 2 | [Tests et couverture](tests.md) | lancer, écrire un test, faux navigateur |
| 3 | [Protocoles, stockage, formules](protocoles.md) | FTMS, protocole propriétaire, clés `localStorage`, calculs |
| 3 | [Tapis gérés par QZ](tapis-qz.md) | familles de protocoles des autres marques (Domyos, WalkingPad, FitShow, iFit…), priorités des prochains pilotes |
| 3 | [Ville en 3D et générateur](ville/README.md) | moteur repris de drwil_walk, commandes de fabrication, état des fiches gen-07 à gen-13 |
| 3 | [Plan de démarrage](plan-demarrage.md) | phases pour se faire trouver, convaincre et accueillir : audit, correctifs, accessibilité, accueil, référencement, nom de domaine |
| 3 | [Accessibilité (audit RGAA)](accessibilite.md) | méthode, défauts corrigés, exception du logo, ce qui reste à vérifier, refaire l'audit |

## Je veux…

- ajouter un écran : `views/`, `src/nav.js`, `src/main.js`, puis `sw.js`
- changer un calcul de calories : `src/energy.js` puis [formules](protocoles.md#formules)
- gérer un nouveau tapis : `src/connection.js` et un module comme `src/ftms.js`
- ajouter un parcours ou un plan : `src/courses.js`, `src/plans.js`
- voix d'homme pour le coach (en attente) : [voix-homme.md](voix-homme.md)
