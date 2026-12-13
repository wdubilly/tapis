// Le mobilier urbain produit par code (APP-009) : lampadaire, banc, poubelle et panneau, aux dimensions réelles, posés au sol
// (y = 0) et tournés dans l'axe de la rue. Ce sont les modèles de l'habillage stylisé ; l'habillage en cours choisit (skin.js).
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { skin } from "./skin.js";
import { modelParts } from "./furniture-models.js";
/** Hauteurs réelles, en mètres : un mât de lampadaire, un panneau de rue. */
export const LAMP_HEIGHT_M = 4.5;
/** Banc et poubelle : les modèles du pack loafbrr (furniture-models.js), à leurs dimensions d'origine. */
export const BENCH_BACK_M = 1.02;
export const BENCH_LENGTH_M = 1.75;
export const BIN_HEIGHT_M = 1.06;
export const SIGN_HEIGHT_M = 2.2;
/** La lanterne d'un lampadaire : sa taille et sa place sur le bras, au-dessus de la chaussée (axe Z local). */
export const LANTERN_SIZE_M = { x: 0.28, y: 0.14, z: 0.6 };
export const LANTERN_AT_M = { y: LAMP_HEIGHT_M - 0.1, z: 1.1 };
const STEEL = 0x4d5156;
const LIGHT = 0xf2e6a8;
const SIGN_FACE = 0xe8e4da;
const SIGN_RIM = 0xb33a3a;
/** Un modèle coloré : le matériau reste blanc, la teinte vient des sommets. */
export function colored(geometry, hex, x = 0, y = 0, z = 0) {
    const solid = geometry.index ? geometry.toNonIndexed() : geometry;
    solid.translate(x, y, z);
    solid.deleteAttribute("uv");
    const c = new Color(hex);
    solid.setAttribute("color", new Float32BufferAttribute(Array.from({ length: solid.getAttribute("position").count }, () => [c.r, c.g, c.b]).flat(), 3));
    return solid;
}
/** Lampadaire : socle, mât de 4,5 m et bras qui porte la lanterne au-dessus de la chaussée (axe Z, en travers de la rue). */
const lamp = () => [
    colored(new CylinderGeometry(0.16, 0.2, 0.3, 6), STEEL, 0, 0.15, 0),
    colored(new CylinderGeometry(0.06, 0.09, LAMP_HEIGHT_M, 6), STEEL, 0, LAMP_HEIGHT_M / 2, 0),
    colored(new BoxGeometry(0.08, 0.08, 1.2), STEEL, 0, LAMP_HEIGHT_M, 0.6),
    colored(new BoxGeometry(LANTERN_SIZE_M.x, LANTERN_SIZE_M.y, LANTERN_SIZE_M.z), LIGHT, 0, LANTERN_AT_M.y, LANTERN_AT_M.z),
];
/** Panneau : un poteau de 2,2 m et une plaque bordée, face à la circulation (plaque mince dans l'axe X de la rue). */
const sign = () => [
    colored(new CylinderGeometry(0.05, 0.05, SIGN_HEIGHT_M, 6), STEEL, 0, SIGN_HEIGHT_M / 2, 0),
    colored(new BoxGeometry(0.04, 0.62, 0.62), SIGN_RIM, 0, SIGN_HEIGHT_M - 0.3, 0),
    colored(new BoxGeometry(0.06, 0.5, 0.5), SIGN_FACE, 0, SIGN_HEIGHT_M - 0.3, 0),
];
/** Le mobilier de l'habillage stylisé (`skin.js`) : un autre habillage fournit ses propres modèles, aux mêmes dimensions. */
export const STYLISED_FURNITURE = { lamp, bench: () => modelParts("bench"), bin: () => modelParts("bin"), sign };
/** Les pièces d'un mobilier, dessinées par l'habillage en cours, tournées du cap de la rue et posées à sa place. */
export function furnitureParts(prop, yaw) {
    return skin().furniture(prop.kind).map((part) => part.rotateY(yaw).translate(prop.at.x, 0, prop.at.z));
}
/** Les pièces fusionnées en une seule géométrie, vide s'il n'y a aucun mobilier. */
export const mergeParts = (parts) => (parts.length > 0 ? mergeGeometries(parts) : null) ?? new BufferGeometry();
