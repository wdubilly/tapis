// Les voitures s'arrêtent aux feux (APP-014) : un cycle commun à toute la ville, l'axe est-ouest puis l'axe nord-sud, avec un
// temps tout au rouge entre les deux ; deux flux qui se croisent n'ont jamais le vert ensemble. Chaque voiture s'arrête un peu
// avant chaque feu de son trajet quand il est rouge pour elle, à une place de file tirée de sa graine (pas de voitures empilées).
import { headingAt } from "../route/path.js";
/** Durée du cycle, et part de vert de chaque axe (le reste de chaque moitié : tout au rouge). */
export const CYCLE_S = 40;
export const GREEN_S = 18;
/** Un feu compte pour un trajet qui passe à moins de STOP_NEAR_M ; on s'arrête STOP_BACK_M avant le point le plus proche. */
export const STOP_NEAR_M = 10;
export const STOP_BACK_M = 4;
/** Deux feux à moins de MERGE_M l'un de l'autre sur un trajet (les deux côtés d'un carrefour) : un seul arrêt. */
export const MERGE_M = 15;
/** Place dans la file : 0, 1 ou 2 voitures devant, chacune QUEUE_M plus loin du feu. */
export const QUEUE_M = 6.5;
const phaseOf = (t) => ((t % CYCLE_S) + CYCLE_S) % CYCLE_S;
/** L'axe d'une direction : 0 est-ouest, 1 nord-sud. */
export const axisOf = (heading) => (Math.abs(heading.x) >= Math.abs(heading.z) ? 0 : 1);
/** Vrai si l'axe a le vert à l'instant `t` (secondes). */
export function isGreen(axis, t) {
    const start = axis * (CYCLE_S / 2);
    return phaseOf(t) >= start && phaseOf(t) < start + GREEN_S;
}
/** Le premier instant, à partir de `t`, où l'axe a le vert. */
export const greenFrom = (axis, t) => (isGreen(axis, t) ? t : t + phaseOf(axis * (CYCLE_S / 2) - phaseOf(t)));
/** Les arrêts d'un trajet : distance le long du trajet et axe du feu, triés, deux feux proches fusionnés. */
export function stopsOn(path, signals) {
    const found = [];
    // Seuls les feux dans l'emprise du trajet (élargie de STOP_NEAR_M) méritent qu'on parcoure ses points.
    const [xs, zs] = [path.points.map((p) => p.x), path.points.map((p) => p.z)];
    const [x0, x1, z0, z1] = [Math.min(...xs) - STOP_NEAR_M, Math.max(...xs) + STOP_NEAR_M, Math.min(...zs) - STOP_NEAR_M, Math.max(...zs) + STOP_NEAR_M];
    for (const s of signals.filter((q) => q.x >= x0 && q.x <= x1 && q.z >= z0 && q.z <= z1)) {
        // Le point du trajet le plus proche du feu, projeté sur chaque segment (sa distance le long du trajet).
        let best = { d: Infinity, at: 0 };
        for (let i = 1; i < path.points.length; i += 1) {
            const [a, b] = [path.points[i - 1], path.points[i]];
            const len = path.cumulativeM[i] - path.cumulativeM[i - 1];
            const u = len === 0 ? 0 : Math.max(0, Math.min(1, ((s.x - a.x) * (b.x - a.x) + (s.z - a.z) * (b.z - a.z)) / (len * len)));
            const d = Math.hypot(a.x + (b.x - a.x) * u - s.x, a.z + (b.z - a.z) * u - s.z);
            if (d < best.d)
                best = { d, at: path.cumulativeM[i - 1] + u * len };
        }
        if (best.d < STOP_NEAR_M && best.at >= STOP_BACK_M)
            found.push({ at: best.at - STOP_BACK_M, axis: axisOf(headingAt(path, best.at)) });
    }
    found.sort((a, b) => a.at - b.at);
    return found.filter((s, i) => i === 0 || s.at - found[i - 1].at >= MERGE_M);
}
/**
 * La distance parcourue à l'instant `t`, sans la ramener au tour : vitesse constante entre les arrêts, attente du vert à chacun.
 * Les arrêts se suivent tour après tour (l'arrêt n° k est l'arrêt k mod n du tour k div n). Calculée de proche en proche
 * depuis la dernière demande (mémoire sur l'agent) : le coût d'une image ne grandit pas avec la durée de la séance.
 */
export function travelledAt(agent, t) {
    const { path, speedMs, stops } = agent;
    const n = stops.length;
    const posOf = (k) => Math.floor(k / n) * path.lengthM + stops[k % n].at - agent.queueM;
    let m = agent.motion;
    if (m === undefined || t < m.t) {
        let k = Math.floor(agent.startM / path.lengthM) * n;
        while (posOf(k) < agent.startM)
            k += 1;
        m = { t: 0, d: agent.startM, k };
    }
    let { t: now, d, k } = m;
    for (;;) {
        const reach = now + (posOf(k) - d) / speedMs;
        if (reach > t) {
            d += (t - now) * speedMs;
            break;
        }
        const leave = greenFrom(stops[k % n].axis, reach);
        d = posOf(k);
        if (leave > t)
            break;
        [now, k] = [leave, k + 1];
    }
    agent.motion = { t, d, k };
    return d;
}
