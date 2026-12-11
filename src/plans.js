// Plans d'entraînement sur plusieurs semaines.
// séances : [durée (min), difficulté 0-2, type du générateur]
export const PLANS = {
  rando:{n:'Préparer une randonnée en montagne', w:6, d:'3 séances par semaine : montée progressive, endurance à plat et côtes, de plus en plus longues et pentues.',
    s:w => [[30 + 5 * w, w < 2 ? 0 : 1, 'prog'], [35 + 5 * w, w < 3 ? 0 : 1, 'plat'], [30 + 5 * w, w < 2 ? 0 : w < 4 ? 1 : 2, 'cotes']]},
  reprise:{n:'Reprise en douceur', w:4, d:'3 séances faciles par semaine, de 20 à 40 minutes.',
    s:w => [[20 + 5 * w, 0, 'plat'], [20 + 5 * w, 0, 'prog'], [25 + 5 * w, w < 2 ? 0 : 1, 'plat']]},
  lest:{n:'Marche lestée progressive', w:6, lest:true, d:'3 séances par semaine avec ton lest, qui augmente d\'1 kg chaque semaine à partir du lest de départ.',
    s:w => [[35 + 3 * w, 1, 'plat'], [30 + 3 * w, w < 3 ? 0 : 1, 'cotes'], [40 + 3 * w, 0, 'prog']]},
};
