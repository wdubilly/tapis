// Anglais : messages du code (accueil, connexion, partage, sauvegarde). Clé = texte français ; {x} = valeur insérée.
export const EN_APP = {
  // accueil
  'Bonjour': 'Good morning', 'Bon après-midi': 'Good afternoon', 'Bonsoir': 'Good evening',
  'Une petite marche pour lancer la semaine ?': 'A short walk to start the week?',
  '{n} séances cette semaine, continue comme ça !': '{n} sessions this week, keep it up!', '1 séance cette semaine, continue comme ça !': '1 session this week, keep it up!',
  'Complète ton profil ({champs}) pour des calories justes.': 'Complete your profile ({champs}) for accurate calories.', 'Compléter': 'Complete',
  'prénom': 'first name', 'âge': 'age', 'sexe': 'sex', 'taille': 'height',
  // connexion
  'Non connecté': 'Not connected', 'propriétaire': 'proprietary', 'Fabricant': 'Manufacturer', 'Modèle': 'Model', 'Matériel': 'Hardware',
  'Aucun protocole connu trouvé. Envoie-moi le journal (bouton plus bas).': 'No known protocol found. Send me the log (button below).',
  'Protocole détecté :': 'Protocol detected:',
  'Connexion au tapis perdue. La séance est en pause. Reconnexion automatique en cours…': 'Connection to the treadmill lost. The session is paused. Reconnecting automatically…',
  'Attention, connexion au tapis perdue. Je tente de me reconnecter.': 'Warning, connection to the treadmill lost. Trying to reconnect.',
  'Impossible de se reconnecter. Rallume le Bluetooth du tapis puis reconnecte-toi depuis l\'onglet Tapis : la séance reprendra où elle en était.':
    'Could not reconnect. Turn the treadmill Bluetooth back on, then reconnect from the Treadmill tab: the session will resume where it left off.',
  'Mode simulateur : aucune commande n\'est envoyée à un vrai tapis.': 'Simulator mode: no command is sent to a real treadmill.',
  'Journal du tapis': 'Treadmill log', 'Copié': 'Copied', 'Échec': 'Failed',
  'Safari ne gère pas le Bluetooth web. Sur iPhone, ouvre cette page dans l\'appli gratuite Bluefy. Le simulateur fonctionne quand même.':
    'Safari does not support Web Bluetooth. On iPhone, open this page in the free Bluefy app. The simulator still works.',
  'Sur Android, ouvre cette page dans Chrome (pas dans une appli intégrée ni un autre navigateur). Le simulateur fonctionne quand même.':
    'On Android, open this page in Chrome (not in an in-app browser or another browser). The simulator still works.',
  'Ce navigateur ne gère pas le Bluetooth web. Utilise Chrome ou Edge (Android, Windows, Mac), sur une adresse en https. Le simulateur fonctionne quand même.':
    'This browser does not support Web Bluetooth. Use Chrome or Edge (Android, Windows, Mac) on an https address. The simulator still works.',
  'Chargement impossible :': 'Could not load:',
  // partage, sauvegarde
  'Lien copié :': 'Link copied:', 'Copie impossible. Le lien :': 'Could not copy. The link:',
  'De vraies randonnées sur ton tapis de marche, piloté en Bluetooth : Treadtrek.': 'Real hikes on your treadmill, controlled over Bluetooth: Treadtrek.',
  'Dernier export :': 'Last export:', 'Jamais exporté': 'Never exported', 'Ce fichier n\'est pas une sauvegarde de l\'appli.': 'This file is not an app backup.',
  'Restaurer cette sauvegarde ? {s} séance(s) et {p} parcours. Rien n\'est effacé : les séances et parcours du fichier s\'ajoutent aux tiens, et ses réglages remplacent les actuels.':
    'Restore this backup? {s} session(s) and {p} route(s). Nothing is erased: the sessions and routes in the file are added to yours, and its settings replace the current ones.',
  'Restaurer': 'Restore',
  // import GPX
  'Import impossible : {e}.': 'Import failed: {e}.', 'Lecture du tracé et du relief…': 'Reading the track and terrain…',
  '{d} · D+ {m} m · environ {h} à {v} sur le tapis.': '{d} · +{m} m climb · about {h} at {v} on the treadmill.',
  'parcours d\'exemple introuvable': 'sample route not found',
  // médias, musique
  'La vidéo n\'a pas pu être enregistrée :': 'The video could not be saved:', 'Vidéo YouTube': 'YouTube video',
  'Lien YouTube non reconnu. Copie le lien de partage de la vidéo (youtu.be/… ou youtube.com/watch?v=…).': 'YouTube link not recognised. Copy the video share link (youtu.be/… or youtube.com/watch?v=…).',
  'analyse du tempo…': 'detecting tempo…', 'téléchargement…': 'downloading…', 'Tout ajouter': 'Add all', '39 Mo': '39 MB', 'Tempo en BPM': 'Tempo in BPM',
  'Vitesse filmée en {u}': 'Filmed speed in {u}', 'fichier': 'file', 'Aucune musique pour l\'instant.': 'No music yet.', 'Aucune vidéo pour l\'instant.': 'No videos yet.',
  'Aucune': 'None', 'Musiques de Treadtrek': 'Treadtrek music', 'Rythme intégré (suit tes pas)': 'Built-in beat (follows your steps)', 'Mes musiques ({n})': 'My music ({n})',
  'Relief illustré': 'Illustrated terrain', 'Reprendre la musique': 'Resume the music', 'Pas de musique · touche ♪ pour en choisir': 'No music · tap ♪ to pick some',
  '{n} pas/min': '{n} steps/min', 'Rythme intégré': 'Built-in beat', 'pas de réseau': 'no network', 'tempo inconnu': 'unknown tempo', 'en pause': 'paused',
  'Fichier vidéo introuvable.': 'Video file not found.',
  'Cette vidéo YouTube ne peut pas être lue ici : son auteur interdit la lecture intégrée. Essaie-en une autre.': 'This YouTube video cannot play here: its author does not allow embedded playback. Try another one.',
  'Impossible de charger YouTube. Vérifie la connexion internet.': 'Could not load YouTube. Check your internet connection.',
  // séance : affichage
  'cible {v}': 'target {v}', 'Reprendre': 'Resume', 'Pause': 'Pause', 'Étape {k} / {n}': 'Step {k} / {n}', 'Parcours terminé': 'Route complete', 'Première étape': 'First step',
  'Ensuite : {v}': 'Next: {v}', 'pendant {d}': 'for {d}', 'Bravo !': 'Well done!', 'Dernière étape': 'Last step', 'Vitesse ({u})': 'Speed ({u})',
  'Séance arrêtée': 'Session stopped', '{n} pas': '{n} steps', 'D+ {m} m': '+{m} m climb', '{v} moy.': '{v} avg.',
  'Séance enregistrée dans l\'historique.': 'Session saved to your history.', 'Endroit gardé : la prochaine fois, tu pourras reprendre ce parcours ici.': 'Spot saved: next time, you can resume this route from here.',
  'étape {k}/{n}': 'step {k}/{n}', 'restant': 'left', 'pente': 'incline', 'pas': 'steps',
  // séance : questions
  'Aucun tapis connecté. Lancer quand même la séance en minuteur seul ?': 'No treadmill connected. Start the session as a timer only?', 'Lancer': 'Start',
  'Le tapis va démarrer. Pose les pieds sur les bords latéraux et vérifie que la clé de sécurité est attachée.': 'The treadmill is about to start. Stand on the side rails and check that the safety key is attached.',
  'C\'est parti': 'Let\'s go', 'Recommencer': 'Start over', 'Reprendre la vidéo à {at} ou la recommencer ?': 'Resume the video at {at} or start it over?',
  'Reprendre « {nom} » là où tu t\'étais arrêté ({pc} % du parcours) ou recommencer depuis le départ ?': 'Resume “{nom}” where you stopped ({pc}% of the route) or start again from the beginning?',
  // coach vocal
  'On y va{who}. {nom}. {duree}, {dist}{lest}.': 'Here we go{who}. {nom}. {duree}, {dist}{lest}.', ', avec {kg} kilos de lest': ', with {kg} kilos of extra load',
  'On reprend là où tu t\'étais arrêté. C\'est parti !': 'Picking up where you left off. Let\'s go!', 'C\'est parti !': 'Let\'s go!',
  'Zone cardio : entre {a} et {b} battements. J\'ajuste la pente et la vitesse pour t\'y garder.': 'Heart rate zone: between {a} and {b} beats. I adjust the incline and speed to keep you there.',
  'Parcours terminé, bravo{who} !': 'Route complete, well done{who}!', 'Séance arrêtée.': 'Session stopped.', '{duree}, {pas} pas, {dist}': '{duree}, {pas} steps, {dist}',
  'et {m} mètres de dénivelé.': 'and {m} metres of climbing.', 'Fréquence cardiaque moyenne : {v}.': 'Average heart rate: {v}.',
  'Prochaine étape dans 10 secondes : {etape}, pendant {duree}.': 'Next step in 10 seconds: {etape}, for {duree}.',
  'Mi-parcours{who}. Tu fais du bon travail, continue comme ça.': 'Halfway there{who}. You are doing great, keep it up.', 'Plus qu\'une minute{who} !': 'Just one minute left{who}!',
  'Cœur à {v}.': 'Heart rate {v}.', 'Étape {k}.': 'Step {k}.', '{etape}, pendant {duree}.': '{etape}, for {duree}.',
};
