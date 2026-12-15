# Retours d'usage à traiter

Notes prises le 2026-12-15 (essai réel, ville 3D de Paris, tapis connecté). Rien n'est encore corrigé. Chaque point dit ce qui est
**constaté** (lu dans le code ou mesuré) et ce qui reste **à vérifier**. Les mettre en ordre : 1 et 2 gênent la marche, 3 et 4 le rendu, 5 est une idée.

## 1. Paris : la marche se bloque après environ 200 m

- Constaté : le tracé de Paris (`ville/data/paris.json`, boucle `paris-boucle.json`) existe ; au départ, un grand mur est dans l'axe de la vue
  (capture du 2026-12-15, Chrome sans carte graphique).
- À vérifier : si la boucle traverse un bâtiment ou si une jonction de tracé est mal raccordée vers 200 m ; si le blocage vient du marcheur
  (`ville/js/pc/glide.js`, avance de la ville à la vitesse donnée) ou de la distance reçue (`run.dist`, `Ct.sync` dans `src/display.js`).
- Piste de mesure : faire avancer la ville de Paris pas à pas dans un test (distance → position) et relever où la position cesse de bouger.

## 2. Vitesse et pente ramenées à celles du programme

- Constaté : `src/tick.js` ne rappelle la consigne de l'étape qu'au changement d'étape (`tgtOf`), avec un renvoi 3 s après (`setTimeout` →
  `applyTarget(run.s, run.i)`, qui reprend les valeurs courantes). `nudge` (`src/control.js`) garde la pente ajoutée à la main dans `run.tu`.
  La ville 3D rajoute la pente de la rue (`src/street-grade.js`, au plus un changement toutes les 4 s) et la zone cardio ajuste toutes les 40 s
  (`zoneCtl`).
- Non constaté : rien dans ce code ne remet la vitesse du programme « deux secondes après » un changement de l'utilisateur.
- À vérifier : le changement est-il fait avec les boutons de l'appli ou avec ceux du tapis ? Dans quel mode (ville, parcours, séance générée,
  zone cardio active) ? Le journal détaillé (réglage « Journal détaillé ») dira quelle consigne est envoyée et quand.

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
