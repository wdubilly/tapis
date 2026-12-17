// Le sol et la route : trottoirs (tracés à part ou portés par la voie), passages piétons en bandes blanches, et un trottoir
// sous le chemin suivi, même là où le relevé n'en note pas (le parcours marche sur le trottoir, voir sidewalk-route.js). Tout se fond dans le maillage des voies : aucun maillage en plus.
import { Color } from "three";
import { closest } from "./near-route.js";
import { newRibbons, pushStrip, widthOf } from "./roads.js";
/** Plafonds par catégorie : les plus proches du parcours d'abord. */
export const MAX_SIDEWALK_ROADS = 400;
export const MAX_CROSSINGS = 120;
const PAVEMENT = new Color(0xc9c3b6);
const STRIPE = new Color(0xffffff);
const SIDEWALK_WIDTH_M = 1.8;
const STRIPE_LENGTH_M = 0.5;
const STRIPE_PITCH_M = 1;
const CROSSING_WIDTH_M = 3;
const SIDEWALK_LIFT_M = 0.06;
/** Le trottoir en relief : son dessus à hauteur de bordure, ses flancs plus sombres (les voies n'ont qu'une normale, vers le haut :
 * la teinte tient lieu d'ombre) et une arête de pierre plus claire, qui dessinent la marche entre chaussée et trottoir. */
export const KERB_LIFT_M = 0.15;
const KERB_FOOT_M = 0.04;
/** L'arête de pierre sur le dessus, puis le chanfrein qui arrondit le coin de la bordure (il porte le liseré de la région). */
export const KERB_EDGE_M = 0.22;
export const KERB_BEVEL_M = 0.07;
export const KERB_BEVEL_DROP_M = 0.05;
const KERB_SIDE = new Color(0x77736b);
const KERB_EDGE = new Color(0xe2ded4);
/** Les teintes du trottoir : celles de la région quand sa palette les donne (`pieton`, `lisere`), sinon la pierre claire d'avant. */
export const lookOf = (palette = {}) => ({
    pavement: palette.pieton === undefined ? PAVEMENT : new Color(palette.pieton),
    edge: palette.lisere === undefined ? KERB_EDGE : new Color(palette.lisere),
});
const DEFAULT_LOOK = lookOf();
const STRIPE_LIFT_M = 0.08;
const segments = (points) => points.slice(1).map((b, i) => [points[i], b]);
/** Des bandes blanches en travers du passage, une tous les mètres le long de son tracé. */
function zebra(out, points) {
    for (const [a, b] of segments(points)) {
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const [ux, uz] = [(b.x - a.x) / length, (b.z - a.z) / length];
        for (let s = STRIPE_PITCH_M / 2; s < length; s += STRIPE_PITCH_M) {
            const from = { x: a.x + ux * (s - STRIPE_LENGTH_M / 2), z: a.z + uz * (s - STRIPE_LENGTH_M / 2) };
            const to = { x: a.x + ux * (s + STRIPE_LENGTH_M / 2), z: a.z + uz * (s + STRIPE_LENGTH_M / 2) };
            pushStrip(out, from, to, -CROSSING_WIDTH_M / 2, CROSSING_WIDTH_M / 2, STRIPE_LIFT_M, STRIPE);
        }
    }
}
/** Une face verticale le long de a→b, à `at` mètres de l'axe, entre deux hauteurs. */
export function pushWall(out, a, b, at, low, high, color) {
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length === 0)
        return;
    const [nx, nz] = [-(b.z - a.z) / length, (b.x - a.x) / length];
    const [p, q] = [[a.x + nx * at, a.z + nz * at], [b.x + nx * at, b.z + nz * at]];
    for (const [[x, z], y] of [[p, low], [q, low], [q, high], [p, low], [q, high], [p, high]]) {
        out.positions.push(x, y, z);
        out.colors.push(color.r, color.g, color.b);
    }
}
/** Une bande en pente le long de a→b : de `high` (à `yHigh`) vers `low` (à `yLow`), distances à l'axe. */
export function pushBevel(out, a, b, high, low, yHigh, yLow, color) {
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length === 0)
        return;
    const [nx, nz] = [-(b.z - a.z) / length, (b.x - a.x) / length];
    const at = (p, d, y) => [p.x + nx * d, y, p.z + nz * d];
    for (const v of [at(a, high, yHigh), at(b, high, yHigh), at(b, low, yLow), at(a, high, yHigh), at(b, low, yLow), at(a, low, yLow)]) {
        out.positions.push(...v);
        out.colors.push(color.r, color.g, color.b);
    }
}
/** Un trottoir en relief entre deux distances à l'axe : dessus, arête de pierre, coin arrondi en chanfrein et flanc sombre des deux côtés. */
export function pushSlab(out, a, b, from, to, look = DEFAULT_LOOK) {
    pushStrip(out, a, b, from, to, KERB_LIFT_M, look.pavement);
    const top = KERB_LIFT_M + 0.005, low = KERB_LIFT_M - KERB_BEVEL_DROP_M;
    for (const [edge, inward] of [[from, 1], [to, -1]]) {
        const bevel = edge + inward * KERB_BEVEL_M, stone = bevel + inward * KERB_EDGE_M;
        pushStrip(out, a, b, Math.min(bevel, stone), Math.max(bevel, stone), top, KERB_EDGE);
        pushBevel(out, a, b, bevel, edge, top, low, look.edge);
        pushWall(out, a, b, edge, KERB_FOOT_M, low, KERB_SIDE);
    }
}
/** Les trottoirs d'une voie : un ruban de chaque côté demandé par sa balise `sidewalk`. */
function roadSidewalks(out, road, look) {
    const half = widthOf(road.highway) / 2;
    for (const [a, b] of segments(road.points)) {
        if (road.sidewalk !== "right")
            pushSlab(out, a, b, -half - SIDEWALK_WIDTH_M, -half, look);
        if (road.sidewalk !== "left")
            pushSlab(out, a, b, half, half + SIDEWALK_WIDTH_M, look);
    }
}
/** Trottoirs, passages piétons et trottoir du chemin suivi, aux teintes `look` de la région (`lookOf`). */
export function buildWalkways(roads, route, look = DEFAULT_LOOK) {
    const out = newRibbons();
    const anchor = (road) => road.points[0];
    for (const road of closest(roads.filter((r) => r.footway === "sidewalk"), route, MAX_SIDEWALK_ROADS, anchor)) {
        for (const [a, b] of segments(road.points))
            pushSlab(out, a, b, -SIDEWALK_WIDTH_M / 2, SIDEWALK_WIDTH_M / 2, look);
    }
    for (const road of closest(roads.filter((r) => r.sidewalk !== undefined), route, MAX_SIDEWALK_ROADS, anchor))
        roadSidewalks(out, road, look);
    for (const road of closest(roads.filter((r) => r.footway === "crossing"), route, MAX_CROSSINGS, anchor))
        zebra(out, road.points);
    // Sous le chemin suivi : en relief le long d'une chaussée (`kerb`, voir sidewalk-route.js), à plat quand il la traverse.
    for (const [a, b] of segments(route.points)) {
        if (a.kerb === true && b.kerb === true)
            pushSlab(out, a, b, -SIDEWALK_WIDTH_M / 2, SIDEWALK_WIDTH_M / 2, look);
        else
            pushStrip(out, a, b, -SIDEWALK_WIDTH_M / 2, SIDEWALK_WIDTH_M / 2, SIDEWALK_LIFT_M, look.pavement);
    }
    return out;
}
