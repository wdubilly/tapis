# Retours d'usage à traiter

Notes prises le 2026-12-15 (essai réel, ville 3D de Paris, tapis connecté). Rien n'est encore corrigé. Chaque point dit ce qui est
**constaté** (lu dans le code ou mesuré) et ce qui reste **à vérifier**. Les mettre en ordre : 1 et 2 gênent la marche, 3 et 4 le rendu, 5 est une idée.

## 1. Paris : la marche se bloque après environ 200 m

- Constaté : le tracé de Paris (`ville/data/paris.json`, boucle `paris-boucle.json`) existe ; au départ, un grand mur est dans l'axe de la vue
  (capture du 2026-12-15, Chrome sans carte graphique).
- À vérifier : si la boucle traverse un bâtiment ou si une jonction de tracé est mal raccordée vers 200 m ; si le blocage vient du marcheur
  (`ville/js/pc/glide.js`, avance de la ville à la vitesse donnée) ou de la distance reçue (`run.dist`, `Ct.sync` dans `src/display.js`).
- Piste de mesure : faire avancer la ville de Paris pas à pas dans un test (distance → position) et relever où la position cesse de bouger.

## 2. Vitesse et pente ramenées à celles du programme (cause trouvée, corrigée en 2.1.19)

- Cause : l'appli renvoie `setSpeed(run.s)` et `setIncline` à chaque consigne (pente de la rue toutes les 4 s en ville avec relief, étape,
  zone cardio). Un réglage fait **sur le tapis** n'était pas connu de l'appli : la consigne suivante l'écrasait en quelques secondes.
- Correction : `src/adopt.js` reprend la vitesse et la pente du tapis quand sa mesure est stable depuis 3 s, que l'appli n'a rien envoyé depuis
  6 s et que l'écart dépasse 0,3 km/h ou 0,5 point. La pente reprise s'ajoute à la pente « à la main » (`run.tu`).
- Fait en 2.1.20 : la vitesse ajoutée à la main est gardée comme la pente (`run.su`, `run.tu`) d'une étape à l'autre, et la voix annonce les valeurs appliquées.
- Avant 2.1.20 : avec les boutons de l'**appli**, la pente ajoutée est gardée au changement d'étape et la vitesse ne l'est pas ; la voix annonce
  la pente du programme (3 %) alors que l'écran montre 4 % (programme + 1 ajouté). À décider : garder aussi un écart de vitesse, et annoncer
  la pente réellement appliquée.

## 3. Personnages qui marchent devant, trop près

- Constaté : ils changent de côté vite quand on les dépasse (leur position latérale se corrige pendant que la caméra passe).
- Idée : ne pas en placer à moins de ~12 m devant le marcheur et sur son axe, ou les ranger sur le bord du trottoir et figer leur côté
  tant qu'ils sont à moins de 6 m. À régler dans la création des passants (`ville/js/pc`, `profiles.js` : `maxPedestrians`).

## 4. Lumières de façade qui apparaissent au dernier moment

- À vérifier : si les vitres allumées sont créées par blocs de distance (chargement paresseux) ou masquées au-delà d'un rayon ; s'il s'agit
  du halo (profil Qualité, `ville/js/render/glow.js`) qui ne se déclenche qu'au seuil.
- Piste : agrandir le rayon de création ou les créer toutes au chargement et ne jouer que sur la visibilité.

## 5. Idée : un personnage qui marche (vue à la troisième personne)

- Aujourd'hui : vue entièrement subjective. Un marcheur animé derrière ou à côté de la caméra donnerait du mouvement.
- Coûts à peser : un modèle animé (ou un corps simple articulé au rythme des pas), une caméra plus reculée qui voit moins bien la rue, et
  une charge de plus pour le téléphone. À proposer comme option du réglage d'image, pas par défaut.

## Point 1 : suivi (2.1.23)

- Mesuré sur `paris-boucle.json` : la marche simulée avance sans s'arrêter (distance affichée = distance reçue jusqu'à 490 m et au-delà).
- Le tracé zigzague sur les 150 premiers mètres (parvis de Notre-Dame : tronçons de 1 à 8 m qui changent de cap de 90°) : le regard
  balayait jusqu'à 15° par mètre. La fenêtre de lissage du cap passe de 4 à 8 m (7° par mètre au plus).
- Cause du blocage réel **non confirmée** : à revérifier sur le tapis. Si la ville s'arrête quand même, noter la distance du compteur
  et si l'image bouge encore.
