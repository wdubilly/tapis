// Les nuages sur écran : des cumulus arrondis, chacun fait de quelques boules aplaties, tous fusionnés en un seul maillage (un seul
// dessin), en couleurs par sommet : blancs dessus, un peu mauves dessous, comme l'ombre de la ville. Leur nombre vient de l'ambiance
// de la région ; au casque, aucun nuage n'est posé (le ciel reste le réel, APP-001).
import { Color, Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshBasicMaterial } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const CLOUDS_NAME = "nuages";
/** Nombre de nuages d'un ciel tout à fait nuageux (part de nuages 1). */
export const MAX_CLOUDS = 16;
/** Les nuages tournent autour du marcheur, entre ces distances et ces hauteurs : sous la voûte du ciel (900 m). */
export const RING_M = [380, 780];
export const HEIGHT_M = [110, 230];
/** Part de lumière gardée sous un nuage : le dessous est plus sombre que le dessus. */
export const UNDERSIDE = 0.78;
/** Un tirage déterministe : le même ciel à chaque chargement. */
function seeded(seed) {
    let s = seed >>> 0;
    return () => {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 2 ** 32;
    };
}
const between = (random, [low, high]) => low + (high - low) * random();
/** Un nuage : trois à cinq boules aplaties, côte à côte, autour de (x, y, z). */
function cloudAt(random, x, y, z) {
    const puffs = 3 + Math.floor(random() * 3);
    const size = 22 + random() * 18;
    return Array.from({ length: puffs }, (_, i) => {
        const puff = new IcosahedronGeometry(size * (0.65 + random() * 0.45), 1);
        puff.scale(1, 0.62, 1);
        puff.translate(x + (i - (puffs - 1) / 2) * size * 0.9, y + random() * size * 0.35, z + (random() - 0.5) * size);
        return puff;
    });
}
/** Recolore les nuages pour la lumière du moment : la teinte du jour dessus, plus sombre dessous. */
export function paintClouds(clouds, daylight) {
    const position = clouds.geometry.getAttribute("position");
    const top = new Color(daylight.cloudColor), under = top.clone().multiplyScalar(UNDERSIDE).lerp(new Color(daylight.skyColor), 0.2);
    const base = clouds.userData.base;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
        const c = position.getY(i) < base[i] ? under : top;
        colors.push(c.r, c.g, c.b);
    }
    clouds.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return clouds;
}
/** Le ciel nuageux de `daylight.clouds` (0 à 1) ; rien quand la part est nulle. */
export function buildClouds(daylight, seed = 1) {
    const count = Math.round(daylight.clouds * MAX_CLOUDS);
    if (count === 0)
        return null;
    const random = seeded(seed);
    const puffs = [], base = [];
    for (let i = 0; i < count; i++) {
        const angle = (2 * Math.PI * (i + random() * 0.6)) / count, distance = between(random, RING_M), height = between(random, HEIGHT_M);
        for (const puff of cloudAt(random, Math.cos(angle) * distance, height, Math.sin(angle) * distance)) {
            puffs.push(puff);
            base.push(...Array(puff.getAttribute("position").count).fill(height));
        }
    }
    const clouds = new Mesh(mergeGeometries(puffs), new MeshBasicMaterial({ vertexColors: true, fog: false }));
    clouds.name = CLOUDS_NAME;
    clouds.frustumCulled = false;
    clouds.userData.base = base;
    return paintClouds(clouds, daylight);
}
