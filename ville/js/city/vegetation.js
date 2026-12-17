// L'herbe, les parcs, les jardins et les bois de l'extrait OpenStreetMap (APP-003) : des surfaces posées à plat sur le sol, dans un
// seul maillage, les plus proches du parcours d'abord. Les haies sont des buissons du pack Kenney (planters.js, along-lines.js).
import { Color, ShapeUtils, Vector2 } from "three";
import { closest } from "./near-route.js";
import { addTriangle, newSoup, soupGeometry } from "./soup.js";
/** Plafonds par catégorie. */
export const MAX_AREAS = 150;
const AREA_COLOURS = {
    grass: new Color(0x7fb35a),
    park: new Color(0x5fa34a),
    garden: new Color(0x8cc063),
    wood: new Color(0x3f7f3a),
    beach: new Color(0xe6d3a3),
    // les vignes : vertes toute l'année (la saison n'est pas suivie)
    vineyard: new Color(0x86a845),
};
/** Au-dessus du sol (y = 0) et sous les voies (0,05) : l'herbe passe sous la route. */
const AREA_LIFT_M = 0.03;
const UP = [0, 1, 0];
/** Le contour sans son dernier sommet, qui répète le premier. */
const open = (ring) => ring.slice(0, -1);
/** Les teintes des surfaces : celles de base, l'herbe, le parc et le jardin tirés de `herbe` quand la palette de la région la donne. */
export function areaColours(herbe) {
    if (herbe === undefined)
        return AREA_COLOURS;
    const grass = new Color(herbe);
    return { ...AREA_COLOURS, grass, park: grass.clone().multiplyScalar(0.88), garden: grass.clone().lerp(new Color(0xe8e070), 0.18) };
}
function addArea(soup, area, colours) {
    const ring = open(area.ring);
    const triangles = ShapeUtils.triangulateShape(ring.map((p) => new Vector2(p.x, p.z)), []);
    const at = (i) => [ring[i].x, AREA_LIFT_M, ring[i].z];
    for (const [a, b, c] of triangles)
        addTriangle(soup, at(a), at(b), at(c), colours[area.kind], UP);
}
/** Les surfaces vertes en un seul maillage coloré (vide s'il n'y en a pas), l'herbe à la teinte `herbe` de la région si elle est donnée. */
export function buildVegetation(areas, route, herbe) {
    const soup = newSoup();
    const colours = areaColours(herbe);
    for (const area of closest(areas.filter((a) => a.ring.length >= 4), route, MAX_AREAS, (a) => a.ring[0]))
        addArea(soup, area, colours);
    return soupGeometry(soup);
}
