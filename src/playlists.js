// Playlists fournies par Treadtrek (fichiers du dossier music/, lus depuis le site puis gardés sur le téléphone) :
// nom, compositeur, poids de l'ensemble (Mo), morceaux [fichier, titre, durée, tempo (calculé comme detectBpm)].
// La clé « lib » (Trip hop) est celle de l'ancienne liste unique : le choix enregistré des utilisateurs reste valable.
export const PL = {
  lib: {name:'Trip hop', by:'Masta YoYo & Drwil', size:39, tracks:[
    ['sluv.mp3', 'Sluv', '7:38', 104], ['this-is-not-live.mp3', 'This Is Not Live', '1:55', 100], ['bot-rock.mp3', 'Bot Rock', '3:16', 130],
    ['wilydoob-it-1.mp3', 'Wilydoob It, partie 1', '2:59', 106], ['wilydoob-it-2.mp3', 'Wilydoob It, partie 2', '3:36', 108], ['i-say-good.mp3', 'I Say Good', '3:49', 126],
    ['is-soloves.mp3', 'ISSoloves', '4:08', 84], ['tav-light.mp3', 'Tav Light', '3:37', 120], ['was-summer.mp3', 'Was Summer', '5:15', 120],
    ['4-tweetsa.mp3', '4 Tweetsa', '4:47', 157], ['like-crooking.mp3', 'Like Crooking', '4:50', 120], ['image-piano.mp3', 'Image Piano', '10:28', 120]]},
  boom: {name:'Boom bap', by:'Drwil', size:29, tracks:[
    ['ace.mp3', 'Ace feat. Drw', '1:54', 91], ['barrino.mp3', 'Barrino feat. Drw', '2:31', 115], ['bettye.mp3', 'Bettye feat. Drw', '2:11', 106],
    ['chica.mp3', 'Chica feat. Drw', '1:12', 129], ['claudia.mp3', 'Claudia feat. Drw', '2:50', 100], ['who-got-me-wrap-me.mp3', 'Who Got Me × Wrap Me', '3:20', 125],
    ['dutch.mp3', 'Dutch feat. Drw', '2:19', 104], ['huston.mp3', 'Huston feat. Drw', '2:29', 155], ['sanity.mp3', 'Sanity feat. Drw', '2:25', 136],
    ['straight-up.mp3', 'Straight Up feat. Drw', '2:48', 115], ['trempees.mp3', 'Trempées feat. Drw × LolO', '3:02', 123], ['ego-live-trinnping.mp3', 'Ego Live Trinnping', '3:05', 136],
    ['rap-is-something-you-do.mp3', 'Rap Is Something You Do', '2:50', 115], ['shine.mp3', 'Shine feat. Drw', '3:20', 106], ['switch.mp3', 'Switch', '2:20', 159],
    ['on-and-on.mp3', 'On and On', '2:52', 85]]},
};
// tous les morceaux fournis, toutes playlists confondues
export const LIB = Object.values(PL).flatMap(p => p.tracks);
