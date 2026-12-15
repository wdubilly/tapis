// La pente de la rue en ville 3D (à ne pas confondre avec terrain.js, le relief d'un tracé GPX) : le tapis suit le relief du parcours (montées, descentes, bosses des ponts), en plus de la
// pente de l'étape, de la zone cardiaque et de ce que l'on a ajouté à la main. Le tapis ne descend jamais sous 0 ni au-delà
// de la pente maximale des réglages (clampI) ; en pause, rien ne bouge.
import { Ct } from './cityview.js';
import { applyTarget } from './control.js';
import { t as tr } from './i18n.js';
import { run } from './runstate.js';
import { V } from './voice.js';

/** Au plus un changement toutes les 4 s (le temps que met le moteur du tapis), et d'au moins un demi-point. */
export const TERRAIN_EVERY_MS = 4000;
/** À partir de cette pente (%), la montée est annoncée. */
export const CLIMB_SAY = 3;

/** `base` : la consigne de l'étape [vitesse, pente], zone cardiaque comprise. `flat` : étape « à plat » (retour au calme) : la pente de la rue n'est pas suivie. */
export function terrainCtl(base, flat = false) {
  const w = Ct.walk;
  if (!w?.hasRelief) return;
  const g = flat ? 0 : w.gradeAt(run.dist * 1000);
  if (g >= CLIMB_SAY && run.tg < CLIMB_SAY) V.say(tr('Ça monte : {v} % de pente.', {v: g}));
  run.tg = g;
  const want = Math.round((base[1] + run.tu + g) * 2) / 2, now = Date.now();
  if (Math.abs(want - run.i) < .5 || now - run.tAt < TERRAIN_EVERY_MS) return;
  run.tAt = now; applyTarget(run.s, want);
}
