// Le ciel sur écran (APP-011) : une voûte en dégradé, profonde au zénith, claire et voilée à l'horizon, au lieu d'un aplat.
// Un seul maillage, des couleurs par sommet, sans texture ; le brouillard ne la touche pas (elle est l'horizon). Au casque,
// aucun ciel n'est posé : le fond reste le réel (APP-001).
import { BackSide, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, SphereGeometry } from "three";
export const SKY_NAME = "ciel";
/** Rayon de la voûte, sous la portée de la caméra (1 000 m) : elle est toujours dessinée, derrière tout le reste. */
export const SKY_RADIUS_M = 900;
/** Hauteur (de 0 à 1) où le dégradé atteint le bleu du zénith : l'horizon garde une large bande claire. */
export const ZENITH_FROM = 0.45;
/** La part de zénith à une hauteur relative `h` (−1 sous l'horizon, 1 au zénith) : rien sous l'horizon, tout dès ZENITH_FROM. */
export const zenithShare = (h) => Math.min(1, Math.max(0, h) / ZENITH_FROM) ** 0.8;
/** Recolore la voûte pour la lumière du moment. */
export function paintSky(sky, daylight) {
    const position = sky.geometry.getAttribute("position");
    const [low, high] = [new Color(daylight.horizonColor), new Color(daylight.zenithColor)];
    const colors = [];
    for (let i = 0; i < position.count; i++) {
        const c = low.clone().lerp(high, zenithShare(position.getY(i) / SKY_RADIUS_M));
        colors.push(c.r, c.g, c.b);
    }
    sky.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return sky;
}
/** La voûte, peinte pour `daylight` ; vue de l'intérieur, sans écriture de profondeur ni brouillard. */
export function buildSky(daylight) {
    const material = new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false });
    const sky = new Mesh(new SphereGeometry(SKY_RADIUS_M, 24, 16), material);
    sky.name = SKY_NAME;
    sky.renderOrder = -1;
    sky.frustumCulled = false;
    return paintSky(sky, daylight);
}
