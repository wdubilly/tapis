# Protocoles, stockage et formules

Retour : [README](../README.md) · [Structure du code](structure.md) · [Tests](tests.md)

## Protocoles Bluetooth

**FTMS** (service standard `0x1826`) — prioritaire si présent.
- Control Point `0x2AD9` : `00` prise de contrôle, `07` démarrer, `08 01` stop, `08 02` pause, `02` + vitesse (uint16, 0,01 km/h), `03` + pente (sint16, 0,1 %).
- Treadmill Data `0x2ACD` : lecture selon les bits de drapeaux (vitesse, distance, pente, pouls…).
- Lus au démarrage : plages de vitesse `0x2AD4` et de pente `0x2AD5`, statut `0x2ADA`.

**FitShow** (services `0xFFF0`, `0xFFE0`, `0xAE00`, `src/proprio.js`) — en validation, d'après l'appli open source QZ.
- Trame : `02 [données] xor 03`.
- Interrogation de l'état `[51]` toutes les 700 ms ; infos `[50 00]`.
- Démarrer `[53 01]`, consigne `[53 02 vitesse×10 pente]`, stop `[53 03]`.
- Réponse d'état : octet 2 = 3 → en marche ; octet 3 = vitesse×10 ; octet 4 = pente ; pouls supposé à l'octet 13 (à confirmer).

**Autres marques** (`src/drivers.js` choisit d'après les services et le nom Bluetooth ; détail des trames en tête de
chaque module, plan et provenance dans [tapis-qz.md](tapis-qz.md)) : Domyos, Sole, WalkingPad A1/C2/R1 et R2, LifeSpan,
Pafers. Tous en validation (`exp`) : rappel du bouton d'arrêt à la connexion, test de compatibilité au premier contact.

**Cardio** : service standard Heart Rate `0x180D` / `0x2A37`.

## Stockage (localStorage, sauf mention)

| Clé | Contenu |
|---|---|
| `tapis.programs.v1` | parcours `{id, theme, name, steps:[{d (s), s (km/h), i (%), say}], video?, planKey?, route?:[[lat, lon]] (tracé GPX, 400 points au plus, pour la carte)}` |
| `tapis.reprise.v1` | reprise des longs parcours GPX `{id du parcours: secondes de parcours atteintes}` |
| `tapis.brouillon` | **sessionStorage** (le temps de l'onglet) : parcours en cours de modification, pour le rouvrir après une actualisation ; oublié à Enregistrer / Annuler / Supprimer |
| `tapis.settings.v1` | réglages et profil |
| `tapis.history.v1` | séances, avec un point `[t, vitesse, pente, pouls]` toutes les 10 s |
| `tapis.plan.v1` | plan en cours `{id, start, load0, done}` |
| `tapis.media.v1` | descriptions des musiques et vidéos |
| `tapis.cur` | séance en cours (reprise après plantage) |
| `tapis.log.v1` | journal Bluetooth, gardé seulement tant que le mode débogage ou le journal détaillé est activé |
| `tapis.known` | tapis déjà connectés, 5 au plus, le plus récent d'abord `[{id, name, bilan?}]` (bilan du test au premier contact) |
| `tapis.don` | merci de fin de séance (dons) : `{at}` dernière fois montré, `{never: true}` après « Soutenir » ou « Ne plus afficher » |
| `tapis.reported` | identifiants des tapis reconnus mais non pilotés dont le rapport de compatibilité est déjà parti |
| IndexedDB `tapis-media` | fichiers audio et vidéo |
| IndexedDB `treadtrek-ville` (rayon `calculs`) | calculs lourds de la ville 3D, un enregistrement `ville:nom` (`souq`, `lamps`, `trees`, `passages`) marqué `moteur/empreinte des données` ; refait si l'un des deux change (`ville/js/city/memo.js`) |

## Formules

- Calories actives (sans le repos, comme les tapis et les montres) : marche (ACSM) VO2 = 0,1·v + 1,8·v·pente (v en m/min), 5 kcal/L, sur poids + lest ; au cœur (Keytel) moins le repos (Mifflin-St Jeor si profil complet, sinon 3,5 ml/kg/min).
- Calories cardio : Keytel et al. 2005.
- Longueur de pas : taille × (0,26 + 0,033 × vitesse), vitesse bornée à 2–7,5 km/h.
- FC max : Tanaka (208 − 0,7 × âge).

## Tester sans tapis

Mode simulateur dans l'onglet Tapis : il simule montée en vitesse, pente et pouls, sans rien envoyer à un vrai tapis.
