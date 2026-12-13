// La carte de la boucle dans le lecteur (APP-003) : le tracé du parcours vu de dessus (le nord en haut), la position atteinte et
// le nom de la rue où l'on marche. Les noms posés à plat dans la ville se lisent mal ; ici, ils se lisent d'un coup d'œil.
import { pointAt } from "../route/path.js";
/** Marge autour du tracé, en part de la taille de la carte. */
export const MAP_MARGIN = 0.08;
/** Une rue donne son nom au point du parcours si son axe passe à moins de STREET_NEAR_M (le trottoir longe la chaussée). */
export const STREET_NEAR_M = 15;
/** La mise à l'échelle qui fait tenir le tracé dans un carré de `size` (repère local : x vers l'est, z vers le sud). */
export function fitOf(points, size) {
    const [xs, zs] = [points.map((p) => p.x), points.map((p) => p.z)];
    const [x0, z0] = [Math.min(...xs), Math.min(...zs)];
    const span = Math.max(Math.max(...xs) - x0, Math.max(...zs) - z0) || 1;
    const k = (size * (1 - 2 * MAP_MARGIN)) / span;
    const ox = (size - (Math.max(...xs) - x0) * k) / 2, oz = (size - (Math.max(...zs) - z0) * k) / 2;
    return (p) => ({ x: ox + (p.x - x0) * k, y: oz + (p.z - z0) * k });
}
/** Le nom de la rue la plus proche du point (à moins de STREET_NEAR_M), ou une chaîne vide. */
export function streetAt(roads, p) {
    let best = "", bestD = STREET_NEAR_M;
    for (const road of roads.filter((r) => r.name)) {
        for (let i = 1; i < road.points.length; i += 1) {
            const [a, b] = [road.points[i - 1], road.points[i]];
            const [dx, dz] = [b.x - a.x, b.z - a.z];
            const t = dx === 0 && dz === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
            const d = Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
            if (d < bestD)
                [best, bestD] = [road.name, d];
        }
    }
    return best;
}
/** Les voies dessinées autour du tracé : pas les trottoirs ni les passages piétons, qui brouilleraient la carte. */
export const MAP_ROAD = (road) => road.footway === undefined;
/** Le chemin SVG d'une polyligne mise à l'échelle. */
const svgPath = (points, fit) => points.map((p, i) => { const q = fit(p); return `${i === 0 ? "M" : "L"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`; }).join("");
/**
 * La carte d'une ville : `path` (le tracé SVG de la boucle dans un carré de `size`), `streets` (les rues autour) et `at(distanceM)` (la position sur la
 * carte et le nom de la rue). La distance fait le tour de la boucle.
 */
export function cityMap(souq, size = 100) {
    const fit = fitOf(souq.route.points, size);
    return {
        path: svgPath(souq.route.points, fit),
        // les rues autour, sous le tracé (ce qui sort du carré est coupé par la carte)
        streets: souq.roads.filter(MAP_ROAD).map((r) => svgPath(r.points, fit)).join(""),
        at: (distanceM) => {
            const p = pointAt(souq.route, distanceM);
            return { ...fit(p), street: streetAt(souq.roads, p) };
        },
    };
}
