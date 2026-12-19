# Régions de la ville 3D

Retour : [Ville en 3D](README.md)

Tout ce qui est propre à une région (teintes, matières, ciel, végétation, figurants, décor) est une **donnée** ; aucune ville n'a de code.

## Comment une ville trouve sa région

1. `regionOf(origin)` (`ville/js/city/facade-family.js`) lit le **point de départ** du tracé (longitude, latitude) dans une liste de
   fenêtres de latitude et de longitude (`REGION_WINDOWS`) : la première qui le contient l'emporte, sinon « ailleurs ».
   Une région peut avoir plusieurs fenêtres (Royaume-Uni, Espagne, Japon, Maghreb) pour ne pas déborder sur ses voisines.
2. Un **quartier** (`districts` de la recette, avec `bounds` et `region`) peut surcharger sa région sur une petite emprise
   (souk Waqif, Vieille ville de Pune), sans code.
3. La recette (`recipeFor`, `ville/js/city/region-palette.js`) prend chaque champ du quartier, sinon de la région, sinon d'« ailleurs ».

La recette est en deux fichiers réunis au chargement (`RECIPE_DATA`), pour rester sous 200 lignes :
`ville/assets/recette-regions.json` (régions d'origine, quartiers) et `ville/assets/recette-regions-suite.json` (régions ajoutées ;
y mettre les suivantes). Les détails de façade (encadrements, vitres, volets, portes) sont dans `ville/assets/jeux-facades.json`,
nommés par `facadeSet`. Le haut des bâtiments (`TOPS`, `building-tops.js`) et la part de boutiques (`SHOP_RULES`, `shop-rules.js`)
restent des tables du code, avec repli sur « ailleurs ».

## Les régions

| Région | Zone | Villes (faites ou prévues) | Caractère |
|---|---|---|---|
| `provence` | Camargue → Alpes-Maritimes | Vidauban, Marseille | seule à avoir la famille provençale |
| `france-nord` | France hors Provence (deux fenêtres : le nord et le centre), Belgique | Paris, Lyon, Bruxelles | zinc, pierre, brique |
| `italie` | Italie, côte croate | Rome, Venise, Florence, Cisterna, Porto San Giorgio, Dubrovnik | coupoles, tuiles |
| `balkans` | Monténégro, Serbie, Kosovo, Macédoine du Nord | Podgorica | |
| `portugal` | Portugal continental | Porto, Viana do Castelo, Lisbonne | azulejos |
| `caucase` | Arménie, Géorgie, Azerbaïdjan | Erevan | tuf rose |
| `inde` | Inde | Pune | rickshaws, conduite à gauche |
| `golfe` | péninsule Arabique | Doha | moucharabiehs |
| `ocean-indien` | Maurice, La Réunion, Madagascar… | Port-Louis | varangues, conduite à gauche |
| `amerique-nord` | États-Unis, Canada | Manhattan, San Francisco, Québec | brique, escaliers de secours |
| `royaume-uni` | îles Britanniques | Londres | brique brun-rouge et jaune (`briques`), pierre de Portland, ardoise, ciel gris, conduite à gauche |
| `espagne` | Espagne, Baléares | Barcelone | enduits ocre et sable, pierre dorée, tuiles, persiennes vertes |
| `japon` | Kyushu, Honshu, Shikoku, Hokkaido, Okinawa | Tokyo | enduits clairs, béton, bois, enseignes, végétation taillée, conduite à gauche |
| `pays-bas` | Pays-Bas | Amsterdam | brique sombre (`briques`), encadrements blancs, pignons, eau de canal, vélos |
| `maghreb` | Maroc, Algérie, Tunisie | Marrakech | enduit ocre-rouge, palmiers ; façades du jeu `golfe` |
| `floride` | Floride (avant `amerique-nord`) | Miami | pastels Art déco, palmiers, plages, police des États-Unis |
| `ailleurs` | tout le reste | | repli, porte tous les champs |

`batiments.briques` (facultatif) donne les teintes de la brique de la région ; sans lui, la brique garde sa terre cuite.

## Tracer une ville d'une nouvelle région

Rien à coder : `npm run city -- <identifiant> --depart lat,lon …` ; la région vient du départ. Vérifier ensuite :

- la note de couleurs de la commande nomme la bonne région (« palette de la région « … » ») ;
- si un quartier doit différer (South Beach à Miami, médina de Marrakech), l'ajouter dans `districts` avec `bounds` et `region` ;
- les teintes sont des règles (`"origin":"regle"`) à juger sur téléphone : les ajuster dans la recette, jamais dans le code.
