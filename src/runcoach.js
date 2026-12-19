// Le coach en courant (profil, gait.js) : les phrases des parcours sont écrites pour la marche (« marche rapide », « pas souples »). À la
// course, une phrase de marche cède la place à une phrase de coureur, selon que l'étape accélère, ralentit ou garde l'allure ; pour
// « se mettre à la course », chaque passage de la marche à la course (et retour) est annoncé. Les parcours écrits à la main (sans s0)
// et la marche gardent leurs phrases.
import { gait, WALK_MAX } from './gait.js';
import { t } from './i18n.js';

const WALKY = /\bmarch|\bpas\b|\bwalk|\bsteps?\b/i;
const running = st => st.s > WALK_MAX;
/** Ce que dit le coach au début de l'étape `k` du parcours `p`. */
export function cue(p, k) {
  const st = p.steps[k], prev = p.steps[k - 1], g = gait();
  if (g === 'walk' || st.s0 === undefined) return st.say;
  if (g === 'mix' && prev && running(prev) !== running(st)) return t(running(st) ? 'On passe à la course : petites foulées, souffle régulier.' : 'On reprend la marche : récupère, respire.');
  if (!st.say || !WALKY.test(st.say)) return st.say;
  return t(!prev || st.s === prev.s ? 'Garde ta foulée, souffle régulier.' : st.s > prev.s ? 'On accélère : foulée légère, regard loin devant.' : 'On ralentit : relâche les épaules, respire.');
}
