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
  // zone cardio
  'Pas de fréquence cardiaque reçue : la zone cardio est en attente.': 'No heart rate received: the heart rate zone is on hold.',
  'un peu moins de pente': 'a little less incline', 'je ralentis un peu': 'slowing down a little', 'un peu plus de pente': 'a little more incline', 'j\'accélère un peu': 'speeding up a little',
  'Cœur à {v}, au-dessus de ta zone : {m}.': 'Heart rate {v}, above your zone: {m}.', 'Cœur à {v}, en dessous de ta zone : {m}.': 'Heart rate {v}, below your zone: {m}.',
  'Zone 1 · récupération': 'Zone 1 · recovery', 'Zone 2 · endurance': 'Zone 2 · endurance', 'Zone 3 · tempo': 'Zone 3 · tempo',
  // profil
  'Avec une fréquence cardiaque, formule de Keytel (sexe, âge, poids requis) ; sinon formule de marche. Elle surestime souvent la marche lente.':
    'With a heart rate, Keytel formula (sex, age and weight required); otherwise the walking formula. It often overestimates slow walking.',
  'Formule de marche de l\'ACSM : vitesse, pente, poids + lest, avec ton métabolisme de repos (Mifflin-St Jeor) si le profil est complet. La plus fiable pour la marche.':
    'ACSM walking formula: speed, incline, weight + load, with your resting metabolism (Mifflin-St Jeor) if your profile is complete. The most reliable for walking.',
  'FC max': 'Max HR', 'saisie': 'entered', 'estimée à {v} (208 − 0,7 × âge)': 'estimated at {v} (208 − 0.7 × age)', 'inconnue : renseigne ton âge': 'unknown: enter your age',
  'Ce sont des estimations.': 'These are estimates.', 'Libre (pas de régulation)': 'Free (no regulation)', '(renseigne ton âge)': '(enter your age)',
  'Zone perso': 'Custom zone', '(à régler dans ⚙)': '(set it in ⚙)',
  // éditeur, Mes parcours, décors
  'Supprimer « {nom} » ?': 'Delete “{nom}”?', 'Mon parcours': 'My route', 'Échauffement, on démarre en douceur.': 'Warm-up, starting gently.', 'Retour au calme.': 'Cool-down.',
  'Sans nom': 'Untitled', '(copie)': '(copy)', 'Arrêter le plan en cours ? Les séances déjà faites restent dans l\'historique.': 'Stop the current plan? Sessions already done stay in your history.',
  'Arrêter': 'Stop', 'Carte': 'Map', 'Choisir': 'Choose', 'Modifier': 'Edit', 'Pente (%)': 'Incline (%)', 'Monter': 'Move up', 'Descendre': 'Move down', 'Dupliquer': 'Duplicate',
  'Commentaire du coach (facultatif)': 'Coach comment (optional)', 'Ex. : la montée commence, garde le rythme': 'e.g. the climb starts, keep the pace',
  'Forêt': 'Forest', 'Montagne': 'Mountain', 'Bord de mer': 'Seaside', 'Ville': 'City',
  // objectif, records
  'Pense à exporter tes données de temps en temps : bouton ⚙, carte Sauvegarde.': 'Remember to export your data from time to time: ⚙ button, Backup card.',
  'Objectif de la semaine': 'Weekly goal', 'm de D+': 'm climb', 'Objectif atteint cette semaine !': 'Goal reached this week!',
  'Série : {n} semaines d\'affilée.': 'Streak: {n} weeks in a row.', 'Série : {n} semaine d\'affilée.': 'Streak: {n} week in a row.', 'Atteins-le pour lancer une série de semaines.': 'Reach it to start a weekly streak.',
  'Fixe-toi un objectif hebdomadaire en kilomètres, en dénivelé, ou les deux.': 'Set yourself a weekly goal for distance, climbing, or both.',
  'Miles par semaine': 'Miles per week', 'Km par semaine': 'Km per week', 'Ex. {n}': 'e.g. {n}', 'D+ par semaine (m)': 'Climb per week (m)', 'Records': 'Records',
  'Plus longue distance': 'Longest distance', 'Plus de dénivelé': 'Most climbing', 'Plus longue séance': 'Longest session', 'Plus de pas': 'Most steps', 'Plus lourd lest': 'Heaviest load',
  // historique
  'Supprimer les séances arrêtées ({n})': 'Delete stopped sessions ({n})', 'Aucune séance pour l\'instant.': 'No sessions yet.',
  'Chaque séance de plus d\'une minute est enregistrée ici automatiquement, avec sa durée, sa distance, son dénivelé et ses calories.':
    'Every session longer than one minute is saved here automatically, with its duration, distance, climb and calories.',
  'Cette semaine · {n} séances': 'This week · {n} sessions', 'Cette semaine · {n} séance': 'This week · {n} session', 'de marche': 'walking', 'parcourus': 'covered',
  'de dénivelé': 'climbed', 'kcal estimées': 'kcal (estimated)', 'Kilomètres par semaine': 'Kilometres per week', 'séances au total': 'sessions in total', 'au total': 'in total',
  'de D+ au total': 'climbed in total', '(arrêtée)': '(stopped)', 'Lest {kg} kg': 'Load {kg} kg', 'Vitesse moyenne': 'Average speed', 'Vitesse max': 'Max speed', 'Pente max': 'Max incline',
  'Cœur moyen': 'Average heart rate', 'Cœur max': 'Max heart rate', 'Vitesse, pente et fréquence cardiaque pendant la séance': 'Speed, incline and heart rate during the session',
  'Pente': 'Incline', 'Fichier pour Strava ou Garmin Connect': 'File for Strava or Garmin Connect', 'Supprimer cette séance de l\'historique ?': 'Delete this session from your history?',
  'Supprimer les {n} séances arrêtées de l\'historique ? Les séances terminées sont conservées.': 'Delete the {n} stopped sessions from your history? Completed sessions are kept.',
  'Supprimer la séance arrêtée de l\'historique ? Les séances terminées sont conservées.': 'Delete the stopped session from your history? Completed sessions are kept.',
  // coach vocal : nombres et unités prononcés
  '{v} miles': '{v} miles', '{v} kilomètres': '{v} kilometres', '{v} miles à l\'heure': '{v} miles per hour', '{v} kilomètres heure': '{v} kilometres per hour',
  'pente {v} pour cent': 'incline {v} percent', 'sur le plat': 'on the flat', '{n} minutes': '{n} minutes', '{n} minute': '{n} minute', '{n} secondes': '{n} seconds',
  'On repart. {etape}.': 'Off we go again. {etape}.',
  // records, capteur, reprise, voix, erreurs
  'Nouveau record de {r} !': 'New record for {r}!', 'et de': 'and', 'Objectif de la semaine atteint, bravo !': 'Weekly goal reached, well done!',
  'distance': 'distance', 'dénivelé': 'climbing', 'durée': 'duration', 'lest': 'load',
  'Capteur': 'Sensor', 'en attente…': 'waiting…', 'Pouls du tapis : {v} bpm': 'Treadmill pulse: {v} bpm',
  'Une séance interrompue a été retrouvée : « {nom} », {d} de marche. La reprendre ?': 'An interrupted session was found: “{nom}”, {d} of walking. Resume it?',
  'Enregistrer et terminer': 'Save and finish', 'Séance retrouvée, en pause.': 'Session recovered, paused.',
  'Connecte le tapis (onglet Tapis) si besoin, puis appuie sur Reprendre.': 'Connect the treadmill (Treadmill tab) if needed, then press Resume.',
  // Quoi de neuf
  'Langue et unités dans leur propre carte, en haut des Réglages.': 'Language and units in their own card, at the top of Settings.',
  'Le lien vers la présentation marche aussi depuis l\'appli installée.': 'The link to the overview page now also works from the installed app.',
  'Écran de séance remis d\'aplomb : grand compte à rebours de l\'étape, boutons − et + plus larges, barre des étapes visible.': 'Session screen fixed: large step countdown, wider − and + buttons, step bar visible again.',
  'Musiques lues à leur vitesse normale. Pour caler leur tempo sur tes pas : case à cocher dans Médias.': 'Music plays at its normal speed. To match its tempo to your steps: checkbox in Media.',
  'Titre du morceau au-dessus des boutons du lecteur.': 'Track title above the player buttons.',
  'Écran Parcours : les quatre façons de marcher au même niveau. La randonnée sur carte ouvre l\'import GPX et les exemples.': 'Routes screen: the four ways to walk are now on the same level. Hike on a map opens the GPX import and the samples.',
  'Sécurité : la bibliothèque de la carte 3D est vérifiée avant d\'être chargée.': 'Security: the 3D map library is verified before it loads.',
  'Plus sobre : les musiques de Treadtrek et la carte des randonnées déjà faites restent sur le téléphone, sans nouveau téléchargement.': 'Lighter: Treadtrek music and the map of hikes you have already done stay on your phone, with no new download.',
  'Quoi de neuf dans la version {v}': 'What\'s new in version {v}', 'OK, compris': 'OK, got it',
  'Cet encadré « Quoi de neuf » après chaque mise à jour.': 'This “What\'s new” box after each update.',
  'Mentions légales, confidentialité et page de contact : Réglages, carte Aide.': 'Legal notice, privacy and contact page: Settings, Help card.',
  'Vidéos YouTube lues en mode sans cookie.': 'YouTube videos play in cookie-free mode.', 'L\'appli existe en anglais.': 'The app is available in English.',
  'Kilomètres ou miles, au choix dans Réglages, carte Apparence.': 'Kilometres or miles, to choose in Settings, Appearance card.',
  'Numéro de version en bas des Réglages.': 'Version number at the bottom of Settings.',
  'Treadtrek version {v} du {d}': 'Treadtrek version {v}, {d}', 'erreur {n}': 'error {n}', 'Connexion…': 'Connecting…', 'Reconnexion… {n}/8': 'Reconnecting… {n}/8',
  'FTMS (standard)': 'FTMS (standard)', 'Propriétaire 0xFFF0 (expérimental)': 'Proprietary 0xFFF0 (experimental)', 'Simulateur': 'Simulator',
  'Automatique (français)': 'Automatic (English)', 'Ce navigateur ne propose pas de synthèse vocale.': 'This browser does not offer speech synthesis.',
  'Bonjour ! Prêt pour la montée au col ? {etape}.': 'Hello! Ready for the climb to the pass? {etape}.',
  'écran {v} introuvable': 'screen {v} not found', 'relief introuvable. Vérifie la connexion internet et réessaie': 'terrain not found. Check your internet connection and try again',
  'carte indisponible': 'map unavailable', 'ce tracé n\'a pas d\'altitudes': 'this track has no elevation data', 'Prêt. Appuie sur Démarrer.': 'Ready. Press Start.',
};
