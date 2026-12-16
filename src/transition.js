// Compte à rebours 3, 2, 1 avant un changement d'étape : un bip par seconde, compté à voix haute, et la suite affichée en grand.
import { $ } from './dom.js';
import { n0, n1 } from './format.js';
import { run, stepEnd } from './runstate.js';
import { beep } from './sound.js';
import { V } from './voice.js';

export function transition(p, k, t) {
  const left = stepEnd(p, k) - t, nx = p.steps[k + 1];
  const n = nx && run.on && !run.paused && p.steps[k].d >= 10 && left > 0 && left <= 3 ? Math.ceil(left) : 0;
  if (n && n !== run.tn) { beep(1); V.say(String(n), true); }
  run.tn = n; $('tcd').hidden = !n;
  if (n) { $('tcdn').textContent = n; $('tcdt').textContent = 'Ensuite : ' + n1(nx.s) + ' km/h · pente ' + n0(nx.i) + ' %'; }
}
