# Chantier : jalon de généralisation — Pune Vieille ville avec le même moteur que le souk Waqif

**Statut** : fait le 2026-12-13 dans Treadtrek (incréments 2 et 3) ; reste l'essai des deux quartiers sur téléphone [human].
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/recette-visuelle-promenade.md` (ensemble : `docs/ville/generateur.md`)

<!-- scope
files:
  - ville/js/city/region-palette.js
  - ville/js/city/facade-family.js
  - ville/js/city/facade-palettes.js
  - ville/js/city/souq.js
  - ville/js/city/material-library.js
  - ville/js/city/cities.js
  - ville/js/city/traffic-catalog.js
  - test/ville/city/souq.test.js
  - test/ville/city/facade-family.test.js
  - test/ville/city/facade-palettes.test.js
  - test/ville/city/cities.test.js
  - test/ville/city/traffic-catalog.test.js
  - ville/assets/figurants-catalogue.json
  - ville/assets/materials/pune-vieille-ville.json
  - ville/data/pune-vieille-ville.json
  - tools/ville/materials-areas.ts
  - app/e2e/ville-riche.test.ts
  - docs/architecture.md
  - docs/features.md
-->

## 1. Besoin

Prouver que le générateur est général : **Pune Vieille ville** (`ville/data/pune-vieille-ville.json`) est générée avec le
**même moteur** que le souk Waqif, **sans retouche de code**, en complétant seulement les paramètres de la région `inde`
(aujourd'hui provisoire : une palette dans `ville/js/city/region-palette.js`, familles de façades et figurants au repli). Le jalon de la
recette (`docs/intentions/recette-visuelle-promenade.md`) : deux quartiers très différents, ambiances reconnues d'emblée.
Existant : région `inde` détectée par `regionOf` ; palette de façades et tables de figurants provisoires ; aucune
bibliothèque de matériaux pour Pune (`LIBRARIES`), ni sols, végétation ou mobilier propres à la région. Manque : tous les
paramètres `inde` en données, et la preuve d'absence de code propre à une ville.

## Critères d'acceptation

- Les bâtiments de Pune Vieille ville viennent de l'extrait embarqué, avec l'attribution OpenStreetMap — `APP-003`
- Les façades de Pune utilisent les paramètres régionaux `inde` (famille, palette), déterministes, variées entre voisins,
  sans texture et réglées par le profil — `APP-008`
- Les matériaux de Pune viennent d'une bibliothèque en données ou du repli de région, appliqués automatiquement — `APP-012`
- Les figurants de Pune viennent des tables `inde` du catalogue (densités, côté de conduite), jamais devant l'utilisateur —
  `APP-014`
- Aucun fichier de `app/src/` ne cite Pune, Doha ou le souk par son nom pour décider d'un rendu (vérifié par recherche
  dans le dépôt, repli de région sinon) — `APP-012`
- Pune et le souk montrent la même chose sur Quest, PC et tablette — `APP-015`
- Tête baissée, tout s'efface et la zone tapis reste vide — `APP-001`
- Les deux quartiers sont reconnaissables au casque l'un de l'autre [human] — `APP-012`

## Contrats modifiés

*(aucun)*

## 2. Hors périmètre

- Pune FC Road et Doha Corniche : le catalogue complet vient après ce jalon (`docs/intentions/villes-a-parcourir.md`).
- Monuments, eau, piétons animés, sons, relief : composants de rang 5 de la recette.
- Toute nouvelle extraction OSM, toute ville nouvelle créée par `npm run city`.

## 3. Contraintes

- **Dépend des chantiers `docs/ville/gen-02-*` à `docs/ville/gen-07-*`** (format de la recette, sols, rez-de-chaussée,
  matériaux, placement, végétation) : ils doivent être livrés ; ce chantier ne les refait pas.
- Tout chantier touchant `app/` est HIGH ; `APP-001` reste un critère testé quand le rendu change.
- Un fichier de code reste sous 200 lignes (`QUA-001`), couverture à 100 % (`QUA-004`).
- Tout est donnée par ville ou par région, jamais code propre à une ville ; un seul moteur ; mêmes contenus sur Quest, PC
  et tablette (`APP-015`) ; si une retouche de code est nécessaire, c'est un **défaut du moteur** à rendre général, pas
  une exception, et le jalon n'est pas atteint tant qu'elle reste.
- Champ **origine** pour chaque donnée régionale : relevé (OSM, photo) ou ajouté par règle.
- Budget mesuré au casque (appels de rendu, poids des données), sans plafond imposé ; repli quand une donnée manque.

## 4. Décisions

- 2026-11-07 : jalon fixé : **souk Waqif et Pune Vieille ville**, même moteur, sans retouche de code.
- 2026-11-07 : paramètres régionaux complétés plutôt que des exceptions codées.

- 2026-11-07 : photos de référence de Pune : **Panoramax d'abord**, repli de région si insuffisant.
- 2026-11-07 : une retouche de code **généralisante** est acceptée pendant le jalon ; une exception propre à Pune est un
  échec.

- 2026-11-12 : valeurs `inde` : **valeurs par défaut posées pendant le chantier** (conduite à gauche, façades, sols, essences, mobilier, figurants), jugées ensuite au casque par le demandeur ; Panoramax reste la première source.

- 2026-12-13 (Treadtrek, agent, demandeur absent) : les bibliothèques de matériaux sont activées par un **index en données**
  (`ville/assets/materials/index.json`, tenu par `npm run materials:library`) au lieu de la table codée `LIBRARIES`, qui
  nommait le souk : retouche généralisante (décision du 2026-11-07). Rome, dont la bibliothèque existait, en profite.

## 5. Points à décider

Aucun : tranchés le 2026-11-12 (voir « Décisions »).

## 6. Incréments

- **Incrément 1 — références et valeurs `inde`** [human] : fournir ou valider les références. Sortie : points 1 et 2 tranchés.
- **Incrément 2 — paramètres régionaux en données** [AI] : palette, familles, figurants, matériaux, sans toucher au code.
  Sortie : tests verts, `git diff` limité aux données et tests.
- **Incrément 3 — preuve d'absence de code par ville** [AI] : test de non-régression et e2e Pune. Sortie : CI verte,
  `APP-001` et `APP-015` passent.
- **Incrément 4 — essai au casque des deux quartiers** [human] : comparer l'ambiance. Sortie : contrat `[human]` attesté.

## 7. Reprise

- **Dernier état (2026-12-13)** : fait dans Treadtrek, branche `ville-3d`.
  - Valeurs `inde` en données (`recette-regions.json`) : palette, façades `inde`, sols, figurants (conduite à gauche, deux-roues),
    végétation (gen-07). Gardées telles que posées le 2026-11-12, à juger sur téléphone.
  - Bibliothèque de Pune produite par la commande, sans code : `npm run materials:inventory -- pune-vieille-ville` (aucune photo
    Panoramax à moins de 30 m, Mapillary sans jeton) puis `npm run materials:library -- pune-vieille-ville` (couleurs provisoires
    de la région, textures CC0 d'ambientCG en KTX2, ~400 Ko) ; inscrite dans l'index, donc active dans l'appli.
  - Preuve d'absence de code par ville : `test/ville/city/sans-code-par-ville.test.js` (aucune chaîne de `ville/js` ne cite une
    ville du catalogue) ; `route/itineraries.js` (accueil du casque, qui nommait le souk par défaut) retiré.
  - Vérifié par capture (format téléphone, de jour) : murs de brique ocre de Pune, pierre de Rome, palmiers du souk.
  - Reste propre à l'appli (hors moteur) : la liste `VILLES` de `src/villes.js` (nom traduit, longueur de boucle).
- **Prochaine étape** : [human] comparer le souk et Pune sur téléphone ; avec un jeton Mapillary, relancer l'inventaire de
  Pune pour des couleurs relevées.
