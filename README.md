# Treadtrek

Application web pour piloter un tapis de marche en Bluetooth avec des parcours illustrés et commentés à la voix. Voir [Compatibilité](#compatibilité).

**Ouvrir l'appli : https://treadtrek.club/app** · présentation : https://treadtrek.club/ (en attendant Netlify : https://wdubilly.github.io/tapis/app)

---

## Guide d'utilisation

### Compatibilité

**Tapis**

| Protocole Bluetooth | Support | Remarque |
|---|---|---|
| **FTMS** (service standard `0x1826`) | Prévu pour tous les tapis qui le diffusent | Protocole prioritaire s'il est présent |
| **FitShow** (services `0xFFF0`, `0xFFE0`, `0xAE00`) | En validation | Nombreux tapis vendus sous l'appli FitShow ; `src/proprio.js` |
| **Domyos** (Decathlon, service série Microchip) | En validation | Reconnu au nom « Domyos… » ; `src/domyos.js` |
| **Sole** et apparentés (F80, F85, F63, TT8, « SOLE BT », « SPIRIT BT »…) | En validation | Vitesse et pente par crans asservis ; `src/sole.js` |
| **WalkingPad** A1, C2, R1 (`0xFE00`) et R2 (`0x1234`) | En validation | Pas de pente ; `src/walkingpad.js`, `src/walkingpad-r2.js` |
| **LifeSpan** (`0xFFF0`, nom « LIFESPAN… ») | En validation | Pas de pente ; `src/lifespan.js` |
| **Pafers** (et BH iBoxster) | En validation | Vitesse et pente entières ; `src/pafers.js` |
| ProForm/NordicTrack (iFit), Nautilus, Bowflex, Octane, True, Activio, WalkingPad autres | Reconnus seulement | L'appli dit la marque ; le rapport de compatibilité aide à les ajouter |
| Autre | Non supporté | L'appli affiche « Aucun protocole connu » : envoie le journal détaillé |

« En validation » : pilote écrit d'après la description publique du protocole (QZ, ph4-walkingpad), pas encore essayé sur ce
modèle ; le test de compatibilité se fait au premier branchement et l'appli rappelle de garder le bouton d'arrêt à portée de main.

Testée en **mode simulateur** et sur un tapis réel, où elle fonctionne très bien. Les limites de vitesse et de pente (défaut : 1 à 12 km/h, 0 à 15 %) se règlent dans l'onglet Tapis.

**Capteur cardio** : toute ceinture ou montre qui diffuse le service standard Heart Rate (`0x180D`).

### Sur quel téléphone ?

| Appareil | Navigateur |
|---|---|
| Android | **Chrome** (ou Edge) |
| iPhone / iPad | Appli gratuite **Bluefy** (Safari ne gère pas le Bluetooth web) |
| Ordinateur | Chrome ou Edge |

**Départ** : un compte à rebours de 3 secondes (réglable dans ⚙, 0 = aucun) avec bips précède le démarrage du tapis ; « Annuler » l'interrompt avant que le tapis ne bouge.
**Changement d'étape** : 15 secondes avant, la voix annonce la prochaine étape (vitesse, pente, durée) ; pendant les 3 dernières secondes, un grand 3, 2, 1 avec un bip par seconde s'affiche avec la suite.

**Partager** : ⚙ → Partager l'appli envoie le lien (ou le copie si le téléphone n'a pas de feuille de partage).

**Apparence** : bouton ⚙ → Apparence, trois ambiances au choix (énergique par défaut, sombre, nature), la langue (français, anglais, allemand, espagnol, italien, portugais, néerlandais, polonais, japonais ou chinois, selon le téléphone par défaut) et les unités (km/h ou mph, selon le pays par défaut). Pendant une séance, les chiffres passent en premier et Démarrer / Pause / Stop restent collés au-dessus de la barre du bas.

L'appli s'adapte à l'appareil : sur **iPhone**, elle indique d'utiliser Bluefy pour le Bluetooth et prévient que le volume de la vidéo ne baisse pas tout seul quand le coach parle ; sur **Android**, elle demande Chrome si le navigateur ne gère pas le Bluetooth ; le paysage verrouillé n'est proposé que là où le navigateur le permet.

