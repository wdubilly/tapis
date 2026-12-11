# Mon tapis

Application web pour piloter un tapis de marche en Bluetooth avec des parcours illustrés et commentés à la voix. Voir [Compatibilité](#compatibilité).

**Ouvrir l'appli : https://wdubilly.github.io/tapis/**

---

## Guide d'utilisation

### Compatibilité

**Tapis**

| Protocole Bluetooth | Support | Remarque |
|---|---|---|
| **FTMS** (service standard `0x1826`) | Prévu pour tous les tapis qui le diffusent | Protocole prioritaire s'il est présent |
| **Propriétaire** (service `0xFFF0`) | **Expérimental** | Pouls non confirmé |
| Autre | Non supporté | L'appli affiche « Aucun protocole connu » : envoie le journal détaillé |

Testée en **mode simulateur** et sur un tapis réel, où elle fonctionne très bien. Les limites de vitesse et de pente (défaut : 1 à 12 km/h, 0 à 15 %) se règlent dans l'onglet Tapis.

**Capteur cardio** : toute ceinture ou montre qui diffuse le service standard Heart Rate (`0x180D`).

### Sur quel téléphone ?

| Appareil | Navigateur |
|---|---|
| Android | **Chrome** (ou Edge) |
| iPhone / iPad | Appli gratuite **Bluefy** (Safari ne gère pas le Bluetooth web) |
| Ordinateur | Chrome ou Edge |

Sur Android, menu ⋮ → **Ajouter à l'écran d'accueil** : l'appli s'ouvre alors comme une vraie appli, avec son icône, et fonctionne sans internet (sauf YouTube).

### Première connexion

1. Le tapis n'accepte qu'un seul appareil à la fois.
2. Onglet **Tapis** → **Connecter le tapis** → choisis ton tapis dans la liste.
3. Le protocole détecté s'affiche (FTMS ou propriétaire).
4. Ne connecte **pas** le tapis depuis les réglages Bluetooth du téléphone : uniquement depuis l'appli.

Pas de tapis sous la main ? **Mode simulateur** pour tout essayer.

Les écouteurs Bluetooth fonctionnent en même temps que le tapis.

### Faire une séance

1. Onglet **Séance** : choisis un parcours, ton lest éventuel, une zone cardio, une musique, une vidéo.
2. **Démarrer**. Le coach annonce chaque étape, prévient 10 s avant chaque changement et fait le bilan à l'arrivée.
3. Les boutons **− / +** ajustent la vitesse et la pente en cours de route.
4. **Pause** / **Stop**. La séance est enregistrée dans l'historique si elle dure plus d'une minute.

Écrans pendant la séance : temps restant, frise de toutes les étapes, jauge de l'étape en cours, vitesse, pente, distance, dénivelé, pas, calories, cœur.

En **paysage**, tout tient sur un écran. Le bouton ⤢ passe en plein écran (et verrouille le paysage sur Android).

> Garde toujours la **clé de sécurité** du tapis attachée. Le bouton Stop de l'appli ne remplace pas l'arrêt d'urgence physique.

### Si la connexion coupe

La séance se met en pause et l'appli tente de se reconnecter seule pendant environ une minute. **Le tapis ne redémarre jamais tout seul** : appuie sur **Reprendre** quand tu es prêt.

Si l'appli se ferme en pleine séance, elle te propose de la reprendre à la réouverture.

### Parcours

Onglet **Parcours** :

- **Parcours commentés** fournis : Sentier forestier, Montée au col, Balade sur la côte, Escaliers de la ville.
- **Nouveau** : crée tes étapes (durée, vitesse, pente, commentaire du coach).
- **Générer** : durée + difficulté + type (plat varié, côtes, intervalles, montée progressive) → séance prête à modifier.
- **Import GPX** : une vraie randonnée (exportée de Komoot, Visorando, Strava, AllTrails…) rejouée par la pente du tapis. Les descentes deviennent du plat. Option « Durée max » pour la raccourcir en gardant le même profil.

### Plans d'entraînement

En haut de l'onglet Parcours : *Randonnée en montagne* (6 sem.), *Reprise en douceur* (4 sem.), *Marche lestée progressive* (6 sem., +1 kg par semaine).

La prochaine séance s'affiche dans l'onglet Séance → **Préparer** (règle aussi le lest). Elle est cochée quand tu en fais au moins 80 %.

### Fréquence cardiaque et zone cardio

- Le pouls des poignées du tapis est lu s'il est envoyé.
- Pour une mesure fiable : onglet Tapis → **Connecter ceinture ou montre** (toute ceinture ou montre qui diffuse sa fréquence en Bluetooth).
- **Zone cardio** (onglet Séance) : l'appli ajuste d'abord la pente, puis la vitesse, pour te garder dans la zone. L'échauffement et le retour au calme ne sont pas régulés.
- Les zones sont calculées depuis ton âge (FC max = 208 − 0,7 × âge), ou ta FC max saisie dans le profil, ou une zone perso.

### Musique et vidéo

Onglet **Médias** :

- **Rythme intégré** : un temps par pas, suit ta cadence.
- **Mes musiques** : fichiers audio du téléphone ; le tempo est détecté puis ajusté à ta cadence (×0,8 à ×1,25) sans changer la hauteur du son. Idéal : morceaux de 90 à 130 BPM.
- **Vidéos** : fichier ou lien YouTube d'une balade filmée ; elle défile à la vitesse du tapis. Indique la vitesse de marche de la personne qui filmait.

### Historique, objectifs, export

Onglet **Historique** : objectif de la semaine (km et/ou D+), série de semaines réussies, records, km par semaine, détail et courbe de chaque séance.

- **Exporter (CSV)** : toutes les séances dans un tableur.
- **TCX** (dans chaque séance) : fichier pour **Strava** (via strava.com/upload, pas l'appli mobile) ou **Garmin Connect** web. Change ensuite le type d'activité en « Marche ».

### Profil et calories

Onglet Tapis → **Profil** : sexe, âge, taille, poids. Ils servent aux calories, au nombre de pas et aux zones cardio.

Calories, au choix :
- **Marche** (par défaut, recommandé) : formule de l'ACSM sur vitesse, pente, poids + lest.
- **Cardio** : formule de Keytel sur la fréquence cardiaque ; elle surestime souvent la marche lente.

Ce sont des estimations.

### Sauvegarder ses données

Tout est stocké **dans le navigateur du téléphone**. Onglet Tapis → **Sauvegarde** → **Exporter mes données** de temps en temps (Drive, mail…). **Restaurer un fichier** fusionne la sauvegarde avec les données actuelles. Les fichiers de musique et de vidéo ne sont pas inclus.

### Le tapis n'obéit pas ?

Onglet Tapis → coche **Journal détaillé** → connecte-toi → lance une séance d'une minute → **Envoyer le journal**.

---

## Notes techniques

Application monofichier (`index.html`, HTML + CSS + JS sans dépendance), hébergée sur GitHub Pages. Le Bluetooth web exige HTTPS.

### Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | toute l'appli |
| `sw.js` | service worker : réseau d'abord pour l'appli, cache en secours ; polices en cache |
| `manifest.webmanifest`, `icon-*.png` | appli installable |

### Protocoles Bluetooth

**FTMS** (service standard `0x1826`) — prioritaire si présent.
- Control Point `0x2AD9` : `00` prise de contrôle, `07` démarrer, `08 01` stop, `08 02` pause, `02` + vitesse (uint16, 0,01 km/h), `03` + pente (sint16, 0,1 %).
- Treadmill Data `0x2ACD` : lecture selon les bits de drapeaux (vitesse, distance, pente, pouls…).
- Lus au démarrage : plages de vitesse `0x2AD4` et de pente `0x2AD5`, statut `0x2ADA`.

**Protocole propriétaire** (service `0xFFF0`) — **expérimental**, d'après l'appli open source QZ.
- Trame : `02 [données] xor 03`.
- Interrogation de l'état `[51]` toutes les 700 ms ; infos `[50 00]`.
- Démarrer `[53 01]`, consigne `[53 02 vitesse×10 pente]`, stop `[53 03]`.
- Réponse d'état : octet 2 = 3 → en marche ; octet 3 = vitesse×10 ; octet 4 = pente ; pouls supposé à l'octet 13 (à confirmer).

**Cardio** : service standard Heart Rate `0x180D` / `0x2A37`.

### Stockage (localStorage, sauf mention)

| Clé | Contenu |
|---|---|
| `tapis.programs.v1` | parcours `{id, theme, name, steps:[{d (s), s (km/h), i (%), say}], video?, planKey?}` |
| `tapis.settings.v1` | réglages et profil |
| `tapis.history.v1` | séances, avec un point `[t, vitesse, pente, pouls]` toutes les 10 s |
| `tapis.plan.v1` | plan en cours `{id, start, load0, done}` |
| `tapis.media.v1` | descriptions des musiques et vidéos |
| `tapis.cur` | séance en cours (reprise après plantage) |
| `tapis.log.v1` | journal Bluetooth |
| IndexedDB `tapis-media` | fichiers audio et vidéo |

### Formules

- Calories marche (ACSM) : VO2 = 3,5 + 0,1·v + 1,8·v·pente (v en m/min), 5 kcal/L, sur poids + lest ; repos par Mifflin-St Jeor si profil complet.
- Calories cardio : Keytel et al. 2005.
- Longueur de pas : taille × (0,26 + 0,033 × vitesse), vitesse bornée à 2–7,5 km/h.
- FC max : Tanaka (208 − 0,7 × âge).

### Tester

Mode simulateur dans l'onglet Tapis : il simule montée en vitesse, pente et pouls, sans rien envoyer à un vrai tapis.
