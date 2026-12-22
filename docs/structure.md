# Structure du code

Retour : [README](../README.md) · [Protocoles](protocoles.md) · [Tests](tests.md)

Règle du dépôt : **200 lignes au maximum par fichier**, code comme documentation (`npm run lines`). Seul `package-lock.json`, généré par npm, est exclu.

## Fichiers à la racine

| Fichier | Rôle |
|---|---|
| `app.html` | l'appli, servie sur `/app` : squelette de la page : en-tête, navigation, boîte de dialogue, `<script type="module" src="src/entry.js">` |
| `css/themes.css` | les 3 ambiances (variables de couleur, forme, police) |
| `css/app.css` | composants de base, en-tête, navigation |
| `css/run.css` | écran Séance (portrait et paysage) |
| `css/hist.css` | historique, objectifs, plan |
| `css/media.css` | vidéo, plein écran, musique |
| `views/*.html` | les cinq écrans (séance, parcours, médias, historique, tapis), chargés au démarrage |
| `sw.js` | service worker : réseau d'abord pour l'appli, cache en secours ; polices en cache ; musiques de Treadtrek (`tapis-musique`) et carte des randonnées (`tapis-carte`, 600 éléments max) et morceaux du moteur de la ville 3D (`tapis-ville`, 120 max) gardés d'une version à l'autre, sans nouveau téléchargement |
| `manifest.webmanifest`, `icon-*.png` | appli installable |
| `og.png`, `sitemap.xml`, `robots.txt` | référencement : image d'aperçu des liens partagés (1200 × 630), plan du site pour la Search Console ; titre, description et données structurées dans le `<head>` de `index.html` et `app.html` |
| mesure d'audience | script Umami Cloud dans `index.html` et `app.html` (site partagé avec un autre projet : filtrer par *Hostname* `treadtrek.club`) ; `data-domains` : rien n'est compté en local ni ailleurs ; les onglets (`#…`) comptent comme des pages |
| `fonts/`, `css/fonts.css` | polices hébergées avec l'appli (Inter, Space Grotesk, Bricolage Grotesque, Fraunces ; sous-ensemble latin ; licence `fonts/OFL.txt`) : aucune requête vers Google |
| `en/`, `de/`, `es/`, `it/`, `pt/`, `nl/`, `pl/`, `ja/`, `zh/` | pages du site dans les neuf autres langues (`/en/`…), faites d'après les pages anglaises, liées entre elles par `hreflang` et dans `sitemap.xml` |
| `index.html`, `css/site.css`, `img/` | page de présentation à la racine du site, statique (sans JavaScript, sauf le renvoi vers l'appli d'un ancien lien `#onglet` ou de l'appli installée) : fonctions, compatibilité, questions fréquentes (données structurées FAQPage), captures d'écran |
| `netlify.toml` | hébergement Netlify (`treadtrek.club`) : publie `dist/` après `npm run build`, `/app` → `app.html`, en-têtes de cache et de sécurité |
| `tools/check-lines.mjs` | vérifie la limite de 200 lignes |
| `ville/`, `tools/ville/` | ville en 3D (moteur, données, commandes de fabrication) : voir [ville/README.md](ville/README.md) |
| `tools/captures-villes.mjs` | mini captures des villes en 3D, toutes dans une planche (`img/villes.webp`, ordre dans `ville/data/captures.json`), faites dans Chrome, site servi en local |
| `tools/vignettes.mjs` | vignettes des villes (`ville/data/vignettes.json`, la forme de chaque boucle) : `npm run vignettes` après `npm run city` |
| `tools/build.mjs` | version en ligne : copie le site dans `dist/`, regroupe les modules (esbuild) en `src/entry.js` et les feuilles de l'appli en `css/bundle.css`, adapte la liste du service worker |

Tout nouveau fichier de `src/` ou de `views/` doit être ajouté à la liste `SHELL` de `sw.js` (un test le vérifie).

## `src/` par thème

| Thème | Modules |
|---|---|
| Démarrage | `entry` (point d'entrée), `main` (`boot`, `start`), `views` (chargement des écrans), `nav`, `router` |
| État partagé | `store` (réglages, `ctx`, sauvegardes), `runstate` (séance en cours), `live` (mesures du tapis), `config` |
| Séance | `session` (démarrer, pause, arrêt), `tick` (boucle et coach), `control`, `zone` (zone cardio), `energy` (calories), `snapshot` (reprise après plantage), `resume`, `record`, `route-pace` (parcours : la position suit la distance marchée, temps restant selon la vitesse) |
| Parcours | `program`, `courses`, `editor`, `generator`, `gpx`, `geo`, `plan`, `plans`, `bind-editor`, `bind-gpx` |
| Appareils | `connection`, `ftms`, `proprio`, `families`, `drivers`, `domyos`, `sole`, `walkingpad`, `walkingpad-r2`, `lifespan`, `pafers`, `sim`, `hrsensor`, `bind-device` |
| Voix et sons | `voice`, `sound`, `music`, `bpm`, `video`, `mediadb`, `mediaview`, `bind-media`, `bind-voice` |
| Historique | `history`, `histview`, `tcx`, `backup` |
| Langue et unités | `i18n` (`t`, `trHtml`, `relang`), `lang/<langue>*` (un dictionnaire par langue, chargé à la demande), `units` (km ou miles) |
| Affichage | `display`, `hudopts` (panneau ⚙ du lecteur : mesures, commandes, audio), `scene`, `mapview`, `themes`, `dialog`, `log`, `dom`, `format`, `bind-run`, `bind-profile` |

## Principes

- Les modules sont des modules ES natifs : aucun outil de build, les fichiers sont servis tels quels par GitHub Pages.
- L'état partagé vit dans quelques objets (`ctx`, `set`, `run`, `live`) dont on ne remplace jamais la référence, seulement les champs.
- Les écrans HTML sont vides au chargement de la page ; `bind*` branche les boutons une fois les écrans insérés.

## Langue et unités

- Langue du téléphone si l'appli la parle (français, anglais, allemand, espagnol, italien, portugais, néerlandais, polonais, japonais, chinois), sinon l'anglais ; ou au choix dans ⚙ → Apparence (`set.lang`, puis rechargement).
- Le texte français sert de clé : `t('Texte français', {vars})`. Les écrans `views/*.html` et `app.html` sont traduits au chargement (`trHtml`). Les dictionnaires sont dans `src/lang/` (200 lignes chacun au plus, réunis par `en.js`, `de.js`…). `loadLang` ne télécharge que celui de la langue de l'appli et l'anglais, qui le complète : un texte absent s'affiche en anglais (seuls les anciens « Quoi de neuf » ne sont pas traduits). Changer de langue remet d'abord les parcours et l'historique en français (`toFrench`). Le service worker garde hors ligne, d'une version à l'autre, le dictionnaire déjà utilisé.
- Un test vérifie que chaque texte des écrans et chaque `t('…')` du code a sa traduction, avec les mêmes `{variables}`. Dans un fichier où `t` est le temps écoulé, on importe `t as tr`.
- Contenu fourni (parcours, plans, phrases du coach) : écrit en français, traduit à la création ; `relang` redonne au démarrage les parcours enregistrés dans la langue de l'appli.
- Unités : le tapis, les parcours et l'historique restent en km/h et en km. `units.js` convertit l'affichage, la saisie et les annonces en miles (Réglages, sinon automatiquement aux États-Unis et au Royaume-Uni). Champs de vitesse marqués `data-kmh` dans les écrans.

## Un module, une ligne

| Module (`src/…js`) | Rôle |
|---|---|
| `entry` | point d'entrée : lance `start()` |
| `main` | `boot()` : ordre de démarrage, service worker |
| `views` | charge les six écrans `views/*.html` ; une fois tout branché, les garde hors de la page jusqu'à leur première ouverture (page plus légère : EcoIndex A), puis les y laisse |
| `nav` | changement d'écran, onglets du bas et bouton ⚙ des réglages |
| `router` | l'onglet dans l'adresse (`#seance`, `#parcours`, `#medias`, `#historique`, `#tapis`, `#reglages`), et l'éditeur ouvert (`#parcours/modifier/<id>`) : Précédent / Suivant, actualisation |
| `countdown` | compte à rebours 3, 2, 1 avant le départ (réglable, annulable) |
| `transition` | compte à rebours 3, 2, 1 et annonce de la prochaine étape avant un changement |
| `share` | bouton « Partager l'appli » (feuille de partage ou copie du lien) |
| `update` | bandeau pendant le téléchargement d'une nouvelle version (son numéro envoyé par `sw.js`), puis « Prête, redémarrage » et rechargement quand elle prend la main (jamais en séance) |
| `appearance` | choix de l'ambiance (sombre, énergique, nature), mémorisé dans les réglages |
| `platform` | iPhone / Android : messages adaptés (Bluetooth, volume de la vidéo) |
| `orient` | paysage au démarrage d'une séance, bouton portrait/paysage |
| `store` | réglages, `ctx`, sauvegardes `localStorage` |
| `config` | version de l'appli |
| `runstate` | `run` : état de la séance en cours |
| `live` | mesures du tapis et du cœur |
| `session` | démarrer, pause, arrêt de la séance |
| `tick` | boucle seconde par seconde et annonces du coach |
| `control` | envoi vitesse et pente au tapis |
| `zone` | zone cardio et régulation |
| `energy` | calories, pas, repos |
| `snapshot` | sauvegarde et reprise après plantage |
| `resume` | reprise d'un long parcours GPX là où on l'avait arrêté |
| `record` | enregistre la séance terminée |
| `connection` | connexion, perte, reconnexion, simulateur |
| `ftms` | protocole standard FTMS |
| `families` | familles de tapis reconnues à leurs services (Domyos, WalkingPad, FitShow…), pour le dire et le rapport |
| `drivers` | choix du pilote d'un tapis non FTMS (services et nom Bluetooth) |
| `domyos`, `sole`, `walkingpad`, `walkingpad-r2`, `lifespan`, `pafers` | pilotes par marque, en validation (`exp`) |
| `proprio` | protocole propriétaire `0xFFF0` (expérimental) |
| `sim` | simulateur de tapis |
| `hrsensor` | ceinture ou montre cardio |
| `program` | durée, distance, dénivelé d'un parcours |
| `courses` | parcours fournis |
| `editor` | liste et éditeur de parcours (affichage) |
| `bind-editor` | boutons de l'éditeur, générateur, plans, suppression d'un parcours |
| `bind-gpx` | import GPX (fichier ou exemple) : parcours gardé tout de suite, réglages, aperçu de carte |
| `generator` | génère une séance |
| `gpx` | lit un GPX (relief lu dans les tuiles de terrain s'il manque) et le convertit en parcours |
| `geo` | distances, profil d'altitude, position sur le tracé |
| `terrain` | relief d'un tracé sans altitudes, lu dans les tuiles de terrain AWS (format Terrarium, zoom 12, interpolation entre pixels) |
| `plan` | plan d'entraînement en cours |
| `plans` | définition des plans |
| `history` | semaines, records, objectifs |
| `histview` | affichage de l'historique, courbes, export CSV |
| `tcx` | export TCX |
| `backup` | export et import de sauvegarde |
| `voice` | synthèse vocale du coach |
| `sound` | bips |
| `music` | lecteur : playlists de Treadtrek (mode = clé de `PL`, `lib` par défaut, lues depuis `music/`), rythme intégré, mes musiques ; pause de la musique seule (`hold`), précédent / suivant, choix d'un morceau (`pick`) |
| `playlists` | playlists fournies (`PL` : Trip hop `lib`, Boom bap `boom`) et `LIB`, tous leurs morceaux |
| `musicpanel` | liste de lecture de la séance (touche ♪) : playlist puis morceau |
| `bpm` | détection du tempo |
| `video` | vidéo fichier ou YouTube |
| `salles` | l'onglet Marcher en 4 salles, 4 moods (gaming, natural, fitness, training) : capture (`img/salles.webp`), défi, « Pour toi », niveau et série de jours ; `libhooks` les vide quand « Mes parcours » est ouvert |
| `unlock` | villes à gagner : une au départ, une de plus par niveau (1 XP par minute sur un vrai tapis) et par ville bouclée ; chacune se dépense sur la ville de son choix (`set.cityPicks`) ; `?drw` dans l'adresse ouvre toutes les villes pour les essayer |
| `gait` | marche, course ou « se mettre à la course » (profil) : les vitesses des parcours de marche à l'allure choisie, la vitesse de marche gardée (`s0`) |
| `avatar` | mon avatar : nuanciers, coupe, silhouette ; la silhouette 3D qu'en tire la ville |
| `bind-avatar` | l'atelier de l'avatar (Réglages › Ville en 3D) et son aperçu qui tourne |
| `sharecard` | le bilan d'une séance en image (1080 × 1350), partagé ou enregistré |
| `weekly` | le défi de la semaine : un par lundi, 60 XP s'il est réussi sur un vrai tapis |
| `traverse` | grande traversée : étape du jour, arrêt de la séance à son terme, avancement sur la carte, arrivée |
| `hikelist` | salle Natural : terrain, difficulté, « Faite ✓ » et meilleur temps, filtres en pastilles |
| `fitlist` | salle Fitness : difficulté et type lus dans les étapes, « Faite ✓ », filtres en pastilles |
| `chips` | les pastilles à toucher qui remplacent les listes déroulantes des pages de création (`.value`, `onchange` comme une liste) |
| `move` | le déménagement vers treadtrek.club : à l'ancienne adresse, transfert des clés « tapis.* » à la nouvelle par message entre les deux pages |
| `reminder` | le rappel de marche (Coach et séance) : jours et heure, Google Agenda ou fichier .ics, sur les briques de `plancal` |
| `tapmetrics` | ce que le tapis a compté lui-même (distance, calories, temps), gardé avec la séance pour l'historique |
| `cityabout` | un mot sur chaque ville en 3D (terrain, façon d'y marcher), écrit en français, traduit par les dictionnaires ; à écrire pour chaque nouvelle ville |
| `beltwatch` | tapis arrêté par lui-même : séance en pause ; relancé avec ses boutons : elle repart |
| `debug` | mode débogage : consigne de l'appli et mesure du tapis côte à côte, voix notée au journal |
| `runcoach` | à la course, les phrases de marche du coach deviennent des phrases de coureur ; passages marche-course annoncés |
| `honor` | tapis sans Bluetooth : dans le bilan, « J'ai bien marché sur mon tapis » fait compter la séance (sans ceinture cardio pour le prouver) |
| `myplaylist` | Ma playlist : ajouter, ranger, retirer des morceaux (`set.myList`), l'ordre suivi en pleine lecture |
| `hudtime` | temps de l'étape et temps restant du lecteur en jauges, prochain changement du tapis sous « étape n/N » |
| `mediadb` | fichiers médias dans IndexedDB |
| `mediaview` | listes de médias et boutons d'ajout des morceaux des playlists de Treadtrek |
| `bind-media` | boutons de l'onglet Médias |
| `bind-voice` | réglages de voix |
| `bind-profile` | profil, limites, zones |
| `bind-run` | boutons de l'onglet Séance |
| `bind-device` | journal et connexion |
| `display` | mise à jour de l'écran de séance |
| `scene` | illustration du parcours |
| `mapview` | carte en relief du parcours (MapLibre, satellite Esri, terrain AWS), caméra qui suit la séance ; aperçu à l'import GPX |
| `themes` | thèmes graphiques |
| `dialog` | boîte de dialogue `ask()` |
| `log` | journal Bluetooth |
| `dom` | raccourci `$`, qui trouve aussi les éléments des écrans pas encore ouverts ; icône `PAUSE` |
| `format` | formats, échappement, utilitaires |
