// Boutons de l'onglet Séance.
import { nudge } from './control.js';
import { ui } from './display.js';
import { $ } from './dom.js';
import { t } from './i18n.js';
import { fillMediaSelects } from './mediaview.js';
import { M } from './music.js';
import { Orient } from './orient.js';
import { run } from './runstate.js';
import { pauseRun, startRun, stopRun } from './session.js';
import { ctx, save } from './store.js';
import { stageChips } from './traverse.js';
import { V } from './voice.js';

export function bindRun() {
  // hors séance, l'écran Séance se tient à jour, seulement quand on le regarde : sur les autres écrans, la page reste libre pour les appuis
  setInterval(() => { if (!run.on && !$('v-run').hidden) ui(); }, 500);
  // chaque commande existe deux fois : dans la page et en surimpression de la vidéo
  const both = (ids, f) => ids.forEach(id => { $(id).onclick = f; });
  both(['go', 'vgo'], () => { V.prime(); M.prime(); run.on ? pauseRun() : startRun(); });
  both(['halt', 'vstop'], () => stopRun(false));
  both(['bori', 'vori'], () => Orient.toggle());
  both(['sm', 'vsm'], () => nudge(-.5, 0)); both(['sp', 'vsp'], () => nudge(.5, 0));
  both(['im', 'vim'], () => nudge(0, -1)); both(['ip', 'vip'], () => nudge(0, 1));
  $('psel').onchange = () => { save('tapis.last', $('psel').value); fillMediaSelects(); stageChips(ctx.progs.find(p => p.id === $('psel').value)); run.acc = 0; run.dist = 0; run.climb = 0; run.kcal = 0; run.steps = 0; run.prog = null;
    $('stepnow').textContent = t('Prêt. Appuie sur Démarrer.'); ui(); };
  document.addEventListener('visibilitychange', async () => {
    if (run.on && document.visibilityState === 'visible') try { run.wake = await navigator.wakeLock?.request('screen'); } catch {} });
}
