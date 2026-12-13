// L'herbe, les parcs, les jardins, les bois et les haies de l'extrait OpenStreetMap (APP-003) : les surfaces sont posées à plat sur le
// sol, les haies sont des murets verts bas, le tout dans un seul maillage, les plus proches du parcours d'abord.
import { Color, ShapeUtils, Vector2 } from "three";
import { closest } from "./near-route.js";
import { addQuad, addTriangle, newSoup, soupGeometry } from "./soup.js";
/** Plafonds par catégorie. */
export const MAX_AREAS = 150;
export const MAX_HEDGES = 200;
const AREA_COLOURS = {
    grass: new Color(0x7fb35a),
    park: new Color(0x5fa34a),
    garden: new Color(0x8cc063),
    wood: new Color(0x3f7f3a),
    beach: new Color(0xe6d3a3),
};
const HEDGE_COLOUR = new Color(0x2f6b2f);
const HEDGE_TOP_COLOUR = new Color(0x3f8a3a);
/** Au-dessus du sol (y = 0) et sous les voies (0,05) : l'herbe passe sous la route. */
const AREA_LIFT_M = 0.03;
const HEDGE_HEIGHT_M = 1;
const HEDGE_HALF_WIDTH_M = 0.3;
const UP = [0, 1, 0];
/** Le contour sans son dernier sommet, qui répète le premier. */
const open = (ring) => ring.slice(0, -1);
function addArea(soup, area) {
    const ring = open(area.ring);
    const triangles = ShapeUtils.triangulateShape(ring.map((p) => new Vector2(p.x, p.z)), []);
    const at = (i) => [ring[i].x, AREA_LIFT_M, ring[i].z];
    for (const [a, b, c] of triangles)
        addTriangle(soup, at(a), at(b), at(c), AREA_COLOURS[area.kind], UP);
}
function addHedge(soup, hedge) {
    for (const [i, b] of hedge.points.slice(1).entries()) {
        const a = hedge.points[i];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        if (length === 0)
            continue;
        const [nx, nz] = [(-(b.z - a.z) / length) * HEDGE_HALF_WIDTH_M, ((b.x - a.x) / length) * HEDGE_HALF_WIDTH_M];
        const corner = (p, side, y) => [p.x + nx * side, y, p.z + nz * side];
        addQuad(soup, corner(a, 1, HEDGE_HEIGHT_M), corner(b, 1, HEDGE_HEIGHT_M), corner(b, -1, HEDGE_HEIGHT_M), corner(a, -1, HEDGE_HEIGHT_M), HEDGE_TOP_COLOUR, UP);
        for (const side of [1, -1]) {
            addQuad(soup, corner(a, side, 0), corner(b, side, 0), corner(b, side, HEDGE_HEIGHT_M), corner(a, side, HEDGE_HEIGHT_M), HEDGE_COLOUR, [nx * side, 0, nz * side]);
        }
    }
}
/** Surfaces vertes et haies en un seul maillage coloré (vide s'il n'y en a pas). */
export function buildVegetation(areas, hedges, route) {
    const soup = newSoup();
    for (const area of closest(areas.filter((a) => a.ring.length >= 4), route, MAX_AREAS, (a) => a.ring[0]))
        addArea(soup, area);
    for (const hedge of closest(hedges.filter((h) => h.points.length >= 2), route, MAX_HEDGES, (h) => h.points[0]))
        addHedge(soup, hedge);
    return soupGeometry(soup);
}
