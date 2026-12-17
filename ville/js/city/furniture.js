// Le mobilier urbain (APP-009) : lampadaire, banc, poubelle et panneau, aux dimensions réelles, posés au sol (y = 0) et tournés
// dans l'axe de la rue. L'habillage stylisé les tire de modèles CC0 (furniture-models.js) ; l'habillage en cours choisit (skin.js).
import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { skin } from "./skin.js";
import { MODEL_KINDS, modelParts } from "./furniture-models.js";
import { RECIPE_KINDS, recipeParts } from "./furniture-recipes.js";
/** Hauteurs réelles, en mètres : un mât de lampadaire, un panneau de rue. */
export const LAMP_HEIGHT_M = 4.5;
/** Banc et poubelle (pack loafbrr), lampadaire et panneau (Kenney) : furniture-models.js. */
export const BENCH_BACK_M = 1.02;
export const BENCH_LENGTH_M = 1.75;
export const BIN_HEIGHT_M = 1.06;
export const SIGN_HEIGHT_M = 2.4;
/** La lanterne d'un lampadaire : sa taille et sa place au bout du bras du modèle, au-dessus de la chaussée (axe Z local). */
export const LANTERN_SIZE_M = { x: 0.28, y: 0.14, z: 0.6 };
export const LANTERN_AT_M = { y: LAMP_HEIGHT_M - 0.12, z: 1.15 };
/** Un modèle coloré : le matériau reste blanc, la teinte vient des sommets. */
export function colored(geometry, hex, x = 0, y = 0, z = 0) {
    const solid = geometry.index ? geometry.toNonIndexed() : geometry;
    solid.translate(x, y, z);
    solid.deleteAttribute("uv");
    const c = new Color(hex);
    solid.setAttribute("color", new Float32BufferAttribute(Array.from({ length: solid.getAttribute("position").count }, () => [c.r, c.g, c.b]).flat(), 3));
    return solid;
}
/** Une haie taillée : longue de HEDGE_LENGTH_M, basse, arêtes arrondies ; plus sombre au pied, plus claire au sommet taillé. */
export const HEDGE_LENGTH_M = 2.2;
export const HEDGE_HEIGHT_M = 0.9;
const HEDGE_DEPTH_M = 0.7;
const HEDGE_LOW = new Color(0x2c5e2a);
const HEDGE_TOP = new Color(0x5f9a45);
export function trimmedHedge() {
    const box = new RoundedBoxGeometry(HEDGE_LENGTH_M, HEDGE_HEIGHT_M, HEDGE_DEPTH_M, 1, 0.18).translate(0, HEDGE_HEIGHT_M / 2, 0);
    box.deleteAttribute("uv");
    const position = box.getAttribute("position");
    const c = new Color();
    const colors = Array.from({ length: position.count }, (_, i) => c.copy(HEDGE_LOW).lerp(HEDGE_TOP, position.getY(i) / HEDGE_HEIGHT_M).toArray()).flat();
    box.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return [box];
}
/** Le mobilier de l'habillage stylisé (`skin.js`), celui des recettes (furniture-recipes.js) compris : un autre habillage fournit ses propres modèles, aux mêmes dimensions. */
export const STYLISED_FURNITURE = {
    ...Object.fromEntries(RECIPE_KINDS.map((kind) => [kind, () => recipeParts(kind)])),
    ...Object.fromEntries(MODEL_KINDS.map((kind) => [kind, () => modelParts(kind)])),
    hedge: trimmedHedge,
};
/** Les pièces d'un mobilier (son modèle propre, un panneau stop par exemple, sinon celui de son type), dessinées par l'habillage en cours, tournées du cap de la rue et posées à sa place. */
export function furnitureParts(prop, yaw) {
    return skin().furniture(prop.model ?? prop.kind).map((part) => part.rotateY(yaw).translate(prop.at.x, 0, prop.at.z));
}
/** Les pièces fusionnées en une seule géométrie, vide s'il n'y a aucun mobilier. */
export const mergeParts = (parts) => (parts.length > 0 ? mergeGeometries(parts) : null) ?? new BufferGeometry();
