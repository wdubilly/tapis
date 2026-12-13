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

## gen-09 : repères
- Formes génériques : le Panthéon, le musée d'Art islamique ou le Fanar (minaret en spirale) ne se reconnaissent qu'à leur place.
  Des modèles glTF CC0 pour 5 à 10 monuments choisis changeraient tout ; le champ `landmark` suffit pour les brancher.
- Sans hauteur relevée, une maison de Rome fait 7 m (vraies : 15 à 18 m). Une hauteur par défaut **par région** rendrait les rues plus justes.
- `building:part` (volumes détaillés d'OpenStreetMap) n'est pas lu : c'est ce qui donnerait les vraies silhouettes.
- Les plaques de noms sont couchées au sol, héritées du casque ; debout, ou en légende dans l'appli, elles se liraient mieux.

## gen-10 : eau et paysage
- Les ruisseaux et canaux notés en simple ligne (`waterway`) ne sont pas dessinés.
- La mer s'arrête au bord de l'extrait ; le brouillard le cache, sauf depuis un bord très proche.
- Une place piétonne est dessinée comme une rue large, en dents de scie : lire `area=yes` donnerait de vraies places (Navone).
- Une ligne de gratte-ciel lointains (West Bay) manque à l'horizon de la Corniche : emprise plus large, bâtiments hauts seulement.
