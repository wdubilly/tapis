// Calories et longueur de pas.
import { heart } from './live.js';
import { run } from './runstate.js';
import { set } from './store.js';

// calories actives (celles de l'effort, sans le métabolisme de repos : comme les tapis et les montres) ;
// marche (équation ACSM, hors terme de repos) : VO2 = 0,1·v + 1,8·v·pente (v en m/min), 5 kcal par litre d'O2, sur la masse déplacée (poids + lest) ;
// course, dès 8 km/h : VO2 = 0,2·v + 0,9·v·pente
export const profileOk = () => (set.sex === 'h' || set.sex === 'f') && set.age > 0 && set.height > 0;
// métabolisme de repos (Mifflin-St Jeor) en kcal/min, sinon valeur standard 3,5 ml O2/kg/min
export const restKcalMin = () => profileOk()
  ? (10 * set.weight + 6.25 * set.height - 5 * set.age + (set.sex === 'h' ? 5 : -161)) / 1440
  : 3.5 * set.weight / 1000 * 5;
export const kcalPerSec = (kmh, pct, hr) => {
  if (hr && set.kcalM === 'cardio' && (set.sex === 'h' || set.sex === 'f') && set.age > 0) {   // Keytel et al. 2005, kcal/min
    const k = set.sex === 'h' ? (-55.0969 + .6309 * hr + .1988 * set.weight + .2017 * set.age) / 4.184
                              : (-20.4022 + .4472 * hr - .1263 * set.weight + .074 * set.age) / 4.184;
    return Math.max(k - restKcalMin(), 0) / 60;
  }
  const v = kmh * 1000 / 60, g = Math.max(0, pct) / 100, o2 = kmh >= 8 ? .2 * v + .9 * v * g : .1 * v + 1.8 * v * g;   // course (ACSM) dès 8 km/h
  return (o2 * (set.weight + (run.load || 0)) / 1000 * 5) / 60;
};
// longueur d'un pas (m) : proportionnelle à la taille, s'allonge avec la vitesse
// (≈ 0,41 × taille à 4,5 km/h, soit ~100-105 pas/min ; ~80 pas/min à 3 km/h, ~120 à 6 km/h)
// en courant (au-delà de 7,5 km/h), la foulée s'allonge encore : ≈ 0,57 × taille à 10 km/h, soit ~165 pas/min
export const stepLen = kmh => (set.height > 0 ? set.height : (set.sex === 'f' ? 163 : 176)) / 100 * (kmh > 7.5 ? .45 + .012 * Math.min(kmh, 16) : .26 + .033 * Math.max(kmh, 2));
export const kcalMode = () => set.kcalM === 'cardio' && heart() && (set.sex === 'h' || set.sex === 'f') && set.age > 0 ? 'Calories (cœur)' : 'Calories';
