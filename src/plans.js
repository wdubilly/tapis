// Plans d'entraînement sur plusieurs semaines.
// séances : [durée (min), difficulté 0-2, type du générateur]
export const PLANS = {
  rando:{n:'Préparer une randonnée en montagne', w:6, d:'3 séances par semaine : montée progressive, endurance à plat et côtes, de plus en plus longues et pentues.',
    s:w => [[30 + 5 * w, w < 2 ? 0 : 1, 'prog'], [35 + 5 * w, w < 3 ? 0 : 1, 'plat'], [30 + 5 * w, w < 2 ? 0 : w < 4 ? 1 : 2, 'cotes']]},
  reprise:{n:'Reprise en douceur', w:4, d:'3 séances faciles par semaine, de 20 à 40 minutes.',
    s:w => [[20 + 5 * w, 0, 'plat'], [20 + 5 * w, 0, 'prog'], [25 + 5 * w, w < 2 ? 0 : 1, 'plat']]},
  lest:{n:'Marche lestée progressive', w:6, lest:true, d:'3 séances par semaine avec ton lest, qui augmente d\'1 kg chaque semaine à partir du lest de départ.',
    s:w => [[35 + 3 * w, 1, 'plat'], [30 + 3 * w, w < 3 ? 0 : 1, 'cotes'], [40 + 3 * w, 0, 'prog']]},
  perte:{n:'Perte de poids', w:8, d:'4 séances par semaine, de plus en plus longues, surtout à allure d\'endurance (on peut parler en marchant), avec un peu de pente : c\'est la durée qui compte.',
    s:w => [[30 + 3 * w, 0, 'plat'], [30 + 3 * w, w < 4 ? 0 : 1, 'prog'], [35 + 4 * w, 0, 'plat'], [25 + 2 * w, w < 3 ? 0 : 1, 'cotes']]},
  // séances au nombre de pas : [durée (0 : déduite des pas), difficulté, type, pas]
  pas:{n:'Objectif 10 000 pas par jour', w:4, d:'Des séances au nombre de pas, à faire en une ou plusieurs fois dans la journée : de 3 000 pas à 10 000 d\'un coup la dernière semaine. Avec l\'objectif de pas du jour, chaque pas compte.',
    s:w => [[[0, 0, 'plat', 3000], [0, 0, 'plat', 3000], [0, 0, 'prog', 3000], [0, 0, 'plat', 3000], [0, 0, 'plat', 3000]],
      [[0, 0, 'plat', 4000], [0, 0, 'prog', 4000], [0, 0, 'plat', 5000], [0, 0, 'plat', 4000], [0, 0, 'plat', 5000]],
      [[0, 0, 'plat', 5000], [0, 0, 'plat', 5000], [0, 1, 'inter', 5000], [0, 0, 'plat', 7000], [0, 0, 'prog', 5000]],
      [[0, 0, 'plat', 10000], [0, 0, 'plat', 5000], [0, 1, 'inter', 5000], [0, 0, 'plat', 10000], [0, 0, 'prog', 10000]]][w]},
  dixkm:{n:'Marche rapide : 10 km', w:6, d:'3 séances par semaine : allure vive, intervalles pour gagner en vitesse, et une sortie longue qui atteint 10 km la dernière semaine.',
    s:w => [[30 + 3 * w, w < 3 ? 1 : 2, 'inter'], [35 + 3 * w, 1, 'plat'], [50 + 10 * w, w < 4 ? 0 : 1, 'plat']]},
  cardio:{n:'Côtes et cardio', w:6, d:'3 séances par semaine en pente forte : côtes répétées et intervalles, pour le souffle et les jambes. Mieux avec un capteur cardio.',
    s:w => [[25 + 3 * w, w < 2 ? 1 : 2, 'cotes'], [25 + 3 * w, w < 3 ? 1 : 2, 'inter'], [30 + 3 * w, 1, 'prog']]},
  entretien:{n:'Entretien', w:Infinity, d:'Sans fin : 3 séances variées par semaine qui changent d\'une semaine à l\'autre, pour garder la forme après un autre plan.',
    s:w => [[35, 1, 'plat'], [35, 1, ['cotes', 'inter', 'prog'][w % 3]], [45, 0, 'prog']]},
};
