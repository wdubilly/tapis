# À faire

Liste des demandes en attente, tenue à jour à chaque version (dernière mise à jour : 2.2.4, le 2026-12-19).
Avant de coder : lire [AGENTS.md](../AGENTS.md) (200 lignes par fichier, couverture 100 %, une branche par sujet, accord avant de fusionner dans `main`).
Une ligne terminée s'enlève d'ici et devient une entrée de `src/news.js`.

## Villes en 3D

5. **Plusieurs types de parcours par ville** : court (~2 km), long (5 à 7 km), plat, avec D+. Une boucle de plus par type, tracée sur les rues
   avec `npm run city` ; chaque boucle a sa carte, ses km et son D+ (`climbM` dans `ville/data/villes.json`).
6. **Rendu**, toujours par les recettes de région (`ville/assets/recette-regions.json`), jamais par ville : route plus claire, hauts-fonds plus visibles,
   toits (faits : gyrophares qui clignotent en 2.1.63, pierre rose à Erevan en 2.1.68). La route plus claire de la région par défaut
   (`ailleurs`) ne change presque rien à l'écran : la surface d'asphalte domine ; à revoir avec le propriétaire, ville par ville.
7. **Bibliothèques de matières photo** devenues inutiles depuis la 2.1.58 : les supprimer, **seulement avec l'accord du propriétaire**.

## Nouvelles villes (décidé le 2026-12-19)

11. **À tracer sur le PC** (`npm run city`, OpenStreetMap n'est pas joignable depuis la session de Claude ; ensuite `npm run vignettes` et
    `node tools/captures-villes.mjs --villes <id>`). Impératives : **Londres** (Westminster), **Barcelone** (Gothique, Ramblas), **Lisbonne**
    (Alfama, Baixa), **Tokyo** (Shibuya ou Asakusa), **Amsterdam** (canaux), **Marrakech** (médina). Fortes : **Florence**, **Marseille**
    (Vieux-Port, Notre-Dame-de-la-Garde), **San Francisco**, **Dubrovnik** (remparts), **Miami** (Ocean Drive, Art déco). Francophones :
    **Bruxelles**, **Québec**, **Lyon** (Vieux-Lyon, Fourvière). Par où commencer : Londres, Lisbonne, Tokyo.
12. **Longueur des boucles** : pas de boucle fixe d'une heure. Entre 2 et 6 km, quelques courtes pour commencer, quelques longues en
    récompense : les villes se gagnent de la plus courte à la plus longue (unlock.js), et la durée se choisit à part (villes.js).
13. **Recettes de région à créer** (`ville/assets/recette-regions.json`) : Royaume-Uni, Espagne, Japon, Pays-Bas, Maghreb ; et une
    palette pastel pour Miami dans Amérique du Nord. Les autres villes de la liste ont déjà la leur.
14. **Varier les terrains** : des villes en montée (Lisbonne, San Francisco, Marseille, Lyon, Dubrovnik : le tapis suit la pente) et des
    villes plates (Amsterdam, Miami, Florence, Bruxelles : faites pour le fractionné). Sur chaque ville, une étiquette « Montée » ou
    « Plat · fractionné » d'après son dénivelé ; une séance par défaut plus fractionnée en plat, plus régulière en côte.
15. **Profil marche ou course** : fait en 2.2.2 (`src/gait.js`). Reste à faire : des phrases de coach propres à la course (foulée, souffle).

16. **Mon avatar** (intention du 2026-12-19, après le terrain et le coach de course) : dans le Profil, un éditeur du personnage de la
    ville 3D (`ville/js/pc/walker.js`, bâti en formes simples et en couleurs : STYLES) : couleurs de peau, cheveux, veste, pantalon, sac,
    chaussures (une dizaine de teintes chacune), coupe courte ou afro, barbe, lunettes, carrure, prénom sur le sac, aperçu qui tourne.
    Pas de modèle à télécharger. Plus tard : des tenues gagnées avec les niveaux. Coûteux, donc à éviter : coiffures, vêtements ou corps
    dessinés sur mesure.
17. **Coach de course** : des phrases de coureur (foulée, souffle) quand le profil court, et « tu passes à la course / tu reprends la
    marche » pour « Se mettre à la course » (aujourd'hui le coach dit encore « marche rapide » en courant).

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
