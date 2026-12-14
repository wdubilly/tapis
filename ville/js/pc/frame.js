// Cadrage de la vue de ville, comme en photo d'architecture : champ horizontal constant (la rue garde sa largeur en
// portrait comme en paysage) et horizon abaissé par décentrement de l'objectif, sans pencher la caméra (les murs restent droits).
// Plus de façades, moins de bitume, et le sol passe sous les mesures de la séance.
/** Champ horizontal visé, en degrés. */
export const H_FOV_DEG = 64;
/** Champ vertical visible : jamais moins (paysage très large), jamais plus (portrait très étroit, déformation des bords). */
export const MIN_V_FOV_DEG = 48, MAX_V_FOV_DEG = 92;
/** Place de l'horizon, depuis le haut de l'image (0,5 : au milieu). */
export const HORIZON = 0.6;
const RAD = Math.PI / 180;
/**
 * Le cadrage d'une image de w × h pixels : `fov` et `aspect` de la caméra pour l'image entière décentrée (fullH de haut),
 * dont on ne montre que le haut (h pixels depuis offY = 0). À passer à camera.setViewOffset(w, fullH, 0, offY, w, h).
 */
export function frameFor(w, h) {
    const W = Math.max(1, w), H = Math.max(1, h);
    const visible = Math.min(MAX_V_FOV_DEG, Math.max(MIN_V_FOV_DEG, 2 * Math.atan(Math.tan((H_FOV_DEG / 2) * RAD) * H / W) / RAD));
    const fullH = H * 2 * HORIZON, offY = 0;                // l'horizon, au milieu de l'image entière, tombe à HORIZON × h
    const fov = 2 * Math.atan(Math.tan((visible / 2) * RAD) * fullH / H) / RAD;
    return { fov, aspect: W / fullH, fullH, offY, visible };
}
