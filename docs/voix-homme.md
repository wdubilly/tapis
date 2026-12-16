# Note : voix d'homme pour le coach (en attente)

Demande d'une utilisatrice : pouvoir choisir une voix masculine ou féminine pour le coach. Statut au 16/12/2026 : **rien n'est codé**, en attente de pouvoir tester.

## Constat

- La synthèse vocale du navigateur (`src/voice.js`) ne dit jamais si une voix est d'homme ou de femme. Sur Android on ne voit souvent que « fr » et « fr_CA ».
- Le réglage « Timbre » (2.1.28, `set.pitch`) ne fait que décaler la hauteur : ça ne donne pas une vraie voix d'homme.
- Changer la voix dans les réglages Android (moteur Google ou Samsung) marche, mais trop de manipulations pour l'utilisatrice : jugé « pas assez user friendly ».

## Piste retenue : voix embarquée avec Piper (dans le navigateur)

- Moteur : Piper (paquet npm `piper-tts-web` 1.1.1, licence MIT) : onnx wasm (~11 Mo), données espeak (~18 Mo), scripts (~16 Mo). Environ **45 Mo, communs à toutes les langues**.
- Voix française masculine candidate : `fr_FR-tom-medium` (63,5 Mo), Hugging Face `rhasspy/piper-voices`, dossier `fr/fr_FR/tom/medium`. Autres voix françaises du dépôt : gilles, mls, mls_1840, siwis (féminine), upmc. Sexe et qualité des autres : **non vérifiés**.
- Premier téléchargement : environ **110 Mo**. Il faut le dire clairement avant (Wi-Fi conseillé, Annuler / Télécharger).

## Cahier des charges convenu

- Option « Voix d'homme » dans Réglages › Voix, et idéalement dans le panneau ⚙ du lecteur.
- Avertissement de taille avant téléchargement, barre de progression, bouton « Essayer ».
- Stockage local (Cache API, demander le stockage persistant) : on ne retélécharge pas. Bouton « Supprimer la voix ». Si le navigateur a vidé le stockage, redemander avant de retélécharger.
- **Multilingue** : catalogue « langue → voix → taille » ; un pack de voix par langue (français, anglais), moteur partagé ; l'option n'apparaît que si la langue a une voix d'homme. Les phrases du coach sont déjà traduites (`t()`).
- Repli sur la voix du téléphone si la voix n'est pas prête, trop lente ou en erreur, sans message technique.
- Règles du projet : 200 lignes max par fichier, 100 % de couverture, nouveaux fichiers dans `SHELL` de `sw.js`, version + « Quoi de neuf » + traductions. Bibliothèque chargée d'un CDN : version exacte + empreinte SRI.

## Blocage

L'environnement de Claude n'a pas accès à `huggingface.co` ni `cdn.jsdelivr.net` (autorisation donnée mais pas prise en compte dans la session). Sans eux : pas de téléchargement de la voix, pas de mesure de vitesse, pas de contrôle que la voix est bien grave (vers 100 à 130 Hz).

## Pour reprendre

1. Vérifier l'autorisation des deux domaines (Paramètres › Capacités) et ouvrir une **nouvelle session**, ou joindre `fr_FR-tom-medium.onnx` et `.onnx.json`.
2. Prototype à part : une voix, mesurer la vitesse de génération sur téléphone et la hauteur de la voix.
3. Si le rendu convient : choisir l'hébergement du moteur (dépôt ou CDN avec SRI), puis intégrer.
4. Plan B sans code : changer la voix dans les réglages Android (moteur Google/Samsung).
