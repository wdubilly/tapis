# Plan de démarrage : se faire trouver, convaincre, ne perdre personne

Plan pour un agent IA (ou une personne). Chaque phase se suit dans l'ordre. Une phase se termine quand ses critères sont vérifiés et que
`npm run check` passe. Le nom de domaine vient **en dernier** (phase 8). Écrit le 2026-12-15.

## Règles pour l'agent

- Lire d'abord [AGENTS.md](../AGENTS.md) : 200 lignes par fichier, couverture 100 %, version à augmenter si l'appli change.
- Une branche par phase (`demarrage-1-audit`, …), jamais `main`. Demander l'accord avant de fusionner (la fusion publie).
- Mesurer avant et après. Ne jamais annoncer un gain non mesuré. Consigner les chiffres dans [audit-demarrage.md](audit-demarrage.md).
- Français partout (réponses, interface, commits) ; l'anglais reste à jour dans `en/` et `src/lang/`.
- Le tapis ne redémarre jamais seul après une coupure. Rien ne doit toucher ce point.
- Ne rien inventer : pas de faux avis, de fausses statistiques ni de captures retouchées. Les chiffres cités viennent du dépôt ou d'une mesure.
- En cas de doute sur un choix qui engage (nom, prix, texte commercial) : s'arrêter et demander.

## État de départ (constaté le 2026-12-15)

Déjà en place : page d'accueil FR/EN, `hreflang`, canonical, balises Open Graph et Twitter, données structurées (JSON-LD),
`sitemap.xml`, `robots.txt`, `llms.txt`, manifeste de PWA, service worker, audit d'accessibilité RGAA ([accessibilite.md](accessibilite.md)),
mesure d'audience Umami, captures d'écran dans `img/`. Domaine actuel : `treadtrek.netlify.app`.
À mesurer ou à faire : tout le reste ci-dessous.

## Phase 1 : mesurer (aucune modification de l'appli)

Objectif : une photo objective avant tout changement.
1. Lancer Lighthouse (mobile, 4G simulée) sur `/`, `/en/`, `/app`, `/contact.html` : performance, accessibilité, bonnes pratiques, SEO.
2. Relever les Core Web Vitals (LCP, CLS, INP), le poids transféré et le nombre de requêtes de chaque page.
3. Valider les données structurées, le plan du site et les `hreflang` (réciprocité FR ↔ EN).
4. Consigner le tout dans `docs/audit-demarrage.md`, avec la commande exacte pour refaire la mesure.

Critère : un tableau chiffré avant/après prêt à être complété, et la liste des problèmes classés par effet et par coût.

## Phase 2 : correctifs techniques rapides

Objectif : corriger ce que la phase 1 trouve de simple et de sûr.
- Plan du site : ajouter `legal.html` et `en/legal.html`, une date `lastmod`, les alternatives de langue.
- Images : formats modernes, dimensions fixes (CLS), `loading="lazy"` hors de l'écran, texte alternatif sur chaque image utile.
- Polices et scripts : précharger la police principale, `font-display: swap`, scripts tiers en `defer` (déjà le cas pour Umami).
- En-têtes de cache : fichiers à empreinte en `immutable`, pages en `no-cache` (voir `netlify.toml`).
- Titre et description uniques par page, longueurs correctes, aucun doublon.

Critère : les scores de la phase 1 ne baissent sur aucune page ; les gains sont chiffrés.

## Phase 3 : accessibilité

Objectif : finir ce que [accessibilite.md](accessibilite.md) laisse à vérifier.
- Contrastes AA sur tous les écrans (clair, sombre, nuit), cibles tactiles de 44 px minimum.
- Navigation au clavier complète, focus visible, ordre logique, pièges à focus dans les fenêtres.
- Libellés des boutons et des champs, `aria-live` pour les valeurs qui changent (vitesse, distance), lecteur d'écran sur un parcours complet.
- Respect de `prefers-reduced-motion` et `prefers-color-scheme`.

Critère : Lighthouse accessibilité ≥ 95 sur chaque page et audit RGAA relancé avec le résultat consigné.

## Phase 4 : page d'accueil qui convainc

Objectif : qu'un visiteur comprenne en 10 secondes ce que c'est, pour quel tapis, et comment essayer.
- Au-dessus de la ligne de flottaison : promesse en une phrase, une capture ou une courte vidéo de la ville 3D, un bouton « Essayer sans tapis ».
- Bloc « Compatibilité » : quels tapis (FTMS, Domyos, WalkingPad…), quels navigateurs (Chrome et Edge sur Android et PC ; pas Safari/iPhone :
  pas de Web Bluetooth). Dire la vérité sur ce qui est validé et ce qui est expérimental.
- Bloc « Comment ça marche » en trois étapes, bloc « Gratuit, sans compte, données sur l'appareil » (déjà vrai : le dire).
- Captures à jour de `img/`, avec texte alternatif ; une courte vidéo légère (pas de lecture automatique avec son).
- FAQ (compatibilité, vie privée, hors ligne, iPhone) ; réutiliser en données structurées `FAQPage` seulement si le texte est visible sur la page.