Sur Android, menu ⋮ → **Ajouter à l'écran d'accueil** : l'appli s'ouvre alors comme une vraie appli, avec son icône, et fonctionne sans internet (sauf YouTube).

### Première connexion

1. Le tapis n'accepte qu'un seul appareil à la fois.
2. Onglet **Tapis** → **Connecter le tapis** → choisis ton tapis dans la liste.
3. Le protocole détecté s'affiche (FTMS ou celui de la marque).
4. Ne connecte **pas** le tapis depuis les réglages Bluetooth du téléphone : uniquement depuis l'appli.

Pas de tapis sous la main ? **Mode simulateur** pour tout essayer.

Les écouteurs Bluetooth fonctionnent en même temps que le tapis.

### Faire une séance

1. Onglet **Séance** : choisis un parcours, ton lest éventuel, une zone cardio, une musique, une vidéo.
2. **Démarrer**. Le coach annonce chaque étape, prévient 15 s avant chaque changement et fait le bilan à l'arrivée.
3. Les boutons **− / +** ajustent la vitesse et la pente en cours de route.
4. **Pause** / **Stop**. La séance est enregistrée dans l'historique si elle dure plus d'une minute.

Écrans pendant la séance : temps restant, frise de toutes les étapes, jauge de l'étape en cours, vitesse, pente, distance, dénivelé, pas, calories, cœur.

Sur téléphone, la séance passe **automatiquement en paysage et plein écran** ; le bouton **↻ Portrait** (et **↻ Paysage**) permet de changer. Sur iPhone, tourne simplement le téléphone.

En **paysage**, tout tient sur un écran. Le bouton ⤢ passe en plein écran (et verrouille le paysage sur Android).

> Garde toujours la **clé de sécurité** du tapis attachée. Le bouton Stop de l'appli ne remplace pas l'arrêt d'urgence physique.

### Si la connexion coupe

La séance se met en pause et l'appli tente de se reconnecter seule pendant environ une minute. **Le tapis ne redémarre jamais tout seul** : appuie sur **Reprendre** quand tu es prêt.

Si l'appli se ferme en pleine séance, elle te propose de la reprendre à la réouverture.

### Parcours

Chaque onglet a sa propre adresse (`…/app#historique`, `#seance`, `#parcours`, `#medias`, `#tapis`, `#reglages`) : les boutons Précédent / Suivant du navigateur changent d'onglet, et actualiser la page garde l'onglet en cours. L'éditeur ouvert a aussi son adresse (`#parcours/modifier/…`) : Précédent le referme, et une actualisation le rouvre avec les changements pas encore enregistrés.

