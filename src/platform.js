// Type d'appareil, pour adapter les messages. Les fonctions utiles (Bluetooth, paysage, plein écran) sont détectées une à une, ailleurs.
import { $ } from './dom.js';

export const platform = () => {
  const ua = navigator.userAgent;
  return {ios: /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android: /Android/.test(ua)};
};
// Sur iPhone et iPad, le volume d'une vidéo ne se règle pas par programme : l'effet « DJ » ne peut pas s'appliquer à la vidéo.
export const adaptPlatform = () => { $('iosnote').hidden = !platform().ios; };
