// Les bâtiments OpenStreetMap, extrudés puis fusionnés en un seul maillage, chacun dans l'un des tons de la palette : peu d'appels de dessin,
// pour tenir 72 images par seconde sur le Quest 3.
import { BufferGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, Path, Shape, ShapeUtils, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MAX_TOPS, addTop } from "./building-tops.js";
import { addFacades } from "./facades.js";
import { closest } from "./near-route.js";
import { AWNING_COLOUR_COUNT, MAX_AWNINGS, MAX_GABLED_ROOFS, addAwning, addGabledRoof } from "./roofs.js";
import { newSoup, soupGeometry } from "./soup.js";
import { LIT_GLASS, LIT_SIGN } from "./toon.js";
/** Le ton d'un bâtiment, déterministe : il ne dépend que de la position de son premier sommet (aucune donnée en plus). */
export function toneIndex(building, toneCount) {
    const p = building.footprint[0];
    return Math.abs(Math.floor(p.x * 7.3 + p.z * 13.1)) % toneCount;
}
/** Part de lumière au pied d'un mur : l'ombrage par sommet l'assombrit vers le sol et l'éclaircit jusqu'au toit. */
export const FOOT_LIGHT = 0.55;
/** Le toit se reconnaît à sa normale tournée vers le haut. */
const isRoof = (normalY) => normalY > 0.5;
/** Un bâtiment debout : le contour (x, z) du repère local, tiré vers le haut sur sa hauteur. */
function extrude(building, tone, noWindows) {
    // ExtrudeGeometry pousse le contour (x, y) le long de +Z ; la rotation couche cet axe sur +Y.
    // Le contour est donc posé en (x, -z), pour que le monde garde son z vers le sud.
    const outer = building.footprint.map((p) => new Vector2(p.x, -p.z));
    // ExtrudeGeometry n'oriente les murs des cours que si le contour tourne dans le sens direct.
    const shape = new Shape(building.holes && ShapeUtils.isClockWise(outer) ? outer.reverse() : outer);
    // Les cours d'un bâtiment en relation OpenStreetMap (un fort, un palais) restent à ciel ouvert.
    shape.holes = (building.holes ?? []).map((ring) => new Path(ring.map((p) => new Vector2(p.x, -p.z))));
    const base = building.baseM ?? 0;   // une partie de gratte-ciel (gradin, flèche) commence à sa hauteur
    const geometry = new ExtrudeGeometry(shape, { depth: building.heightM - base, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, base, 0);
    // Couleur par sommet (teinte, toit à part, ombrage vers le pied) : tous les bâtiments restent dans un seul maillage.
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const wall = building.wall === undefined ? tone : new Color(building.wall);
    const roof = building.roof === undefined ? wall : new Color(building.roof);
    const colors = [];
    for (let i = 0; i < position.count; i++) {
        const color = isRoof(normal.getY(i)) ? roof : wall;
        const light = isRoof(normal.getY(i)) ? 1 : FOOT_LIGHT + (1 - FOOT_LIGHT) * Math.min(position.getY(i) / building.heightM, 1);
        colors.push(color.r * light, color.g * light, color.b * light);
    }
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.setAttribute("noWindows", new Float32BufferAttribute(new Array(position.count).fill(noWindows ? 1 : 0), 1));
    // Tous les morceaux fusionnés portent les mêmes attributs : celui-ci n'a pas de texture.
    geometry.deleteAttribute("uv");
    return { geometry, wall, roof };
}
/** Un contour d'au moins trois sommets distincts (le dernier répète le premier) a un volume. */
const hasVolume = (building) => building.footprint.length >= 4 && building.heightM > 0 && !DRAWN_APART.has(building.landmark);
/** Une tour en treillis ou un obélisque n'est jamais un bloc plein : `landmarks.js` les dessine entièrement (gen-09). */
const DRAWN_APART = new Set(["treillis", "obelisque"]);
/**
 * Tous les bâtiments en un seul maillage : murs et toits plats extrudés, puis, pour les plus proches du parcours, les toits à
 * deux pans (`roof:shape`), la corniche et le toit en pente de la région (building-tops.js), les auvents (budgets de roofs.ts) et les façades procédurales (APP-008, budgets de facades.ts).
 * Sans `facades`, aucun détail de façade : les murs gardent le motif de fenêtres du shader ; `facades.tops` ajoute corniches et toits.
 */
export function buildBuildingsGeometry(buildings, tones, route, facades = { detail: "off", region: "ailleurs" }) {
    const colors = tones.map((hex) => new Color(hex));
    const solid = buildings.filter(hasVolume);
    const gabled = new Set(closest(solid.filter((b) => b.roofShape === "gabled"), route, MAX_GABLED_ROOFS, (b) => b.footprint[0]));
    // corniche et toit en pente (building-tops.js) : les plus proches du parcours, hors toits à deux pans et monuments
    const topped = new Set(facades.tops ? closest(solid.filter((b) => !gabled.has(b) && b.landmark === undefined), route, MAX_TOPS, (b) => b.footprint[0]) : []);
    const awned = new Set(closest(solid.filter((b) => b.landmark === undefined && !b.baseM), route, MAX_AWNINGS, (b) => b.footprint[0]));
    const extra = newSoup();
    const detailed = addFacades(extra, solid, { ...facades, route, footLight: FOOT_LIGHT });
    const parts = solid.map((b) => {
        const { geometry, wall, roof } = extrude(b, colors[toneIndex(b, colors.length)], detailed.has(b) || b.landmark !== undefined);
        if (gabled.has(b))
            addGabledRoof(extra, b, roof, wall);
        if (topped.has(b))
            addTop(extra, b, wall, b.roof === undefined ? null : roof, facades.region);
        if (awned.has(b))
            addAwning(extra, b, route, toneIndex(b, AWNING_COLOUR_COUNT));
        return geometry;
    });
    if (extra.positions.length > 0) {
        const geometry = soupGeometry(extra);
        // Toits, auvents et façades dessinent leurs propres détails : jamais le motif de fenêtres du shader.
        // Les vitres qui s'allument la nuit portent 3 (LIT_GLASS) : le shader les fait briller, sans motif ajouté.
        const flags = new Array(extra.positions.length / 3).fill(1);
        for (const [from, to] of extra.lit ?? [])
            flags.fill(LIT_GLASS, from, to);
        for (const [from, to] of extra.signs ?? [])
            flags.fill(LIT_SIGN, from, to);
        geometry.setAttribute("noWindows", new Float32BufferAttribute(flags, 1));
        parts.push(geometry);
    }
    // mergeGeometries échoue sur une liste vide : sans bâtiment, un maillage vide.
    return (parts.length > 0 ? mergeGeometries(parts) : null) ?? new BufferGeometry();
}