L'appli s'ouvre sur l'onglet **Marcher** : **4 salles, 4 moods** (« choisis ton mood »), chacune avec sa couleur, sa capture d'écran et son défi : **Gaming mood** (ville en 3D), **Natural mood** (randonnées sur carte), **Fitness mood** (séances illustrées), **Training mood** (plan sur plusieurs jours). En tête, le niveau (une minute marchée sur un vrai tapis = 1 XP) et la série de jours. Les villes se gagnent : une au départ, une de plus par niveau et par ville bouclée en entier, et chaque ville gagnée s'ouvre sur la ville de son choix. Le profil dit si l'on marche, court ou se met à la course : séances, parcours et villes suivent cette allure. Un tapis sans Bluetooth joue aussi (« Mon tapis n'a pas de Bluetooth ») : ses séances comptent avec une ceinture cardio, ou sur la parole de l'utilisateur ; « Pour toi » signale la salle la plus fréquentée, sans rien imposer. Les parcours importés d'un GPX portent le badge « Carte ». Onglet **Parcours** :

- **Parcours commentés** fournis : Sentier forestier, Montée au col, Balade sur la côte, Escaliers de la ville.
- **Modifier** → **Enregistrer comme copie** : garde tes changements dans un nouveau parcours, l'original reste intact.
- **Nouveau** : crée tes étapes (durée, vitesse, pente, commentaire du coach).
- **Générer** : durée + difficulté + type (plat varié, côtes, intervalles, montée progressive) → séance prête à modifier.
- **Import GPX** : une vraie randonnée (exportée de Komoot, Visorando, Strava, AllTrails…) rejouée par la pente du tapis. Les descentes deviennent du plat. Option « Durée max » pour la raccourcir en gardant le même profil.
  - Le parcours est gardé dans « Mes parcours » dès que le fichier est lu (le même fichier rechargé met à jour son parcours, sans doublon). Nom, vitesse et durée max se règlent dans la fiche ; boutons **Marcher ce parcours** et **Modifier les étapes**. Un parcours importé se supprime depuis la liste (bouton **Supprimer**).
  - Aperçu immédiat : dès le fichier lu, la fiche d'import montre le tracé sur la carte en relief, avant de créer le parcours.
  - Si le fichier n'a pas d'altitudes (tracé dessiné sur une carte), le vrai relief est lu dans les tuiles de terrain libres d'AWS (les mêmes que la carte 3D), à quelques mètres près de l'altimétrie IGN.
  - **Parcours d'exemple** : 7 tracés de 3 à 12 km (dossier [`gpx/`](gpx/), altitudes incluses), proposés sous les tuiles : un clic les ouvre comme un fichier importé.
  - Le service de relief limite les demandes par minute : en cas de refus, l'appli patiente puis réessaie seule.
  - Où trouver des GPX : Visorando, IGN Rando, Wikiloc, Komoot, AllTrails. Pour dessiner le sien : gpx.studio (gratuit, sans compte) ou OpenRunner. Les liens sont sous les boutons de l'onglet.
- **Reprise d'un long parcours** : un parcours GPX arrêté en route (après l'échauffement) garde l'endroit atteint. Au démarrage suivant, l'appli propose de reprendre là, sans refaire l'échauffement, ou de recommencer depuis le départ. L'historique ne compte que la marche du jour. L'endroit est oublié une fois le parcours terminé.
- **Parcours sur carte** : un parcours importé d'un GPX se déroule sur une vraie carte en relief (photos satellite, terrain 3D, ciel). Un point avance au fil des étapes, la caméra suit le chemin ; en plein écran au démarrage, avec les mêmes commandes que la vidéo. On peut faire glisser la carte pour regarder ailleurs : le suivi reprend 8 s plus tard. Sans internet, l'illustration du parcours remplace la carte. Si une vidéo est choisie pour le parcours, elle passe avant la carte.

### Plans d'entraînement

En haut de l'onglet Parcours : *Randonnée en montagne* (6 sem.), *Reprise en douceur* (4 sem.), *Marche lestée progressive* (6 sem., +1 kg par semaine), *Perte de poids* (8 sem., 4 séances), *Objectif 10 000 pas par jour* (4 sem., 5 courtes séances), *Marche rapide : 10 km* (6 sem.), *Côtes et cardio* (6 sem.), *Entretien* (sans fin).

La prochaine séance s'affiche dans l'onglet Séance → **Préparer** (règle aussi le lest). Elle est cochée quand tu en fais au moins 80 %. Le ressenti de fin de séance ajuste le niveau (deux « trop dur » ou deux « facile » de suite) ; des séances manquées → **Décaler le plan d'une semaine** ; en fin de plan, un bilan. **Rappels dans ton calendrier** : jours et heure, puis Google Agenda ou fichier .ics (l'appli web ne peut pas sonner elle-même quand elle est fermée).

### Fréquence cardiaque et zone cardio

- Le pouls des poignées du tapis est lu s'il est envoyé.
- Pour une mesure fiable : onglet Tapis → **Connecter ceinture ou montre** (toute ceinture ou montre qui diffuse sa fréquence en Bluetooth).
- **Zone cardio** (onglet Séance) : l'appli ajuste d'abord la pente, puis la vitesse, pour te garder dans la zone. L'échauffement et le retour au calme ne sont pas régulés.
- Les zones sont calculées depuis ton âge (FC max = 208 − 0,7 × âge), ou ta FC max saisie dans le profil, ou une zone perso.

### Musique et vidéo

Onglet **Médias** :

