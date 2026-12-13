# Chantier : végétation régionale — palmiers, arbres d'alignement, buissons, jardinières

**Statut** : fait le 2026-12-13 dans Treadtrek (incréments 2 à 4) ; reste l'essai sur téléphone [human].
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/recette-visuelle-promenade.md` (ensemble : `docs/ville/generateur.md`)

<!-- scope
files:
  - ville/js/city/vegetation.js
  - ville/js/city/tree-assets.js
  - ville/js/city/tree-pack.js
  - ville/js/city/tree-instances.js
  - test/ville/city/vegetation.test.js
  - test/ville/city/tree-assets.test.js
  - test/ville/city/tree-pack.test.js
  - test/ville/city/tree-instances.test.js
  - test/ville/city/prepare-nature-pack.test.js
  - tools/ville/prepare-nature-pack.ts
  - ville/assets/quaternius-trees.json
  - ville/assets/PROVENANCE.md
  - ville/assets/quaternius-licence.txt
  - app/e2e/ville-riche.test.ts
  - docs/architecture.md
  - docs/features.md
-->

## 1. Besoin

Une végétation qui dise la région : palmiers et arbres bas en zone `golfe`, arbres d'alignement et jardinières en zone
`inde`, buissons, selon des **données de région** plutôt que du code par ville. Existant : quatre arbres `CommonTree` du pack
CC0 Quaternius, réduits à 413–454 triangles (`ville/assets/quaternius-trees.json`, ~300 Ko, provenance dans
`ville/assets/PROVENANCE.md`), lus par `ville/js/city/tree-pack.js` et posés par `ville/js/city/tree-instances.js` ; herbe, parcs, bois et haies en
surfaces dans `ville/js/city/vegetation.js` (150 surfaces, 200 haies au plus). Manquent : palmiers et essences régionales, buissons,
jardinières, une table région → essences avec repli, et un catalogue partagé (modèles + licence + poids) que les autres
composants de la recette peuvent aussi utiliser (`docs/intentions/rendu-jeu-video.md`).

## Critères d'acceptation

- Les essences d'une ville viennent de la table de sa région, avec repli « ailleurs » ; aucune essence n'est écrite par
  ville — `APP-003`
- Chaque modèle du catalogue a une provenance et une licence compatible (CC0 ou équivalent) consignées dans
  `ville/assets/PROVENANCE.md`, sans appel réseau pendant la marche — `APP-003`
- Un modèle manquant ou illisible est remplacé par un modèle de repli, sans casser la ville — `APP-003`
- Le placement est déterministe (graine OSM) et la végétation ne pousse jamais dans la zone tapis — `APP-001`
- La végétation s'efface tête baissée avec la ville — `APP-001`
- Les trois plateformes montrent les mêmes arbres, buissons et jardinières — `APP-015`
- La végétation de deux régions est reconnaissable au casque, images par seconde relevées [human] — `APP-015`

## Contrats modifiés

*(aucun)*

## 2. Hors périmètre

- Les règles d'alignement et d'espacement (`docs/projects/journal.md`) : ce chantier fournit les
  essences, pas la règle de placement.
- Le relief, l'ombrage, la météo et le vent animé.
- Les parcs et surfaces vertes issus d'OSM (déjà dans `ville/js/city/vegetation.js`), sauf leur couleur par région.

## 3. Contraintes

- Tout chantier touchant `app/` est HIGH ; `APP-001` reste un critère testé quand le rendu change.
- Un fichier de code reste sous 200 lignes (`QUA-001`) ; couverture à 100 % (`QUA-004`).
- Tout est donnée par région avec repli, jamais code propre à une ville ; un seul moteur ; mêmes contenus sur Quest, PC et
  tablette (`APP-015`).
- Champ **origine** : arbre relevé (`natural=tree` OSM) ou ajouté par règle.
- **Licence** : seuls des modèles CC0 (ou licence écrite compatible avec une redistribution dans le dépôt) ; le texte de
  licence est copié à côté, la mention écrite dans `ville/assets/PROVENANCE.md`. Le téléchargement d'un pack passe par le demandeur
  quand une vérification anti-robot l'exige ; l'archive reste hors du dépôt.
- **Poids** : modèles réduits (triangles, texture), poids de `ville/assets/` mesuré à chaque ajout ; pas de plafond chiffré
  imposé, mais un modèle de plus se justifie par la mesure (appels de rendu, mémoire).

## 4. Décisions

- 2026-11-07 : un **catalogue partagé** de modèles, des règles et des paramètres régionaux **en données**.
- 2026-11-07 : pas de budget chiffré par quartier ; la mesure reste exigée.

- 2026-11-12 : palmiers et essences indiennes : **autre pack CC0** (licence relue et consignée avant tout ajout au dépôt).
- 2026-11-12 : modèles préparés par **le même script paramétré** (`tools/ville/prepare-nature-pack.ts`).
- 2026-11-12 : jardinières et buissons : **formes produites par code**, comme les haies.
- 2026-11-12 : plafonds provisoires : **+5 Mo** pour `ville/assets/` et **environ 2000 instances** au casque, à ajuster après la mesure.

- 2026-12-13 (Treadtrek, agent, demandeur absent) : **palmiers produits par code** (`ville/js/city/palm.js`, environ 200
  triangles, sans texture) : le téléchargement automatique du Nature Kit de Kenney (CC0) a été refusé, le pack Quaternius est
  derrière une vérification anti-robot. Un pack CC0 de palmiers pourra les remplacer sans toucher au placement : il suffit
  d'ajouter ses variantes avec `essence: "palmier"` (table des essences en données).

## 5. Points à décider

Aucun : tranchés le 2026-11-12 (voir « Décisions »).

## 6. Incréments

- **Incrément 1 — source et licence** [human] : choisir les modèles, télécharger, vérifier la licence. Sortie : provenance
  écrite, points 1 à 4 tranchés.
- **Incrément 2 — table région → essences** [AI] : données, repli, lecture. Sortie : tests verts, `APP-003` passe.
- **Incrément 3 — modèles ajoutés et réduits** [AI] : script de préparation, poids relevé. Sortie : tests verts, poids noté.
- **Incrément 4 — jardinières, buissons, e2e** [AI] : placement, e2e tête baissée. Sortie : CI verte, `APP-001` passe.
- **Incrément 5 — jugement au casque** [human] : deux régions, images par seconde. Sortie : contrat `[human]` attesté.

## 7. Reprise

- **Dernier état (2026-12-13)** : fait dans Treadtrek, branche `ville-3d`.
  - Table région → essences dans `ville/assets/recette-regions.json` (champ `vegetation` : essences pondérées, densités des
    jardinières et des buissons), lue par `region-palette.js` (`vegetationOf`) avec repli quartier → région → « ailleurs » →
    moteur (`DEFAULT_VEGETATION`). Golfe : palmiers 3, feuillus 1 ; Inde : feuillus 4, palmiers 1 ; Italie : feuillus 5,
    palmiers 1 ; ailleurs : feuillus.
  - Essence tirée de la graine de chaque arbre (`essenceOf`, `tree-instances.js`), puis variante dans l'essence ; sans pack
    Quaternius, l'arbre simple tient lieu de feuillu (`regionalPack`, `props.js`).
  - Jardinières (bord du trottoir des rues) et buissons (jardins, parcs, pelouses) produits par code (`planters.js`), un seul
    maillage `jardinieres`, avec la ville riche seulement ; jamais sur le parcours, dans un bâtiment ou près d'un objet.
  - Poids de `ville/assets/` inchangé (rien d'ajouté) ; budget de maillages : +1 (`MAX_CITY_MESHES`).
  - Vérifié par capture (navigateur, format téléphone) : palmiers au souk Waqif, feuillus et quelques palmiers à Pune.
- **Prochaine étape** : [human] essai sur téléphone (deux régions, fluidité).
