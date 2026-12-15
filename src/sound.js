// Bip et vibration à chaque changement d'étape ; applaudissements à la fin d'un parcours.
import { set } from './store.js';

let actx = null;
const ac = () => actx ||= new (window.AudioContext || window.webkitAudioContext)();
export const beep = (n = 2) => { if (!set.beep) return; try {
  ac();
  for (let k = 0; k < n; k++) { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + k * .22;
    o.frequency.value = 880; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .18);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .2); }
  navigator.vibrate?.(150); } catch {} };
/** Des applaudissements de synthèse (aucun fichier) : des claquements de bruit filtré, rares puis serrés, puis qui se calment. */
export const applause = (sec = 3.4) => { if (!set.beep) return; try {
  ac();
  const len = .06, buf = actx.createBuffer(1, Math.round(actx.sampleRate * len), actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  for (let k = 0, n = Math.round(sec * 40); k < n; k++) { const x = k / n, dens = Math.sin(Math.PI * x); if (Math.random() > .2 + .8 * dens) continue;
    const t = actx.currentTime + .05 + x * sec, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 2600; g.gain.value = (.12 + .2 * dens) * (.6 + Math.random() * .4);
    s.connect(f).connect(g).connect(actx.destination); s.start(t); } } catch {} };
