// Les figurants tournent aux carrefours (APP-014) : au bout de son tronçon (une voie coupée aux carrefours et aux bâtiments), un
// figurant enchaîne sur un tronçon qui part de là, tout droit ou en tournant, jamais en faisant demi-tour. Son trajet est la
// suite de ces tronçons, tirée une fois pour toutes (graine du tronçon) : il ne rapetisse plus à chaque coin de rue.
import { hash32 } from "./facade-seed.js";
import { createPath } from "../route/path.js";
/** Un tronçon en prolonge un autre si son départ est à moins de JOIN_M de l'arrivée de celui-ci (la traversée du carrefour). */
export const JOIN_M = 14;
/** Longueur d'un trajet enchaîné : au-delà, le figurant rapetisse et renaît au départ (rarement : quelques minutes de marche). */
export const CHAIN_M = 1200;
/** Virage le plus serré accepté (cosinus de l'angle entre les deux directions) : pas de demi-tour. */
export const MIN_TURN_COS = -0.5;
const cellOf = (p) => [Math.floor(p.x / JOIN_M), Math.floor(p.z / JOIN_M)];
const lengthOf = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.z - points[i].z), 0);
/** Direction unitaire de a vers b (deux points d'un tronçon rééchantillonné : jamais confondus). */
const direction = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z); return { x: (b.x - a.x) / l, z: (b.z - a.z) / l }; };
/** Les tronçons orientés : chaque tronçon dans son sens, et à rebours s'il se parcourt dans les deux sens (trottoirs). */
export function directedLanes(lanes) {
    return lanes.flatMap((lane, id) => [
        { id, back: false, lane, points: lane.points },
        ...(lane.bothWays ? [{ id, back: true, lane, points: [...lane.points].reverse() }] : []),
    ]);
}
/** `n` part près de l'arrivée de `d`, dans le même lieu (chaussée, trottoir, voie piétonne). */
function reaches(d, n) {
    const end = d.points[d.points.length - 1];
    return n.lane.lieu === d.lane.lieu && Math.hypot(n.points[0].x - end.x, n.points[0].z - end.z) < JOIN_M;
}
/** La suite `n` convient à `d` : elle part de son arrivée, c'est un autre tronçon, et ce n'est pas un demi-tour. */
function follows(d, n) {
    const out = direction(d.points[d.points.length - 2], d.points[d.points.length - 1]);
    const into = direction(n.points[0], n.points[1]);
    return n.id !== d.id && reaches(d, n) && out.x * into.x + out.z * into.z >= MIN_TURN_COS;
}
/** Les suites possibles de chaque tronçon orienté (départs rangés par cases de JOIN_M : on ne compare que les voisins). */
export function successors(directed) {
    const starts = new Map();
    for (const d of directed) {
        const key = cellOf(d.points[0]).join(",");
        starts.set(key, [...(starts.get(key) ?? []), d]);
    }
    return new Map(directed.map((d) => {
        const [cx, cz] = cellOf(d.points[d.points.length - 1]);
        const near = [];
        for (let i = -1; i <= 1; i += 1)
            for (let j = -1; j <= 1; j += 1)
                near.push(...(starts.get(`${cx + i},${cz + j}`) ?? []));
        // Au bout d'une impasse ou contre un mur, faute d'autre suite : demi-tour (le même tronçon à rebours, ou la file d'en face).
        const strict = near.filter((n) => follows(d, n));
        return [d, strict.length > 0 ? strict : near.filter((n) => n !== d && reaches(d, n))];
    }));
}
/**
 * `chainOf(lane, back)` : le trajet enchaîné d'un tronçon (à rebours si `back`), partagé par ses figurants et calculé à la
 * première demande. Il se referme en boucle si l'enchaînement revient au tronçon de départ.
 */
export function laneChains(lanes) {
    const directed = directedLanes(lanes);
    const next = successors(directed);
    // Chaque tronçon et ses deux sens : `byLane.get(lane)[back]`.
    const byLane = new Map();
    for (const d of directed)
        byLane.set(d.lane, { ...byLane.get(d.lane), [d.back]: d });
    const cache = new Map();
    return (lane, back) => {
        const first = byLane.get(lane)[back];
        if (!cache.has(first)) {
            const points = [...first.points];
            let [at, walked, step, loop] = [first, lengthOf(first.points), 0, false];
            while (walked < CHAIN_M && next.get(at).length > 0) {
                const options = next.get(at);
                at = options[hash32(first.lane.seed + step * 0x9e3779b1) % options.length];
                step += 1;
                if (at === first) {
                    loop = true;
                    break;
                }
                points.push(...at.points);
                walked += lengthOf(at.points);
            }
            cache.set(first, createPath(loop ? [...points, points[0]] : points, loop));
        }
        return cache.get(first);
    };
}
