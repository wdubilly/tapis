// Historique des versions (Réglages › À propos) : toutes les nouveautés, la dernière version dépliée. Après une mise à jour, une
// pastille sur ⚙ et la ligne « À propos » l'annoncent, jusqu'à ce qu'on ouvre la page.
import { APP_V } from './config.js';
import { $ } from './dom.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { ctx, saveSet, set } from './store.js';

// nouveautés, de la plus récente à la plus ancienne, écrites en français (traduites à l'affichage).
// À chaque mise en ligne : ajouter en tête la nouvelle version (un test vérifie que la première est APP_V).
export const NEWS = [
  ['2.2.1', ['Marcher : « ← Changer de mood » remplace « ← Changer de mode », pour revenir aux 4 salles.']],
  ['2.2.0', ['Version 2.2 : 4 salles, 4 moods, un niveau, des défis et des villes à gagner.', 'Tapis sans Bluetooth : « Mon tapis n\'a pas de Bluetooth » (accueil, écran Tapis) déroule la séance, et tu règles ton tapis à la main. Tes séances font gagner XP et villes avec une ceinture cardio qui montre l\'effort, ou sur ta parole : « J\'ai bien marché sur mon tapis » dans le bilan.']],
  ['2.1.74', ['Gaming mood : un passe, offert une seule fois, ouvre toi-même la ville de ton choix (« Ouvrir avec mon passe ») ; les autres se gagnent. Toutes les villes à gagner sont maintenant visibles sous cadenas.']],
  ['2.1.73', ['Gaming mood : les villes se gagnent. Une seule ouverte au départ, la plus courte ; chaque niveau gagné et chaque ville bouclée en entier en ouvrent une de plus, de la plus courte à la plus longue. Seules comptent les séances sur un vrai tapis ; les villes déjà marchées restent ouvertes.']],
  ['2.1.72', ['Apparence : l\'ambiance énergique, claire et colorée, est maintenant celle par défaut. Si tu avais déjà choisi une ambiance (sombre, nature), elle reste ; Réglages › Apparence pour changer.']],
  ['2.1.71', ['Marcher : 4 salles, 4 moods. Choisis ton mood : Gaming (ville en 3D), Natural (randonnées sur carte), Fitness (séances illustrées) ou Training (plan sur plusieurs jours), chacune avec sa couleur et sa capture d\'écran.', 'Côté jeu : ton niveau (une minute marchée = 1 XP), ta série de jours d\'affilée, et un défi par salle. « Pour toi » signale la salle que tu fréquentes le plus : une idée seulement, toutes restent ouvertes.']],
  ['2.1.70', ['Appli plus légère (EcoIndex) : la liste des villes n\'est dessinée qu\'une fois ouverte, ses 16 captures tiennent dans une seule image, et une seule durée de promenade en tête de liste remplace celle de chaque ville.']],
  ['2.1.69', ['Villes en 3D : une ligne basse par ville, avec une mini capture de la ville en 3D et la forme de sa boucle en petit : trois fois plus de villes à l\'écran, moins à faire défiler.']],
  ['2.1.68', ['Ville en 3D : Erevan retrouve sa pierre rose (tuf) sur les façades, et une route un peu plus claire.']],
  ['2.1.67', ['Marcher : « Reprendre » le dernier parcours est maintenant sous les quatre tuiles.']],
  ['2.1.66', ['Appli plus réactive : la ville 3D ne se dessine plus, et l\'écran Séance ne se recalcule plus, quand tu es sur un autre écran ; les menus répondent à chaque appui.', 'Mise à jour : le bandeau s\'affiche aussi quand le téléchargement de la nouvelle version commence avant la fin du démarrage de l\'appli.']],
  ['2.1.65', ['Lecteur : les jauges sont plus petites et toutes alignées sur la même ligne, en bas de l\'écran.']],
  ['2.1.64', ['Musique : Ma playlist. Dans la liste ♪, + ajoute un morceau de n\'importe quelle playlist (ou « Tout ajouter » pour partir d\'une playlist entière) ; dans Ma playlist, ↑ ↓ changent l\'ordre et ✕ retire un morceau. Elle se joue dans ton ordre.']],
  ['2.1.63', ['Ville en 3D : les gyrophares de la police, des ambulances et des pompiers clignotent, à gauche puis à droite, et le feu orange du camion poubelle aussi.']],
  ['2.1.62', ['Villes en 3D : choisis la durée de la promenade sur la carte de la ville : une boucle (par défaut), 20 min à 1 h 30, ou un nombre de pas 👣 (la séance finit au compte) ; la petite carte ne montre que le morceau à marcher, ou compte les tours.']],
  ['2.1.61', ['Mise à jour de l\'appli : un bandeau « Mise à jour vers la version… » s\'affiche pendant le téléchargement de la nouvelle version, puis « Prête, redémarrage » juste avant que la page se recharge ; jamais pendant une séance.']],
  ['2.1.60', ['Lecteur : le temps de l\'étape et le temps restant passent en jauges, comme la vitesse et la pente ; celle de l\'étape se remplit, celle du temps restant se vide.', 'Lecteur : sous « étape n/N », le prochain changement du tapis (vitesse, pente) est écrit en petit avant qu\'il arrive.', 'Lecteur réduit : la roue ⚙ et la petite carte ne cachent plus la distance ni les autres mesures.']],
  ['2.1.59', ['Villes en 3D : le dénivelé de chaque boucle est affiché sur sa carte.', 'Ville en 3D : police, ambulances, pompiers et camions poubelle passent de temps en temps ; des vols d\'oiseaux, des mouettes en bord de mer, des pigeons qui s\'envolent à ton approche, et parfois un avion avec sa traînée.', 'Ville en 3D : un parcours de ville trop court pour faire sa boucle en entier est allongé de quelques cycles (tes étapes sont gardées) ; drwil retrouve son pull bleu, avec des lunettes de soleil ; en plein écran, la carte et ⚙ remontent.', 'Pente : en séance, l\'affichage montre la pente comptée ; un tapis qui annonce toujours 0 % ne fait plus croire qu\'il est resté à plat.']],
  ['2.1.58', ['Ville en 3D : matières calculées sur les murs de toutes les villes, choisies pour chaque région (brique en terre cuite à Paris, Manhattan et Erevan, pierre en Provence, en Italie et dans les Balkans) ; plus aucune texture de mur à télécharger.']],
  ['2.1.57', ['Ville en 3D : murs en matières calculées sur l\'appareil (enduit, pierre de taille, bois à planches), aux couleurs de la région, à Port-Louis, Porto et Viana do Castelo.']],
  ['2.1.56', ['Ville en 3D : personnages v2. drwil en randonneur (veste vert sapin, sac en toile à bretelles, chaussures de randonnée, barbe courte), Ley avec une coupe afro, le chien avec un collier à médaille et un poitrail crème.']],
  ['2.1.55', ['Lecteur : vitesse, pente et cœur en jauges, comme les compteurs d\'une voiture (décochables dans ⚙). Le nom de la ville et de la rue s\'efface après quelques secondes et revient à chaque nouvelle rue.']],
  ['2.1.54', ['Ville en 3D : hauts-fonds d\'eau claire le long du rivage de la mer, à Port-Louis et à Doha.']],
  ['2.1.53', ['Ville en 3D : mer turquoise et route plus claire dans l\'océan Indien (Port-Louis).']],
  ['2.1.52', ['Ville en 3D : vitres plus claires qui reflètent le ciel, et pelouses d\'un vert plus tendre, réglées par région.']],
  ['2.1.51', ['Ville en 3D : façades d\'azulejos bleus et blancs au Portugal, moucharabiehs de bois dans le Golfe et en Inde ; décor dans toutes les régions (jarres et parasols à Doha, bornes d\'incendie à New York, bancs de bois ailleurs) ; le regard ne se tourne plus vers le mur d\'une ruelle étroite.']],
  ['2.1.50', ['Ville en 3D : plein jour plus lumineux, ciel bleu profond et nuages, ombres douces dès l\'image équilibrée, trottoirs aux couleurs de la région, bordures au coin arrondi, palmiers courbés, varangues créoles à lambrequins sur les maisons de l\'océan Indien, et décor le long du parcours (parasols, transats, rochers et postes de secours à Port-Louis, pots fleuris et bancs de pierre au Portugal, en Italie et en Provence).']],
  ['2.1.49', ['Ville en 3D : les motos ont maintenant leur pilote casqué, en trois couleurs.']],
  ['2.1.48', ['Ville en 3D : le relief est là : le sol, les rues, les bâtiments, les arbres et les voitures suivent les collines, la rue reste à plat en travers, et la roche affleure sur les flancs raides.', 'Ville en 3D : en Provence, les maisons ont leur toit de tuiles et une hauteur plus juste ; partout, les abris et garages sont bas, les vignes vertes, et aucun arbre ne pousse plus sur un chemin.']],
  ['2.1.47', ['Ville en 3D : première randonnée tirée d\'un tracé GPX, Vidauban et la colline de Châteauneuf (7,5 km, jusqu\'à 8 % de pente), du village à la forêt de la colline et retour.', 'Ville en 3D : quand le parcours traverse un bois, des chênes verts et des pins le bordent.', 'Ville en 3D : le regard se tourne vers les monuments qu\'on longe, et de temps en temps vers un côté de la rue.', 'Temps restant : il compte chaque étape à sa vitesse prévue ; l\'échauffement, plus lent, ne l\'allonge plus (61 min annoncées, 61 min affichées).', 'Coach : après le compte à rebours, la voix dit « C\'est parti » au lieu de « C\'est appliqué ».']],
  ['2.1.46', ['Ville en 3D : chaque carte annonce la durée prévue du parcours (environ 1 h 06 pour Porto, au rythme prévu ; plus vite, tu finis plus tôt).', 'Calories : le bilan de séance et le profil expliquent pourquoi le tapis ou une montre en affichent souvent plus, parfois le double (calories du repos, poids par défaut).']],
  ['2.1.45', ['Ville en 3D : la séance dure assez longtemps pour faire toute la boucle (environ une heure pour Porto ou Podgorica) ; une petite boucle garde ses 31 minutes.', 'Pente : un tapis qui annonce une pente figée à 0 % n\'est plus ramené à plat par l\'appli au milieu d\'une montée, et ses calories et son dénivelé comptent la pente demandée.']],
  ['2.1.44', ['Ville en 3D : nouvelle ville, Viana do Castelo (Portugal), de la praça da República au bord du Lima, au navire Gil Eanes et au fort de Santiago da Barra.', 'Ville en 3D : nouvelle ville, Cisterna di Latina (Italie), du palais Caetani et de la piazza XIX Marzo aux places du centre.', 'Ville en 3D : nouvelle ville, Porto San Giorgio (Italie), de la Rocca Tiepolo et de la vieille ville au bord de mer, avec ses arches colorées.']],
  ['2.1.43', ['Ville en 3D : nouvelle ville, Podgorica (Monténégro), de la tour de l\'horloge de la vieille ville à la place de l\'Indépendance et au pont du Millénaire, puis la montée sur la colline de Gorica.', 'Ville en 3D : nouvelle région Balkans : maisons de pierre et de crépi, toits de tuiles et immeubles de l\'époque yougoslave.']],
  ['2.1.42', ['Ville en 3D : nouvelle ville, Porto, avec du dénivelé : de la Ribeira à la tour des Clérigos et à la cathédrale, puis le pont Dom-Luís par le haut, les quais de Gaia et le retour par le bas.', 'Ville en 3D : nouvelle région Portugal : façades d\'azulejos, encadrements de granit, toits de tuiles et rues pavées.']],
  ['2.1.41', ['Ville en 3D : nouvelle ville, Port-Louis (île Maurice), du Caudan à la citadelle par la place d\'Armes et le jardin de la Compagnie, retour par Chinatown et l\'Aapravasi Ghat.', 'Ville en 3D : nouvelle région océan Indien (Maurice, La Réunion, Seychelles, Madagascar) : cases créoles aux volets colorés, toits de tôle, vérandas, palmiers et eau de lagon.']],
  ['2.1.40', ['Ville 3D : des voitures aux formes arrondies (capot, pare-brise, roues), plus légères à afficher.', 'Ville 3D : les immeubles proches du parcours ont une corniche, et des toits en pente à Paris (zinc) et en Italie (tuiles).']],
  ['2.1.39', ['Ressenti de fin de séance : les quatre choix sont centrés et de même largeur.', 'Au départ, le rappel que tu peux changer la vitesse et la pente quand tu veux est dit à voix haute au lieu d\'être écrit.']],
  ['2.1.38', ['Ville en 3D : le nom de la rue où tu marches est toujours affiché sous le nom de la ville, aussi en plein écran.', 'Coach : la voix est plus aiguë par défaut (le timbre se change dans Réglages ou le panneau ⚙).', 'Changement d\'étape : la suite est annoncée 10 secondes avant, avec les valeurs qui seront vraiment appliquées, la voix compte 3, 2, 1, puis confirme « C\'est appliqué » sans tout redire.']],
  ['2.1.37', ['Ville en 3D : le nom de la ville où tu marches s\'affiche au-dessus de la petite carte, aussi en plein écran.']],
  ['2.1.36', ['Ville en 3D : un seul choix « Je marche » — seul(e) à hauteur d\'yeux, avec un personnage selon ton profil, avec drwil, avec Ley ou avec ton chien (dans Réglages ou le panneau ⚙ du lecteur).']],
  ['2.1.35', ['Le nom du personnage n\'est plus écrit au-dessus de sa tête : il reste sur son sac à dos.']],
  ['2.1.34', ['Un personnage au choix devant toi dans la ville 3D : drwil, Ley, ou un chien (« Automatique » suit le sexe du profil, et prend le chien s\'il n\'est pas renseigné). Le nom est plus lisible, sur une plaque sombre au dos et au-dessus de la tête.']],
  ['2.1.33', ['Le personnage porte « drwil » sur son sac à dos. Les clôtures et haies s\'ouvrent là où le chemin passe (plus de barrière traversée), et les piétons ne s\'écartent plus dans les murs.']],
  ['2.1.32', ['Le personnage de la ville en 3D est plus joli (formes arrondies, genoux, coudes, sac à dos, visage) et plus vivant : de temps en temps il tourne la tête vers toi, te fait signe de venir ou te salue, et si tu t\'arrêtes il t\'invite à repartir.']],
  ['2.1.31', ['Ville en 3D : choisis ta vue, à hauteur d\'yeux ou avec un personnage qui marche devant toi, vu de derrière (Réglages › Ville en 3D, ou panneau ⚙ du lecteur).']],
  ['2.1.30', ['Parcours (carte, ville en 3D) : la position suit la distance réellement marchée. Si tu accélères, tu arrives plus tôt, et le temps restant se recalcule avec ta vitesse du moment.']],
  ['2.1.29', ['Panneau d\'options du lecteur : la barre avec le bouton ✕ reste toujours visible en haut, même quand on fait défiler la liste.']],
  ['2.1.28', ['Voix du coach : un réglage de timbre (plus grave pour une voix d\'homme, plus aigu pour une voix de femme), dans Réglages et dans le panneau ⚙, avec un bouton pour essayer.']],
  ['2.1.27', ['Lecteur : le panneau ⚙ couvre tout l\'écran, avec son ✕ toujours en haut, et on y règle aussi la voix du coach.']],
  ['2.1.26', ['Lecteur : un panneau ⚙ qui se replie, commun à la ville 3D, à la carte et à la vidéo, pour choisir chaque mesure affichée, montrer les commandes du tapis et garder la barre audio complète en plein écran.']],
  ['2.1.25', ['Tapis sans pente motorisée : si ton tapis ne gère pas la pente, Treadtrek ne lui en envoie plus et te dit de la régler à la main.']],
  ['2.1.24', ['Ville en 3D : les piétons devant toi gardent leur côté quand tu les dépasses, au lieu de passer d\'un côté à l\'autre.']],
  ['2.1.23', ['Ville en 3D : le regard tourne plus doucement dans les passages en zigzag (parvis de Notre-Dame, à Paris), au lieu de balayer la rue de gauche à droite.']],
  ['2.1.22', ['Fin de séance : la musique baisse doucement au lieu de s\'arrêter net, des applaudissements saluent un parcours terminé, et le ressenti se choisit dans une fenêtre (ou plus tard, dans le bilan).', 'Séance : un rappel indique que tu peux régler vitesse et pente à ta guise.', 'Randonnée sur carte : les sept exemples de parcours GPX sont de retour.']],
  ['2.1.21', ['Ville en 3D : la séance proposée à l\'ouverture d\'une ville commence par 3 minutes d\'échauffement, alterne 3 minutes tranquilles (4,2 km/h) et 2 minutes plus soutenues (5 km/h), pour la même vitesse moyenne de 4,5 km/h, et finit par 3 minutes de retour au calme à plat, sans suivre la pente de la rue. Les villes déjà choisies gardent leur séance.']],
  ['2.1.20', ['Séance : la vitesse et la pente que tu ajoutes à la main sont gardées d\'une étape à l\'autre, et la voix annonce les valeurs réellement appliquées.']],
  ['2.1.19', ['Tapis : la vitesse et la pente réglées avec les boutons du tapis sont reprises par l\'appli au lieu d\'être écrasées quelques secondes plus tard par la consigne du programme ou la pente de la rue.']],
  ['2.1.18', ['Première visite : l\'accueil propose de connecter ton tapis ou d\'essayer sans tapis avec le simulateur. La carte porte maintenant un nom lisible par les lecteurs d\'écran : « Carte ».']],
  ['2.1.17', ['Ville en 3D : la ville n\'est plus téléchargée ni recalculée à chaque ouverture. Le moteur et les calculs lourds (rues, lampadaires, arbres, passages) sont gardés sur l\'appareil, et refaits seulement si la ville ou le moteur a été mis à jour.']],
  ['2.1.16', ['Petite carte : la partie déjà parcourue s\'affiche aussi sur iPhone, iPad et les navigateurs où elle restait orange.']],
  ['2.1.15', ['Ville en 3D et vue de marche : sur la petite carte, la partie du parcours déjà faite change de couleur.']],
  ['2.1.14', ['Pas : objectif par jour (10 000 par défaut, réglable avec les objectifs de l\'historique), qui additionne toutes les séances de la journée, avec une jauge sur l\'écran Séance et le coach qui dit ce qu\'il reste. Séances au nombre de pas (3 400, 5 000 ou 10 000), finies au compte ; plan « 10 000 pas » revu, jusqu\'à 10 000 pas d\'un coup.']],
  ['2.1.13', ['Plan d\'entraînement : rappels dans le calendrier du téléphone (Google Agenda ou fichier .ics) aux jours et à l\'heure choisis, jusqu\'à la fin du plan, avec une alerte 10 minutes avant.']],
  ['2.1.12', ['Cinq nouveaux plans d\'entraînement : Perte de poids (8 semaines), Objectif 10 000 pas par jour, Marche rapide : 10 km, Côtes et cardio, et Entretien, sans fin. En fin de plan, un bilan (séances, distance, dénivelé, calories, ressentis) ; après des séances manquées, le plan peut se décaler d\'une semaine.']],
  ['2.1.11', ['Réglages › Mes données : option pour partager anonymement tes ressentis de fin de séance (décochée par défaut), une fois par semaine, pour améliorer les programmes. Seulement pour les parcours, villes et plans de Treadtrek ; rien de ton profil ni de tes propres parcours.']],
  ['2.1.10', ['Vidéo : une liste de vidéos par parcours (« + Ajouter une vidéo à la suite »), lues l\'une après l\'autre, avec ⏮ ⏭ pour passer de l\'une à l\'autre ; à la fin, ↻ relance la vidéo.', 'Fin de séance : un appui pour dire comment c\'était (facile, bien, dur, trop dur). Le plan d\'entraînement s\'ajuste après deux séances trop dures ou trop faciles, le coach s\'en souvient au départ du même parcours, et l\'historique le montre.']],
  ['2.1.9', ['Ville en 3D : les rues ont leur relief. Le tapis suit les montées et les descentes en plus de la pente prévue, la vue se lève dans les côtes et le coach annonce les montées.', 'Vidéo : boutons pause, reculer ou avancer de 30 s, et 🎬/🎵 pour choisir le son de la vidéo ou la musique. La vidéo ne repart plus en boucle : à la fin, la musique prend le relais.', 'Fin de séance : la vidéo en cours continue, à vitesse normale.', 'Calories : seules les calories actives sont comptées, sans celles du repos, comme sur le tapis et les montres.']],
  ['2.1.8', ['Ville en 3D : nouvelle ville, Venise, du pont du Rialto à la place Saint-Marc par les Mercerie, avec ses passages couverts et ses quais.', 'Ville en 3D : la nuit, en profil Qualité, un halo autour des vitres et des lampadaires ; ombres adoucies.', 'New York : escaliers de secours sur la brique et enseignes lumineuses au-dessus des boutiques.', 'Ville en 3D : le ciel se reflète sur l\'eau.']],
  ['2.1.7', ['Ville en 3D : nouvelle ville, New York Midtown (Times Square, Bryant Park, 5e Avenue, Rockefeller Center), avec ses gratte-ciel en gradins, ses façades de brique et de verre et ses taxis.']],
  ['2.1.6', ['Plein écran épuré : quatre mesures sur une ligne (un appui montre les autres), le coach en bulle, la musique en pastille, des commandes et une carte plus discrètes.']],
  ['2.1.5', ['Ville en 3D : les fenêtres et les visages des passants ne clignotent plus au loin.']],
  ['2.1.4', ['Ville en 3D : corrigé, la ville ne boucle plus sur quelques mètres avec certains tapis (Corniche de Doha notamment).', 'Ville en 3D : cadrage plus large, horizon plus bas pour voir les façades, et les passants s\'écartent au lieu de te boucher la vue.']],
  ['2.1.3', ['Plan d\'entraînement en anglais : le titre du plan en cours est maintenant traduit.']],
  ['2.1.2', ['Soutien plus discret : la question ne vient qu\'après plusieurs jours de marche, plutôt à un moment fort (50 km, record), au plus tous les 2 à 3 mois, et commence par « Treadtrek te plaît ? ».', 'Vue de marche : en lecteur réduit, seul le bouton de vue reste, en haut à gauche ; la petite carte s\'affiche en plein écran.']],
  ['2.1.1', ['Vue de marche : la petite carte du tracé, avec ta position, en haut à droite ; les boutons restent visibles.']],
  ['2.1.0', ['Randonnée sur carte : nouvelle « Vue de marche », la caméra derrière toi, près du sol, qui regarde le chemin et le relief devant. Bouton sur la carte pendant la randonnée.']],
  ['2.0.9', ['Le menu ☰ s\'ouvre sur quatre thèmes : Moi, Pendant la marche, L\'appli, Treadtrek. Chacun mène à ses réglages.']],
  ['2.0.8', ['Le bouton ⚙ devient un menu ☰, rangé par sujet : Moi, Pendant la marche, L\'appli, Treadtrek.', 'Lien ouvert depuis un SMS ou une autre appli : si le navigateur ne gère pas le Bluetooth, l\'appli l\'explique et propose de rouvrir la page dans Chrome (ou de copier le lien pour Bluefy).', 'Plus de rapport de compatibilité envoyé quand le test n\'a rien pu mesurer.']],
  ['2.0.7', ['La pastille de mise à jour mène jusqu\'à la ligne « À propos » des réglages, marquée elle aussi.']],
  ['2.0.6', ['Pendant une séance, Présentation, Contact et mentions légales s\'ouvrent dans un nouvel onglet : la séance continue. Quitter la page demande confirmation.']],
  ['2.0.5', ['Ville en 3D : les motos roulent enfin dans le bon sens.', 'Ville en 3D : les voitures gardent leurs distances et ne se cognent plus.']],
  ['2.0.4', ['Ville en 3D : elle avance à la vitesse de ton tapis, sans à-coups, même quand le tapis compte sa distance par paliers.']],
  ['2.0.3', ['Les nouveautés passent dans Réglages › À propos, avec l\'historique de toutes les versions ; une pastille sur ⚙ les annonce.', 'Ville en 3D : trottoirs dallés, qui défilent sous tes pieds. On voit enfin qu\'on avance, même au milieu d\'une grande place comme à Erevan.']],
  ['2.0.2', ['Connexion du tapis plus claire : à la première, « prêt à l\'emploi », les règles de sécurité et les façons de marcher ; ensuite, un simple « connecté, prêt ».']],
  ['2.0.1', ['Ville en 3D plus fluide sur téléphone : moins d\'objets à dessiner, et l\'image s\'adapte d\'elle-même si le téléphone peine.']],
  ['2.0.0', ['Navigation plus simple : l\'onglet « Marcher » remplace Parcours et Séance. Choisis un mode (ou reprends ton dernier parcours), précise-le, puis démarre.',
    'Nouveau : marche dans une vraie ville en 3D (Doha, Pune, Rome, Paris, Erevan). Elle avance au rythme du tapis ; glisse le doigt pour regarder autour, double appui pour revenir droit devant. Tuile « Ville en 3D ».',
    'Temples, minarets, coupoles, fleuves et bord de mer sont à leur vraie place, et les rues sont animées. Pluie, nuit et qualité de l\'image : Réglages, rubrique « Ville en 3D ».',
    'Nouveau : Réglages › Tapis et sécurité, « Test de compatibilité de mon tapis » : il vérifie ton tapis sans le démarrer et envoie le rapport au développeur si tu veux.',
    'Nouveau réglage : ta vitesse de départ préférée (Réglages › Profil). Tous les parcours partent à cette vitesse et gardent leurs écarts.',
    'Pendant la promenade en ville, une petite carte montre la boucle, les rues autour, où tu en es et le nom de la rue. Le bouton ⚙ sous la carte règle l\'image, la lumière et la pluie sans quitter la séance.',
    'La musique part en Aléatoire par défaut (toutes les playlists mélangées), tant que tu n\'as pas choisi la tienne.',
    'En plein écran, toutes les mesures restent bien lisibles : distance, dénivelé, calories et pas en plus.',
    'L\'onglet Tapis passe en haut de l\'écran : « Connecter le tapis » le connecte d\'un appui ; une fois connecté, la pastille affiche son nom et ouvre la page du tapis.',
    'Si le tapis est déjà connecté à un autre téléphone ou piloté par une autre appli, l\'onglet Tapis le dit.',
    'Tes tapis sont retenus (chez toi, à la salle…) : « Connecter le tapis » propose le dernier, ou « Autre tapis » pour en choisir un autre (Chrome).',
    'Treadtrek reste gratuit et sans pub. Pour soutenir le projet : Réglages › Soutenir Treadtrek.',
    'Nouveaux tapis pilotés : Domyos (Decathlon), WalkingPad, FitShow, Sole, LifeSpan et Pafers (en cours de validation). D\'autres marques sont reconnues (ProForm, Bowflex…) : leur rapport de compatibilité nous aide à les ajouter.',
    'À la première connexion d\'un tapis, son test de compatibilité se fait tout seul, sans le démarrer : le bilan s\'affiche aussitôt et un rapport technique (rien de ton profil) nous aide à prendre en charge plus de tapis (désactivable).',
    'À la connexion, Treadtrek reprend les limites de vitesse et de pente de ton tapis quand elles sont plus étroites que les siennes (jamais l\'inverse sans ton accord).']],
  ['1.2.3', ['Les randonnées sur carte ont leur aperçu : tracé, dénivelé, distance, durée. Aussi celles que tu importes. Pour les exemples, « Choisir » lance la randonnée, « Voir la carte » ouvre sa fiche.']],
  ['1.2.2', ['« Lancer un parcours » propose aussi les randonnées sur carte d\'exemple que tu n\'as pas encore essayées.']],
  ['1.2.1', ['En plein écran (vidéo ou carte), le lecteur de musique et sa liste de lecture restent visibles.']],
  ['1.2.0', ['Nouvelle playlist Boom bap par Drwil (16 morceaux), à côté de la Trip hop de Masta YoYo & Drwil. Ou Aléatoire, qui pioche dans toutes les playlists et dans tes musiques.', 'Pendant la séance, la touche ♪ ouvre la liste de lecture : choisis la playlist et le morceau. Bouton « morceau précédent ».', 'Dans Médias, ajoute à ta playlist les morceaux de Treadtrek que tu préfères.']],
  ['1.1.12', ['Langue et apparence ont chacune leur rubrique dans les réglages.']],
  ['1.1.11', ['Présentation et contact ont chacun leur entrée dans les réglages.']],
  ['1.1.10', ['Le partage et l\'aide ont leur propre entrée dans les réglages ; la version et les mentions légales sont dans « À propos ».']],
  ['1.1.9', ['Réglages rangés par rubrique : profil, coach et séance, tapis, langue et apparence, données, aide. Nouvelle icône d\'engrenage.']],
  ['1.1.8', ['Randonnées sur carte : départ immédiat sur le sentier, les 3 premières minutes en douceur pour s\'échauffer. Tes randonnées enregistrées sont converties.']],
  ['1.1.7', ['Écran Parcours allégé : tes parcours enregistrés s\'ouvrent avec la tuile « Lancer un parcours ».']],
  ['1.1.6', ['Plus sobre : les musiques de Treadtrek et la carte des randonnées déjà faites restent sur le téléphone, sans nouveau téléchargement.']],
  ['1.1.5', ['Sécurité : la bibliothèque de la carte 3D est vérifiée avant d\'être chargée.']],
  ['1.1.4', ['Écran Parcours : les quatre façons de marcher au même niveau. La randonnée sur carte ouvre l\'import GPX et les exemples.']],
  ['1.1.3', ['Musiques lues à leur vitesse normale. Pour caler leur tempo sur tes pas : case à cocher dans Médias.', 'Titre du morceau au-dessus des boutons du lecteur.']],
  ['1.1.2', ['Écran de séance remis d\'aplomb : grand compte à rebours de l\'étape, boutons − et + plus larges, barre des étapes visible.']],
  ['1.1.1', ['Langue et unités dans leur propre carte, en haut des Réglages.', 'Le lien vers la présentation marche aussi depuis l\'appli installée.']],
  ['1.1.0', ['Cet encadré « Quoi de neuf » après chaque mise à jour.']],
  ['1.0.1', ['Mentions légales, confidentialité et page de contact : Réglages, carte Aide.', 'Vidéos YouTube lues en mode sans cookie.']],
  ['1.0.0', ['L\'appli existe en anglais.', 'Kilomètres ou miles, au choix dans Réglages, carte Apparence.', 'Numéro de version en bas des Réglages.']],
];
const num = v => v.split('.').reduce((a, x) => a * 1000 + +x, 0);
// nouveautés pas encore vues. Toute première ouverture (ni version vue, ni séance) : rien, tout est nouveau.
export const unseen = () => !set.seenV && !ctx.hist.length ? [] : NEWS.filter(([v]) => num(v) > num(set.seenV || '0.0.0')).slice(0, 3);
const seen = () => { if (set.seenV !== APP_V) { set.seenV = APP_V; saveSet(); } };

/** Une mise à jour pas encore regardée : pastille sur ⚙ (sinon, version retenue sans rien montrer). */
export function newsBadge() {
  const fresh = unseen().length > 0; $('bset').classList.toggle('fresh', fresh);
  if (!fresh) seen();
  return fresh;
}
/** L'historique, dans la page À propos ; l'ouvrir vaut lecture des nouveautés. */
export function renderHistory() {
  $('vhist').innerHTML = NEWS.map(([v, items], i) => '<details' + (i ? '' : ' open') + '><summary>' + esc(t('Version {v}', {v})) + '</summary><ul>' +
    items.map(x => '<li>' + esc(t(x)) + '</li>').join('') + '</ul></details>').join('');
  seen(); $('bset').classList.remove('fresh');
}
