// Unités affichées : kilomètres ou miles. Le tapis, les parcours et l'historique restent en km/h et en km ;
// seuls l'affichage, la saisie et les annonces du coach sont convertis.
import { set } from './store.js';

export const MI = 1.609344;   // km dans un mile
export const U = {mi: false};
// choix des Réglages, sinon selon le pays du téléphone (miles aux États-Unis, au Royaume-Uni, au Liberia et en Birmanie)
export function pickUnits() { U.mi = set.units ? set.units === 'mi' : /-(US|GB|LR|MM)\b/i.test(navigator.language || ''); }
export const spd = kmh => U.mi ? kmh / MI : kmh;     // vitesse affichée
export const toKmh = v => U.mi ? v * MI : v;         // vitesse saisie → km/h
export const dst = km => U.mi ? km / MI : km;        // distance affichée
export const toKm = v => U.mi ? v * MI : v;          // distance saisie → km
export const inSpd = kmh => Math.round(spd(kmh) * 10) / 10;   // valeur d'un champ de vitesse
export const sU = () => U.mi ? 'mph' : 'km/h';
// écran HTML en miles : libellés « (km/h) » et champs de vitesse marqués data-kmh (valeur, min, max) convertis
export const unitHtml = h => !U.mi ? h : h.replaceAll('(km/h)', '(mph)')
  .replace(/<input[^>]*data-kmh[^>]*>/g, tag => tag.replace(/\b(value|min|max)="([\d.]+)"/g, (m, a, v) => a + '="' + inSpd(+v) + '"'));
export const dU = () => U.mi ? 'mi' : 'km';
