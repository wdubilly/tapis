# Accessibilité : audit RGAA du 13 décembre 2026

Référentiel : RGAA 4.1 (critères WCAG 2.1 niveaux A et AA, plus WCAG 2.2 AA). Branche `ville-3d`, version 2.0.0.
Ce n'est pas un audit de conformité certifié : il combine un contrôle automatique complet et une relecture manuelle
ciblée. Les points non vérifiés sont listés à la fin.

## Méthode

- **Automatique** : axe-core 4.14 (Deque), règles WCAG 2.0/2.1/2.2 A et AA, puis règles de bonnes pratiques
  (titres, repères de page), dans Chromium au format téléphone (412 × 880).
- **Périmètre** : 27 écrans × 3 thèmes (Sombre, Nature, Énergique), soit 81 passages par série de règles.
  - Appli : Marcher, les trois modes (Ville, Randonnées, Parcours illustrés), lecteur de séance, éditeur de parcours,
    générateur de séance, fiche d'une randonnée, plan d'entraînement, fenêtre de dialogue, Médias, Historique, page
    du tapis, menu des réglages et ses neuf pages.
  - Site : présentation (fr et en), contact, mentions légales.
- **Manuel** : parcours complet au clavier (ordre, contour de focus), focus des panneaux, titres de page, langue,
  zoom, animations, alternatives des vues graphiques, panneau superposé sur la vidéo ou la ville.

## Résultat

Après corrections : **aucun défaut automatique**, hors une exception admise (voir plus bas). Le parcours au clavier
est logique (bandeau, contenu, barre du bas) et chaque élément actif montre un contour de focus.

## Défauts trouvés et corrigés

| Critère RGAA | Défaut | Correction |
|---|---|---|
| 3.2 contraste du texte | Thème Énergique : texte blanc sur l'accent rouge orangé, 3,1:1 (tous les boutons principaux, appli et site) | Accent foncé `#cf3618` : 5,0:1 |
| 3.2 | Bouton rouge (Stop, Supprimer), thème Sombre : blanc sur `#ff6b5b`, 2,8:1 | Texte foncé `#2a0905` : 6,6:1 ; texte blanc gardé dans les thèmes clairs (5,7 et 5,9:1) |
| 3.2 | Site, thème Nature : pied de page à 80 % d'opacité, 3,4 et 3,7:1 | Opacité retirée |
| 3.2 | Panneau « Ville en 3D » du lecteur, thèmes clairs : texte blanc sur fond crème, croix blanche sur blanc | Couleurs fixes accordées au fond sombre, contour de focus blanc |
| 11.1 étiquette des champs | Éditeur : champs des étapes (durée, vitesse, pente, commentaire) sans nom accessible | `aria-label` repris de l'étiquette visible |
| 2.5.3 WCAG (nom et texte visible) | « Dupliquer » affichait « ×2 », absent de son nom | Icône dessinée, nom « Dupliquer » |
| 8.6 titre de page | Le titre de l'onglet ne changeait pas d'un écran à l'autre | « Marcher · Treadtrek », « Réglages · Treadtrek »… |
| 12.7 lien d'évitement | Aucun moyen de sauter le bandeau | « Aller au contenu » (appli et site), visible au focus |
| 7.1 / 12.8 focus | Panneaux Ville et Musique : le focus restait sur le bouton d'ouverture | Focus sur le panneau à l'ouverture, retour au bouton à la fermeture |
| 13.8 mouvement | Repère de position de la carte : clignotement sans fin | Seulement si le système n'a pas demandé « réduire les animations » |
| 1.1 alternative | Vue 3D de la ville (toile WebGL) sans alternative | `role="img"` et `aria-label`, en français et en anglais |

## Exception admise

Le mot-symbole « tread**trek** » : « trek » en orange `#F28A2E` sur les thèmes clairs fait 2,2:1. C'est un logo,
exempté par le RGAA (critère 3.2, note) et par WCAG 1.4.3 (« logotypes »). Le nom de l'appli reste lisible : « tread »
est à fort contraste et le titre a un nom accessible « Treadtrek ».

## Non vérifié (à faire)

- **Lecteurs d'écran réels** : VoiceOver (iPhone) et TalkBack (Android), sur un téléphone. Les noms accessibles sont
  vérifiés par l'outil, pas leur annonce réelle ni les messages d'état pendant une séance.
- **Zoom à 200 % et texte agrandi** (10.4, 10.11, 10.12) : non mesurés écran par écran.
- **Médias de l'utilisateur** (thématique 4) : sous-titres et transcriptions dépendent des vidéos importées ou YouTube.
- **Carte MapLibre** : son nom accessible est maintenant « Carte » / « Map » selon la langue (`MAP_LOCALE`, `src/mapview.js`, version 2.1.18) ; l'annonce réelle reste à écouter sur un lecteur d'écran.
- **Séance en cours avec un vrai tapis** : annonces vocales et alertes vues seulement dans les tests.
- **Déclaration d'accessibilité** : non publiée. Elle n'est obligatoire que pour les services publics et les grandes
  entreprises, mais elle est recommandée ; ce document peut en servir de base.

## Refaire l'audit

Les outils de l'audit ne sont pas dans le dépôt (dépendance de développement évitée) : installer `axe-core` dans un
dossier à part, servir la racine du dépôt (`python3 -m http.server 8127`), ouvrir chaque écran par son adresse
(`app.html#reglages/profil`…) dans les trois thèmes (`tapis.settings.v1` → `ui`), recharger, puis lancer
`axe.run` avec les étiquettes `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, et `best-practice`.
