# Générateur de villes : ce qui améliorerait chaque étape

Carnet tenu au fil du travail (demande du 2026-12-13). Une section par étape ; chaque ligne est une piste, pas une décision.

## Étape 1 : moteur importé (2.0.0)
- Fluidité non mesurée sur téléphone : relever images par seconde, chauffe et batterie. C'est la priorité avant toute autre piste.
- (fait) Le ruban jaune et noir du casque est retiré : on marche sur le trottoir (`sidewalk-route.js`), du côté de conduite de la région, la boucle retournée si elle venait surtout face aux voitures.
- `walk.js` est le seul fichier hors couverture : un test de fumée en navigateur (capture comparée) le garderait honnête.
- (fait en gen-13) La lumière suit l'heure du téléphone, donc sombre le soir : réglage « Toujours de jour ».

## Étape 2 : commandes de fabrication
- `npm run city` dépend d'Overpass, Panoramax et ambientCG : un mode hors ligne (réponses mises en cache) rendrait les essais reproductibles.
- (fait en gen-12) La liste des villes de l'appli est lue du catalogue.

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
- (fait en gen-12) Hauteur par défaut d'une maison réglée par région.
- `building:part` (volumes détaillés d'OpenStreetMap) n'est pas lu : c'est ce qui donnerait les vraies silhouettes.
- Les plaques de noms sont couchées au sol, héritées du casque ; debout, ou en légende dans l'appli, elles se liraient mieux.

## gen-10 : eau et paysage
- Les ruisseaux et canaux notés en simple ligne (`waterway`) ne sont pas dessinés.
- La mer s'arrête au bord de l'extrait ; le brouillard le cache, sauf depuis un bord très proche.
- Une place piétonne est dessinée comme une rue large, en dents de scie : lire `area=yes` donnerait de vraies places (Navone).
- Une ligne de gratte-ciel lointains (West Bay) manque à l'horizon de la Corniche : emprise plus large, bâtiments hauts seulement.

## gen-11 : vie, piétons, sons
- Les personnages du pack sont trapus, à grosse tête : des silhouettes plus réalistes, habillées selon la région, changeraient le ton.
- Les sons sont synthétiques et sans direction : des enregistrements CC0 placés à gauche ou à droite seraient plus crédibles.
- Les figurants traversent les passants et les carrefours sans s'arrêter : feux, files et priorités manquent.
- À ajouter en données : vélos, bus, tramway, animaux, étals de marché.

## gen-12 : catalogue et régénération
- Overpass refuse une demande sur deux aux heures chargées : la commande devrait réessayer seule, avec une attente croissante.
- Paris pèse 2,6 Mo (0,4 Mo compressé) : découper l'extrait en tronçons chargés en marchant permettrait de longues promenades.
- Quatre villes sur sept n'ont pas leurs vraies couleurs, faute de photos : un jeton Mapillary réglerait la plupart des cas.
- Chaque carte de ville montre la même silhouette : une vignette capturée par la commande distinguerait les villes.
- Le parcours est plat : la pente réelle (relief déjà lu pour les randonnées) piloterait l'inclinaison du tapis, à Erevan surtout.
- Autour de Notre-Dame, le parcours passe du côté des tours sans la nef en vue : choisir les étapes pour leurs points de vue.

## gen-13 : effets et ambiance
- La qualité d'image se choisit à la main : la mesurer au premier lancement la réglerait seule.
- Pas de bruit de pluie, pas de gouttes au sol ; la pluie est tout ou rien (bruine, averse, brouillard, neige à prévoir).
- Les ombres s'arrêtent à 45 m et n'existent ni la nuit ni sous la pluie ; les lampadaires n'éclairent pas les passants.
- Les textures des murs arrivent une seconde après la ville : le mur est noir entre-temps, sa teinte unie serait mieux.

## Trottoir et sens de marche
- (fait) Changer de trottoir se fait droit, sur le passage piéton relevé le plus proche (30 m au plus), sinon droit sur place.
- Quand la boucle tourne à un carrefour et coupe une autre rue, la traversée suit encore l'angle du carrefour, parfois à quelques mètres du passage : il faudrait déformer le tracé lui-même.
- Les boucles aller-retour (Corniche, FC Road) font face aux voitures sur une moitié quoi qu'on fasse : la commande pourrait chercher un retour par une rue parallèle.
- Une voie sans trottoir relevé reçoit le nôtre sous les pas seulement : en poser un sur toute la longueur de la rue, de chaque côté.
- Retourner une boucle change l'ordre des étapes `--via` : la commande devrait choisir le sens dès la création et l'écrire dans la boucle.

## Habillage (styles)
- (fait) Le style est séparé du générateur (`ville/js/city/skin.js`) : surfaces, mobilier, arbres, figurants, rendu des couleurs. Seul « stylisé » existe.
- (fait) Banc et poubelle : modèles CC0 de loafbrr, convertis par `tools/ville/blender-mobilier.py` ; le mobilier qui gênait le chemin en est écarté.
- (fait) Lampadaire et panneau : modèles Kenney City Kit (Roads).
- Style stylisé à finir : textures avec relief, ciel qui éclaire, ombre au pied des murs.
- Style réaliste : à ajouter dans `SKINS`, réservé au profil « qualité », son pack téléchargé seulement si on le choisit.
- Réglage « Style » dans Réglages › Ville en 3D quand le second habillage existera.

## Lumière
- (fait) Ombres des passants et des voitures, vitres des façades détaillées allumées la nuit, horizon orangé au lever et au coucher, halos des lampadaires sur les trottoirs.
- (fait) Ciel en dégradé (zénith, horizon voilé repris par le brouillard), rebond chaud du sol, clair de lune froid la nuit, fenêtres allumées la nuit, ombres de contact sous arbres et lampadaires.
- (fait) Crépuscule : la lumière monte vite dès que le soleil passe l'horizon (heure dorée claire) ; le brouillard ne garde qu'un quart de l'orangé du ciel.

## Mobilier
- Les lampadaires modernes du pack loafbrr (12 m, anneau lumineux) conviendraient aux grandes avenues ; il faudrait que la lanterne et son halo suivent le modèle (aujourd'hui au bout d'un bras).
- Les armoires électriques du même pack habilleraient les trottoirs (une par carrefour, par exemple).
- Un objet écarté du chemin peut se retrouver contre un autre ou sur une chaussée voisine : vérifier sa nouvelle place.
- (fait) Feux tricolores relevés (`highway=traffic_signals`) et panneaux selon leur genre (stop, danger, sinon plaque de rue), ramenés de l'axe au bord de la chaussée, face aux voitures.
- Les feux ne s'allument pas encore la nuit (ni rouge ni vert) ; les panneaux d'interdiction (ronds) n'ont pas de modèle.
- (fait) Kenney Suburban : clôtures en planches le long des `barrier=fence` relevées (180 dans les sept villes), haies faites des buissons de sa jardinière, jardinière garnie.
- (fait) Haie taillée (90 cm, arêtes arrondies) ; cyprès Kenney, nouvelle essence pour l'Italie et le Caucase.
- Kenney City Kit (Roads) a aussi des cônes et barrières de chantier, une benne : à placer par règle.

## Figurants
- (fait) Ils ne fondent plus à 10 m de l'utilisateur (règle du casque) mais à 1,2 m ; au plafond du profil, le dernier admis s'efface sur 15 m.
- (fait) Ils tournent aux carrefours : leur trajet enchaîne les tronçons (tout droit ou en tournant, demi-tour seulement au bout d'une impasse), sur 1,2 km ou en boucle.
- (fait) Les voitures s'arrêtent aux feux relevés : cycle commun de 40 s, un axe puis l'autre, file d'attente de trois places.
- (fait) Découpe des tronçons aux bâtiments par grille de 40 m : Paris en 1 s au lieu de 3,3.
- Sans feu, aucune priorité : les voitures se croisent au carrefour sans céder le passage. Céder à droite (ou au stop) demanderait que les voitures se voient entre elles.
- Les feux ne changent pas de couleur à l'image : allumer le rouge ou le vert de chaque tête selon le cycle.
- Les passants traversent sans regarder les feux.

## Style réaliste
- Pack « City Environment Pack » (3dmodelscc0, CC0) reçu le 2026-12-13, décompressé chez le demandeur (Téléchargements, 133 Mo) : 11 modèles FBX/OBJ à textures photo (distributeur, boîte aux lettres, cabine, benne, cône, plot, caméra, climatiseur, château d'eau, banc, lampadaire). Réservé au style réaliste : la couleur par face du style stylisé en perdrait le détail.

## Lecteur
- (fait) Carte de la boucle dans le lecteur : tracé, position, nom de la rue (les plaques posées à plat se lisent mal).
- (fait) Noms peints au sol retirés (illisibles en marchant) : la carte du lecteur donne la rue et le monument tout proche.
- La carte ne tourne pas avec le marcheur (le nord reste en haut) : une flèche de direction aiderait à s'y retrouver.
- (fait) Sons de la ville retirés de l'appli : synthétisés (souffle de bruit, voix de klaxon et d'oiseau), ils gâchaient. Le moteur (`ville/js/xr/ambience-sound.js`) reste, sans réglage : à rebrancher avec de vrais enregistrements libres (CC0).
- (fait) Réglages de la ville dans le lecteur (bouton ⚙ sous la carte) ; rues autour du tracé sur la carte.
