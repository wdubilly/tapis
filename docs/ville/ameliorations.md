# Générateur de villes : ce qui améliorerait chaque étape

Carnet tenu au fil du travail (demande du 2026-12-13). Une section par étape ; chaque ligne est une piste, pas une décision.

## Étape 1 : moteur importé (1.3.0)
- Fluidité non mesurée sur téléphone : relever images par seconde et poids chargé par ville.
- `walk.js` est le seul fichier hors couverture : un test de fumée en navigateur (capture comparée) le garderait honnête.
- La ville affiche l'heure réelle du lieu : la nuit, l'image est sombre ; un réglage « toujours de jour » aiderait.

## Étape 2 : commandes de fabrication
- `npm run city` dépend d'Overpass, Panoramax et ambientCG : un mode hors ligne (réponses mises en cache) rendrait les essais reproductibles.
- La liste `VILLES` de `src/villes.js` double le catalogue `ville/data/villes.json` : la lire du catalogue supprimerait ce dernier geste à la main.

## gen-07 : végétation régionale
- Palmiers faits par code (téléchargement Kenney refusé) : un pack CC0 de palmiers, fourni à la main, serait plus crédible.
- Densités des jardinières et buissons posées sans mesure : à régler après essai.

## gen-08 : Pune Vieille ville
- Aucune photo Panoramax près du tracé : un jeton Mapillary donnerait des couleurs relevées au lieu de la palette de région.
- Les trois textures CC0 sont les mêmes partout : des textures propres à chaque région (latérite, brique, marbre) distingueraient mieux les villes.
- Le test « sans code par ville » écarte quelques mots génériques à la main : une liste tirée du catalogue serait plus sûre.

## gen-09 : repères (début du relevé, 2026-12-13)
- Les extraits gardent déjà la balise `building` : mosquées (souk 4, Corniche 3), temples (Pune 3+1), églises (Rome 78, basiliques 3), tours (Corniche 4).
  Une règle de forme (coupole, minaret, clocher, treillis) peut donc partir des données actuelles, sans réextraction.
- `amenity=place_of_worship` et `name` ne sont pas extraits : il faudra une réextraction (une seule pour gen-09 et gen-10).
