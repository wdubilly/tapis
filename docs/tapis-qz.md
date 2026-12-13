# Tapis gérés par QZ, et ce que Treadtrek pourrait en reprendre

QZ (`qdomyos-zwift`, https://github.com/cagnulein/qdomyos-zwift) est une appli libre qui pilote des dizaines de machines de
sport. Relevé du 2026-12-13 : **35 pilotes de tapis** dans `src/devices/` (dossiers `*treadmill*`), avec les services
Bluetooth que chaque pilote utilise (lus dans son code). Sert à reconnaître ces tapis dans les rapports du test de
compatibilité (Réglages › Tapis et sécurité) et à choisir les prochains pilotes.

**Licence.** QZ est sous **GPL-3.0**. On peut s'inspirer du *comportement* d'un protocole (quelles trames, dans quel ordre)
pour écrire notre propre pilote ; recopier son code imposerait la GPL à Treadtrek. Le pilote `0xFFF0` actuel (`src/proprio.js`)
a été écrit d'après QZ : à garder en tête avant toute reprise plus large.

## Par famille de protocole

| Famille (service Bluetooth) | Pilotes QZ | Marques | Treadtrek aujourd'hui |
|---|---|---|---|
| **FTMS standard** `0x1826` | horizon, ypoo, wahoo kickrun, kingsmith r1 pro, eslinker, fitshow | Horizon, Johnson, Ypoo, Wahoo KICKR Run, Kingsmith R1 Pro, une partie des FitShow | **Géré** (FTMS) ; certains ajoutent un service maison (Horizon `0xfff3`, Wahoo `a026e03e…`) pour des fonctions en plus |
| **`0xFFF0`** (`0xfff1` / `0xfff2`) | deerun, focus, lifespan, sperax, zipro, eslinker, trx appgate | Deerun, Focus Fitness, LifeSpan, Sperax, Zipro, Eslinker, tapis « TRX / AppGate » | **Expérimental** (`proprio.js`) : même service, mais les trames diffèrent d'une marque à l'autre, à vérifier marque par marque |
| **FitShow** `0xffe0` / `0xae00` (+ `0x1826`, `0x1814`) | fitshow | Très nombreux tapis chinois sous l'appli FitShow (dont des tapis de bureau) | Géré si le tapis expose aussi FTMS, sinon non |
| **UART transparent Microchip** `49535343-…` | domyos, sole f80, spirit, kettler run7, trx appgate | **Domyos (Decathlon)**, Sole, Spirit, Kettler, AppGate | Non : même service, mais un jeu de commandes par marque |
| **Nautilus / Bowflex** `1717b3c0-9803-…`, `0xff00` | nautilus, bowflex, bowflex t216 | Nautilus, Bowflex (T216…) | Non |
| **iFit Bluetooth** `00001533-1412-efde-1523-785feabcd123` | proform | ProForm, NordicTrack (modèles Bluetooth) | Non |
| **Kingsmith WalkingPad** `0001fed7…` / `0001fed8…` | kingsmith r2 | WalkingPad R2, et la plupart des WalkingPad | Non (le R1 Pro, lui, parle FTMS) |
| Service propre à la marque | life fitness (`5da5…`), octane (`96dc867d…`), pafers (`72d70001…`), true (`a026e01d…`), activio (`e54eaa50…`), technogym myrun (`df1eb8e4…`) | Life Fitness, Octane, Pafers, True, Activio, Technogym MyRun | Non |
| **Hors de portée d'une page web** | nordictrack ifit adb (Android ADB), proform wifi (Wi-Fi), toorx (Bluetooth classique, SPP `0x1101`), shua a5 (aucun service relevé) | NordicTrack (tablette iFit), ProForm Wi-Fi, Toorx, Shua | Impossible : le Bluetooth web ne parle que Bluetooth basse consommation (BLE) |

## Priorités proposées

1. **Domyos (Decathlon)** : très répandu en France ; service UART `49535343-…`.
2. **Kingsmith WalkingPad** : tapis de marche sous le bureau très vendus ; service `fed7` / `fed8`, protocole bien documenté.
3. **FitShow** : une seule famille couvre des dizaines de marques ; beaucoup parlent déjà FTMS, les autres via `0xffe0`.
4. **ProForm / NordicTrack (iFit Bluetooth)** : très répandus, mais protocole plus complexe.
5. **Sole / Spirit** : même UART que Domyos ; à faire juste après lui.

Pour chaque nouveau pilote, sur le modèle de `src/ftms.js` et `src/proprio.js` : reconnaître le service dans `attach`
(`src/connection.js`), lire vitesse et pente, envoyer vitesse et pente, et le faire reconnaître par le test de compatibilité
(`src/diag.js`). Sans le tapis sous la main, il faut un utilisateur volontaire et le journal détaillé (onglet Tapis).

## Étape 1, faite : reconnaître les familles (`src/families.js`)

Les services de chaque famille sont déclarés au navigateur (`optionalServices`), sans quoi il les cache : un Domyos
paraissait n'avoir aucun service. Un tapis reconnu mais non piloté reçoit un message clair à la connexion, le test le
juge « Non compatible » en nommant sa famille (ligne « Famille » du rapport), et son rapport part une fois par tapis
(`tapis.reported`). Rien ne lui est envoyé. Identifiants repris tels qu'écrits dans le code de QZ (lignes citées lors
du relevé du 2026-12-14) ; ProForm/iFit vient du premier relevé. 

## Étape 2, faite : pilotes (`src/drivers.js` choisit)

Domyos (`domyos.js`), Sole et apparentés (`sole.js`, crans asservis à l'état lu), WalkingPad A1/C2/R1 (`walkingpad.js`,
d'après ph4-walkingpad, MIT) et R2 (`walkingpad-r2.js`, base64 + table, table reconnue à la première réponse), FitShow
(`proprio.js` sur 0xFFF0, 0xFFE0, 0xAE00), LifeSpan (`lifespan.js`, reconnu à son nom sur 0xFFF0), Pafers (`pafers.js`).
Tous écrits d'après la description des protocoles, sans code repris, et marqués `exp` : non validés sur un vrai tapis.
Restent reconnus seulement : Octane et True (QZ les lit sans écrire), Activio (décodage par tables, trop incertain sans
tapis), ProForm/iFit, Nautilus, Bowflex (protocoles plus lourds), TRX AppGate (pas de consigne de vitesse connue).
Étape suivante : valider chaque pilote avec un volontaire (journal détaillé de l'onglet Tapis), puis retirer `exp`.

## Reconnaître un tapis dans un rapport

Le rapport du test de compatibilité liste les services du tapis (ligne « Services »). Chercher l'identifiant dans le tableau
ci-dessus : il dit à quelle famille appartient le tapis, donc quel pilote lui manque.
