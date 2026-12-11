// Bip et vibration à chaque changement d'étape.
import { set } from './store.js';

let actx = null;
export const beep = (n = 2) => { if (!set.beep) return; try {
  actx ||= new (window.AudioContext || window.webkitAudioContext)();
  for (let k = 0; k < n; k++) { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + k * .22;
    o.frequency.value = 880; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .18);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .2); }
  navigator.vibrate?.(150); } catch {} };
