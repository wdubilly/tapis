// Feux et panneaux au bord de la chaussée (APP-009) : OpenStreetMap les note souvent sur l'axe de la voie (le nœud du carrefour,
// la ligne d'arrêt). Posés là, ils seraient au milieu des voitures : on les ramène juste au-delà de la bordure, du côté où ils
// étaient (du côté de conduite s'ils étaient sur l'axe), tournés vers les voitures qui arrivent dans la file voisine.
import { widthOf } from "./roads.js";
import { roadUnder } from "./sidewalk-route.js";
/** Les objets qui se règlent sur la circulation. */
export const KERBED = new Set(["sign", "signal"]);
/** Retrait derrière la bordure ; distance jusqu'où une voie compte pour orienter l'objet. */
export const KERB_SET_BACK_M = 0.3;
export const KERB_REACH_M = 8;
/**
 * Le cap qui tourne la face du modèle (son −X) vers des voitures roulant selon `travel` : la face regarde −travel
 * (une rotation de `yaw` autour de Y envoie −X sur (−cos yaw, sin yaw)).
 */
export const facingYaw = (travel) => Math.atan2(-travel.z, travel.x);
/** L'objet posé au bord de la voie la plus proche et tourné vers ses voitures ; tel quel s'il n'est pas de ceux-là ou loin de toute voie. */
export function toKerb(prop, roads, drive) {
    if (!KERBED.has(prop.kind))
        return prop;
    const under = roadUnder(prop.at, roads, drive.chaussee, KERB_REACH_M);
    if (under === undefined)
        return prop;
    const len = Math.hypot(under.b.x - under.a.x, under.b.z - under.a.z);
    // Un tronçon de longueur nulle (point répété) ne dit aucune direction : l'objet reste tel quel.
    if (len === 0)
        return prop;
    const t = { x: (under.b.x - under.a.x) / len, z: (under.b.z - under.a.z) / len };
    const n = { x: -t.z, z: t.x };
    const right = drive.conduite === "droite";
    const side = Math.sign((prop.at.x - under.at.x) * n.x + (prop.at.z - under.at.z) * n.z) || (right ? 1 : -1);
    // La file voisine du bord : dans le sens du tronçon à droite quand on roule à droite (à gauche quand on roule à gauche).
    const along = under.road.oneway === undefined ? (side === 1) === right : under.road.oneway === "forward";
    const travel = along ? t : { x: -t.x, z: -t.z };
    const edge = widthOf(under.road.highway) / 2 + KERB_SET_BACK_M;
    const at = under.d < edge ? { x: under.at.x + n.x * side * edge, z: under.at.z + n.z * side * edge } : prop.at;
    return { ...prop, at, yaw: facingYaw(travel) };
}
