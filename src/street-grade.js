// La pente de la rue en ville 3D (à ne pas confondre avec terrain.js, le relief d'un tracé GPX) : le tapis suit le relief du parcours (montées, descentes, bosses des ponts), en plus de la
// pente de l'étape, de la zone cardiaque et de ce que l'on a ajouté à la main. Le tapis ne descend jamais sous 0 ni au-delà
// de la pente maximale des réglages (clampI) ; en pause, rien ne bouge.
import { Ct } from './cityview.js';
import { applyIncline, fitI } from './control.js';
import { t as tr } from './i18n.js';
import { run } from './runstate.js';
import { V } from './voice.js';

/** Au plus un changement toutes les 4 s (le temps que met le moteur du tapis), et d'au moins un demi-point. */
export const TERRAIN_EVERY_MS = 4000;
/** À partir de cette pente (%), la montée est annoncée. */
export const CLIMB_SAY = 3;
/** Au plus une annonce de montée par minute : la voix ne prend pas de retard sur le tapis. */
export const CLIMB_SAY_MS = 60000;

/** `base` : la consigne de l'étape [vitesse, pente], zone cardiaque comprise. `flat` : étape « à plat » (retour au calme) : la pente de la rue n'est pas suivie. */
export function terrainCtl(base, flat = false) {
  const w = Ct.walk;
  if (!w?.hasRelief) return;
  const g = flat ? 0 : w.gradeAt(run.dist * 1000);
  const now = Date.now();
  if (g >= CLIMB_SAY && run.tg < CLIMB_SAY && now - (run.climbSaid || 0) >= CLIMB_SAY_MS) { run.climbSaid = now; V.say(tr('Ça monte : {v} % de pente.', {v: g}), false, true); }
  run.tg = g;
  // une pente que le tapis sait faire : une rue qui descend reste à 0 (sans renvoi toutes les 4 s), 0,5 % n'est pas envoyé à un tapis au point près
  const want = fitI(base[1] + run.tu + g);
  if (Math.abs(want - run.i) < .5 || now - run.tAt < TERRAIN_EVERY_MS) return;
  run.tAt = now; applyIncline(want);   // la pente seule : la vitesse reste celle du tapis
}
