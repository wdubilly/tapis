// Compte à rebours avant le démarrage du tapis (réglage « cd », en secondes ; 0 = aucun). Résout false si on annule.
import { $ } from './dom.js';
import { beep } from './sound.js';
import { set } from './store.js';

export const countdown = () => new Promise(done => {
  if (!(set.cd > 0)) return done(true);
  let n = set.cd, t;
  const end = ok => { clearTimeout(t); $('cd').hidden = true; done(ok); };
  const step = () => { if (n === 0) return end(true); $('cdn').textContent = n; beep(1); n--; t = setTimeout(step, 1000); };
  $('cdno').onclick = () => end(false);
  $('cd').hidden = false; step();
});
