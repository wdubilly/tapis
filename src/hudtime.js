// Les temps du lecteur en jauges, comme la vitesse et la pente : celui de l'étape se remplit au fil de l'étape, le temps restant est un
// compte à rebours dont la jauge se vide. Sous « étape n/N », en petit, le prochain changement du tapis (vitesse, pente) avant qu'il arrive.
import { fmt, n0, n1 } from './format.js';
import { t as tr } from './i18n.js';   // t est le temps écoulé
import { gauge } from './gauge.js';
import { metric } from './hudopts.js';
import { leftSec, remainSec } from './route-pace.js';
import { stepEnd } from './runstate.js';
import { set } from './store.js';
import { sU, spd } from './units.js';

/** Le prochain changement après l'étape `k` : la vitesse ou la pente (ou les deux) de la première étape qui diffère, '' s'il n'y en a plus. */
export function nextChange(p, k) {
  const st = p.steps[k], nx = p.steps.slice(k + 1).find(s => s.s !== st.s || s.i !== st.i);
  if (!nx) return '';
  return [nx.s !== st.s ? n1(spd(nx.s)) + ' ' + sU() : '', nx.i !== st.i ? n0(nx.i) + ' %' : ''].filter(Boolean).join(' · ');
}
// une mesure de temps : jauge si les jauges sont choisies (⚙), sinon le chiffre seul
const cell = (id, v, max, big, label) => set.hudGauge ? gauge(id, v, 0, max, big, label) : metric(id, big, label);
/** Le temps de l'étape `k` en cours, et le changement qui suit. */
export function stepCell(p, t, k, sp) {
  const st = p.steps[k], end = stepEnd(p, k), nx = nextChange(p, k);
  return cell('etape', st.d - (end - t), st.d, fmt(leftSec(p, t, end, sp)),
    tr('étape {k}/{n}', {k: k + 1, n: p.steps.length}) + (nx ? '<small class="nx">' + tr('puis {v}', {v: nx}) + '</small>' : ''));
}
/** Le temps restant de la séance (`tot` : sa durée). */
export const leftCell = (p, t, tot, sp) => cell('restant', tot - t, tot, fmt(remainSec(p, t, sp)), tr('restant'));