Critère : un test de lecture à froid (une personne ne connaissant pas l'appli) résume correctement l'offre en moins d'une minute.

## Phase 5 : premier lancement dans l'appli

Objectif : de l'ouverture à la première balade en moins de deux minutes.
- Écran d'accueil de l'appli : « J'ai un tapis » / « Essayer sans tapis » (le simulateur et le minuteur existent déjà).
- Si le navigateur ne gère pas le Bluetooth : message clair et mode d'essai proposé, pas une erreur.
- Connexion guidée : choix du tapis, test de compatibilité en lecture seule, résultat expliqué en mots simples.
- Première balade proposée d'office (courte, ville 3D ou parcours illustré), avec réglages par défaut raisonnables.
- Invite d'installation (PWA) après la première séance réussie, jamais à l'ouverture.

Critère : parcours testé de bout en bout avec le simulateur ; tests unitaires à 100 % ; texte traduit dans `src/lang/`.

## Phase 6 : référencement et contenu

Objectif : être trouvé sur ce que les gens cherchent.
- Pages dédiées, une par sujet réel : « Domyos et Bluetooth », « WalkingPad », « tapis FTMS compatibles », « marcher en ville 3D ».
  Contenu utile et vérifiable (tiré de [tapis-qz.md](tapis-qz.md)), pas de remplissage.
- Maillage interne entre ces pages et l'appli ; titres de niveau 1 uniques ; URL courtes en minuscules.
- Version anglaise de chaque page, `hreflang` réciproques, ajout au plan du site.
- Mise à jour de `llms.txt` ; déclaration du site dans Google Search Console et Bing Webmaster (action de la personne propriétaire).

Critère : pages indexées (suivi dans la Search Console) ; aucune page orpheline ; plan du site valide.

## Phase 7 : confiance, suivi et amélioration continue

- Pages légales et contact à jour (déjà présentes) ; mention claire des données (rien ne quitte l'appareil).
- Suivi des échecs de connexion au tapis et des erreurs, sans donnée personnelle ; tableau de bord Umami lu chaque semaine.
- Retours : lien « un problème avec mon tapis ? » qui prépare un message avec le modèle de tapis et le résultat du test de compatibilité.
- Relancer l'audit de la phase 1 après chaque lot et ajouter les chiffres à `audit-demarrage.md`.
- Planifier une revue mensuelle (Lighthouse, dépendances, liens, contrastes).

## Phase 8 : nom de domaine (en dernier)

À faire seulement quand les phases 1 à 7 sont stables.
1. Choisir et acheter le nom (décision de la personne propriétaire : nom, extension, bureau d'enregistrement). L'agent ne l'achète pas.
2. Brancher le domaine sur Netlify (DNS, HTTPS), garder `treadtrek.netlify.app` en redirection permanente (301) vers le nouveau nom.
3. Remplacer l'adresse partout : canonical, `hreflang`, Open Graph, JSON-LD, `sitemap.xml`, `robots.txt`, `llms.txt`, manifeste.
4. Ajouter le nouveau nom dans Umami (`data-domains`), la Search Console (déclarer le nouveau site et l'ancien changement d'adresse).
5. Vérifier : aucune boucle de redirection, certificat valide, service worker qui se met à jour, anciennes adresses qui redirigent.

Critère : tests et `npm run check` verts ; mesure Lighthouse inchangée ou meilleure ; recherche par l'ancien nom qui retombe sur le nouveau.

## Suivi (état au 2026-12-15, branches empilées, rien de fusionné)

| Phase | Branche | État |
|---|---|---|
| 1 Mesurer | `demarrage-1-audit` | faite : [audit-demarrage.md](audit-demarrage.md), 98 à 100 partout |
| 2 Correctifs techniques | `demarrage-2-technique` | faite : plan du site complété (pages légales, dates) et test de cohérence ; le reste était déjà bon |
| 3 Accessibilité | `demarrage-3-accessibilite` | faite pour ce qui se corrige par le code : nom accessible de la carte ; reste le lecteur d'écran réel (voir [accessibilite.md](accessibilite.md)) |
| 4 Page d'accueil | sans objet | déjà en place : promesse, compatibilité, iPhone/Bluefy, FAQ et FAQPage, captures. Rien à ajouter sans retour de visiteurs |
| 5 Premier lancement | `demarrage-3-accessibilite` | faite : carte « Première visite ? » (connecter son tapis, essayer sans tapis, plus tard), 2.1.18 |
| 6 Référencement et contenu | à faire | demande du contenu rédigé et vérifié (pages par marque de tapis) : à cadrer avec toi |
| 7 Confiance et suivi | à faire | Search Console et Umami demandent ton compte ; mesure de terrain à faire en ligne |
| 8 Nom de domaine | en dernier | décision et achat par toi |