- **Rythme intégré** : un temps par pas, suit ta cadence.
- **Mes musiques** : fichiers audio du téléphone ; lus à leur vitesse normale ; en option (case dans Médias), tempo calé sur ta cadence (×0,8 à ×1,25), hauteur du son conservée.
- **Playlists de Treadtrek** : **Trip hop** (choix par défaut, 12 morceaux de Masta YoYo & Drwil) et **Boom bap** (16 morceaux de Drwil), lues directement depuis le site pendant la séance ; seul le morceau en cours est chargé, puis gardé. Pour les avoir sans réseau, ajoute leurs morceaux à **Mes musiques** dans Médias (un par un ou toute la playlist : 39 Mo et 29 Mo).
- **Lecteur** : toujours visible, même en plein écran. ♪ ouvre la liste de lecture : choix de la playlist (aucune, Trip hop, Boom bap, **Ma playlist**, tes morceaux dans ton ordre (+ pour en ajouter, ↑ ↓ pour les ranger, ✕ pour les retirer), **Aléatoire** qui pioche dans toutes les playlists et dans tes musiques, Mes musiques, rythme intégré) et du morceau (joué tout de suite pendant la séance, ou en premier au départ). Pause de la musique seule (la séance continue), morceau précédent et suivant, volume.
- **Vidéos** : fichier ou lien YouTube d'une balade filmée ; elle défile à la vitesse du tapis, avec son son (coupé seulement si le navigateur refuse de le lire). Comme un DJ, le son de la vidéo et la musique baissent quand le coach parle puis remontent doucement. Par défaut la vidéo est lue à vitesse normale. Coche **Suivre la vitesse du tapis** (et indique la vitesse de marche de la personne qui filmait) pour qu'elle défile comme le tapis ; le son est alors déformé. Si tu avais déjà regardé une partie de la vidéo, l'appli te propose au démarrage de **reprendre** là où tu t'étais arrêté ou de **recommencer**. Pendant la séance, la vidéo prend **tout l'écran** : temps de l'étape (avec le prochain changement du tapis en petit), temps restant, vitesse, pente et cœur s'affichent par-dessus, en jauges, avec des boutons − / + / pause / stop ; ils s'estompent après 4 s, touche l'écran pour les faire revenir. Le bouton ⤢ quitte le plein écran.

### Historique, objectifs, export

Onglet **Historique** : objectif de la semaine (km et/ou D+), série de semaines réussies, records, km par semaine, détail et courbe de chaque séance.

- **Exporter (CSV)** : toutes les séances dans un tableur.
- **TCX** (dans chaque séance) : fichier pour **Strava** (via strava.com/upload, pas l'appli mobile) ou **Garmin Connect** web. Change ensuite le type d'activité en « Marche ».

### Profil et calories

Bouton ⚙ (en haut à droite) → **Profil** : sexe, âge, taille, poids. Ils servent aux calories, au nombre de pas et aux zones cardio.

Calories, au choix :
- **Marche** (par défaut, recommandé) : formule de l'ACSM sur vitesse, pente, poids + lest.
- **Cardio** : formule de Keytel sur la fréquence cardiaque ; elle surestime souvent la marche lente.

Ce sont des estimations.

### Sauvegarder ses données

Tout est stocké **dans le navigateur du téléphone**. Bouton ⚙ (en haut à droite) → **Sauvegarde** → **Exporter mes données** de temps en temps (Drive, mail…). **Restaurer un fichier** fusionne la sauvegarde avec les données actuelles. Les fichiers de musique et de vidéo ne sont pas inclus.

### Le tapis n'obéit pas ?

Onglet Tapis → coche **Journal détaillé** → connecte-toi → lance une séance d'une minute → **Envoyer le journal**.

---

## Pour les développeurs

Application web statique : modules JavaScript natifs (aucun outil de build), hébergée sur GitHub Pages. Le Bluetooth web exige HTTPS.

- [Index de la documentation](docs/index.md) et [guide pour agents](AGENTS.md).
- [Structure du code](docs/structure.md) : un fichier par rôle, 200 lignes au maximum chacun.
- [Protocoles, stockage et formules](docs/protocoles.md) : FTMS, protocole propriétaire, clés de stockage, calculs.
- [Tests et couverture](docs/tests.md) : tests unitaires, couverture à 100 % et rapport lcov.

```
npm install        # une seule fois (installe c8)
npm test           # tests unitaires
npm run coverage   # tests + couverture 100 % + coverage/lcov.info
npm run lines      # vérifie les 200 lignes maximum par fichier
npm run build      # version en ligne dans dist/ (code et feuilles regroupés), faite par Netlify à chaque mise en ligne
```

## Licence

Tous droits réservés : code et musiques, voir [LICENSE](LICENSE). Les éléments de tiers (three.js, MapLibre, polices, données OpenStreetMap) gardent leur propre licence.
