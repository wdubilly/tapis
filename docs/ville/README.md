# Ville en 3D et générateur de villes — état

Repris du projet drwil_walk (casque Meta Quest 3, archivé) le 2026-12-13 : le moteur qui affiche une ville OpenStreetMap en 3D,
et le générateur qui fabrique une ville à partir d'une emprise et d'un tracé. La partie casque (WebXR, zone du tapis, fondu
tête baissée, panneau au casque) n'est pas reprise : dans Treadtrek, la ville s'affiche dans le cadre de la séance.

## Où est quoi

| Dans drwil_walk | Dans Treadtrek | Langage |
|---|---|---|
| `app/src/city`, `route`, `render`, `pc/look.ts`, `xr/ambience*`, `xr/trees-load` | `ville/js/…` (même arborescence) | JavaScript |
| `app/scripts/*.ts` (commandes de fabrication, sur le PC) | `tools/ville/*.ts` | TypeScript, lancé tel quel par Node (types effacés) |
| `app/src/city/{zip-read,gltf-read,mesh-simplify}.ts` (lus par les commandes seulement) | `tools/ville/` | TypeScript |
| `app/data/` (villes extraites, boucles, `villes.json`) | `ville/data/` | données |
| `app/assets/` (arbres, figurants, matériaux, licences, `PROVENANCE.md`) | `ville/assets/` | données |
| tests vitest `*.test.ts` | `test/ville/**/*.test.js` sur `node:test`, via `test/helpers/vitest.js` | JavaScript |
| `docs/projects/gen-07…13`, `docs/intentions/generateur-ville-complet.md` | `docs/ville/gen-07…13`, `docs/ville/generateur.md` | fiches |

Branchement dans l'appli : `src/villes.js` (villes proposées, parcours créé au choix), `src/cityview.js` (cadre de la séance,
chargement à la demande), `ville/js/walk.js` (rendu WebGL ; seul fichier hors couverture, décision du 2026-12-13).
En ligne, `tools/build.mjs` regroupe `ville/js/walk.js` et three.js à part (`dist/ville/js/`, un morceau par ville) ; en
développement, `app.html` trouve three.js par sa carte d'import (`node_modules/three`).

## Règles

- Couverture 100 % sur `ville/js` (sauf `walk.js`) et `tools/ville` ; 200 lignes par fichier, `.ts` compris.
- Une ville est **une donnée** (`ville/data/villes.json`) : aucun code propre à une ville, un seul moteur, repli par région
  (liste des régions et rattachement d'une ville : [regions.md](regions.md)).
- Rien n'est téléchargé pendant la marche hors des fichiers de l'appli ; le réseau (Overpass, Panoramax, Mapillary,
  ambientCG) ne sert qu'aux commandes de fabrication, sur le PC.
- Licences : extraits OpenStreetMap (ODbL, mention « © OpenStreetMap » dans le cadre) ; modèles 3D CC0 seulement, licence
  copiée à côté et provenance dans `ville/assets/PROVENANCE.md`.
- Les contrats APP-xxx cités par les fiches sont ceux de drwil_walk (`docs/contracts.md` du dépôt archivé) ; ceux du casque
  (APP-001 zone tapis et fondu, APP-004, APP-005) ne s'appliquent plus. APP-003 (données et attribution), APP-006 (profils),
  APP-008 (façades) et APP-015 (mêmes contenus partout) restent la référence.

## Commandes (depuis la racine du dépôt)

```
npm run city -- <identifiant> [--nom … --emprise s,o,n,e --depart lat,lon --arrivee lat,lon]   # extrait, boucle, couleurs, matériaux
npm run materials:inventory -- <identifiant>    # photos de rue autour du tracé (MAPILLARY_TOKEN facultatif)
npm run materials:library -- <identifiant>      # bibliothèque de matériaux à partir de l'inventaire
```

Elles s'exécutent dans `ville/` : les chemins `data/…` et `assets/…` des commandes y désignent `ville/data` et `ville/assets`.
Une bibliothèque de matériaux s'active seule (index `ville/assets/materials/index.json`, tenu par la commande). Une nouvelle
ville apparaît dans l'appli sans code : `src/villes.js` lit le catalogue (`--libelle`, `--libelle-en`, longueur de la boucle).
Overpass répond souvent « serveur plein » (502) : relancer la commande ; en cas d'échec, rien n'est écrit.

## Où on en est

| Étape | État |
|---|---|
| 1. Moteur et villes dans la séance (version 2.0.0) | fait le 2026-12-13, branche `ville-3d` |
| 2. Commandes de fabrication dans `tools/ville/`, ce document | fait le 2026-12-13 |
| gen-07 végétation régionale | fait le 2026-12-13 (palmiers par code, jardinières, buissons) ; essai sur téléphone à faire |
| (carnet) | pistes d'amélioration par étape : `ameliorations.md` |
| gen-08 Pune Vieille ville avec le même moteur | fait le 2026-12-13 (matériaux par la commande, index en données, test sans code par ville) ; essai sur téléphone à faire |
| gen-09 repères (temples, mosquées, églises, tours, forts, fontaines) | fait le 2026-12-13 (formes par code, bâtiments en relation lus) ; essai sur téléphone à faire |
| gen-10 eau (mer, rivières, bassins, jetées, plages) | fait le 2026-12-13 ; essai sur téléphone à faire |
| gen-11 vie (figurants partout, marche, rickshaws, foule, sons) | fait le 2026-12-13 ; essai et écoute sur téléphone à faire |
| gen-12 catalogue (sept villes par la seule commande, Paris et Erevan ajoutées) | fait le 2026-12-13 ; essai sur téléphone à faire |
| gen-13 ambiance (pluie, ombres, lumière, qualité d'image) | fait le 2026-12-13 ; mesures sur téléphone à faire |

Les fiches gardent leur forme d'origine (besoin, critères, décisions, incréments, reprise) ; la section « Reprise » de
chacune dit le dernier état. Les jugements « au casque » deviennent des essais sur téléphone, par l'utilisateur.
