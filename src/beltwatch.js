// Le tapis arrêté pendant la séance par lui-même (son bouton Stop, sa clé de sécurité, sa mise en veille pendant un appel) : la séance
// se met en pause au lieu de continuer à donner des consignes qu'il ignore, et la vitesse de reprise d'un tapis relancé à la main
// (souvent 1 km/h) n'est plus prise pour un choix. Relancé avec ses boutons, il retrouve la consigne de l'étape ; l'appli ne le
// relance jamais elle-même : seul un geste (ses boutons, ou Reprendre) le fait repartir.
import { lostMsg } from './connection.js';
import { MIN_DS } from './adopt.js';
import { t } from './i18n.js';
import { live } from './live.js';
import { log } from './log.js';
import { run } from './runstate.js';
import { pauseRun } from './session.js';
import { ctx } from './store.js';
import { V } from './voice.js';

/** Un tapis à l'arrêt depuis ce temps (ms), après avoir roulé, s'est arrêté pour de bon. */
export const STOP_MS = 3000;
const w = {lowAt: 0};
export function beltWatch(now = Date.now()) {
  if (!ctx.dev || !run.on || live.speed == null) return;
  const low = live.speed <= MIN_DS;
  if (run.paused) {   // arrêté sur le tapis, puis relancé avec ses boutons : la séance repart avec lui
    if (run.beltStop && !low) { log('Tapis relancé à la main : la séance reprend'); pauseRun(); }
    return;
  }
  if (!low) { run.moved = true; w.lowAt = 0; return; }
  if (!run.moved) return;   // au départ, le tapis fait souvent son compte à rebours à l'arrêt
  w.lowAt ||= now; if (now - w.lowAt < STOP_MS) return;
  w.lowAt = 0; run.beltStop = true; log('Tapis arrêté sur le tapis lui-même : séance en pause');
  pauseRun(true);
  lostMsg(t('Le tapis s\'est arrêté : séance en pause. Relance-le avec ses boutons, ou appuie sur Reprendre.'));
  V.say(t('Le tapis s\'est arrêté. Séance en pause.'), true);
}
