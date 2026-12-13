// Traverser sur les passages piétons (APP-003) : quand le parcours passe d'un trottoir à l'autre, on ne coupe pas la rue en
// biais n'importe où. On reste sur son trottoir jusqu'au passage piéton relevé le plus proche (s'il y en a un à portée), puis
// on traverse droit, en quelques mètres ; sans passage à portée, on traverse droit là où le côté change.
import { distanceToLine } from "./tree-instances.js";
/** Portée de la recherche d'un passage, en points du parcours (un tous les 2 m) : 30 m avant ou après le changement de côté. */
export const CROSSING_SEARCH = 15;
/** Distance au tracé d'un passage en deçà de laquelle un point du parcours est « sur » ce passage. */
export const CROSSING_NEAR_M = 8;
/** Les points où le parcours change de trottoir (l'écart passe d'un côté de l'axe à l'autre, au besoin par l'axe), avec l'écart d'avant et celui d'après. */
export function sideSwitches(clear) {
    const out = [];
    let last = 0;
    clear.forEach((v, i) => {
        if (v * last < 0)
            out.push({ i, before: last, after: v });
        if (v !== 0)
            last = v;
    });
    return out;
}
/** L'index du parcours le plus près d'un passage piéton, à portée de `i` ; `i` lui-même s'il n'y en a aucun. */
export function nearestCrossing(axis, i, crossings, loop) {
    let best = i, bestD = CROSSING_NEAR_M;
    for (let k = i - CROSSING_SEARCH; k <= i + CROSSING_SEARCH; k += 1) {
        const p = axis[loop ? (k + axis.length) % axis.length : k];
        if (p === undefined)
            continue;
        for (const crossing of crossings) {
            const d = distanceToLine(p, crossing.points);
            if (d < bestD)
                [best, bestD] = [k, d];
        }
    }
    return best;
}
/**
 * Les écarts lissés (`offsets`), refaits autour de chaque changement de côté : l'ancien côté jusqu'au passage, l'axe sur le
 * passage, le nouveau côté après ; `margin` points de part et d'autre, pour que le lissage ne recoupe pas la rue en biais.
 */
export function crossAtZebras(offsets, clear, axis, crossings, loop, margin) {
    const out = offsets.slice();
    const n = offsets.length;
    for (const { i, before, after } of sideSwitches(clear)) {
        const j = nearestCrossing(axis, i, crossings, loop);
        for (let k = Math.min(i, j) - margin; k <= Math.max(i, j) + margin; k += 1) {
            const at = loop ? (k + n) % n : k;
            if (at < 0 || at >= n)
                continue;
            out[at] = k < j ? before : k > j ? after : 0;
        }
    }
    return out;
}
