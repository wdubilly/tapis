// Zone cardio : l'appli ajuste la pente puis la vitesse pour garder le cœur dans la zone.
import { applyTarget } from './control.js';
import { t as tr } from './i18n.js';
import { heart } from './live.js';
import { clampI, clampS } from './program.js';
import { run } from './runstate.js';
import { set } from './store.js';
import { V } from './voice.js';

// FC max : saisie dans le profil, sinon formule de Tanaka (208 − 0,7 × âge)
export const hrMax = () => set.hrmax > 0 ? +set.hrmax : set.age > 0 ? Math.round(208 - .7 * set.age) : 0;
export const ZONES = {z1:[.5, .6, 'Zone 1 · récupération'], z2:[.6, .7, 'Zone 2 · endurance'], z3:[.7, .8, 'Zone 3 · tempo']};
export const zoneRange = z => z === 'perso' ? (set.zlo > 0 && +set.zhi > +set.zlo ? [+set.zlo, +set.zhi] : null)
  : ZONES[z] && hrMax() ? [Math.round(hrMax() * ZONES[z][0]), Math.round(hrMax() * ZONES[z][1])] : null;
// l'échauffement (1re étape, ou les p.wu premières d'une randonnée) et le retour au calme (dernière) ne sont pas régulés
export const regulated = (p, k) => !!run.zr && (p.steps.length < 3 || (k >= (p.wu || 1) && k < p.steps.length - 1));
export const tgtOf = (p, k) => { const st = p.steps[k]; return regulated(p, k) ? [st.s + run.zs, st.i + run.zi] : [st.s, st.i]; };
export function zoneCtl(p, k, t) {
  if (!regulated(p, k) || t < run.nextZ) return;
  const hb = heart(), [lo, hi] = run.zr, st = p.steps[k];
  if (!hb) { run.nextZ = t + 30; if (!run.said.has('znohr')) { run.said.add('znohr'); V.say(tr('Pas de fréquence cardiaque reçue : la zone cardio est en attente.')); } return; }
  const hr = hb.v, ci = clampI(st.i + run.zi), cs = clampS(st.s + run.zs); let msg = '';
  // trop haut : d'abord moins de pente, puis moins vite ; trop bas : d'abord plus de pente, puis plus vite
  if (hr > hi) { if (ci > 0) { run.zi = ci - 1 - st.i; msg = tr('un peu moins de pente'); } else if (cs > set.smin) { run.zs = Math.max(-2.5, cs - .2 - st.s); msg = tr('je ralentis un peu'); } }
  else if (hr < lo) { if (ci < set.imax) { run.zi = ci + 1 - st.i; msg = tr('un peu plus de pente'); } else if (cs < Math.min(set.smax, st.s + 1.5)) { run.zs = cs + .2 - st.s; msg = tr('j\'accélère un peu'); } }
  if (!msg) { run.nextZ = t + 15; return; }
  run.nextZ = t + 40;   // le cœur met 30 à 60 s à réagir à un changement
  applyTarget(st.s + run.zs + run.su, st.i + run.zi + run.tu);
  if (t >= run.nextZSay) { run.nextZSay = t + 90; V.say(tr(hr > hi ? 'Cœur à {v}, au-dessus de ta zone : {m}.' : 'Cœur à {v}, en dessous de ta zone : {m}.', {v: hr, m: msg})); }
}
