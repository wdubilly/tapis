// Les noms des rues (balise `name` de l'extrait) : des plaques posées à plat sur le sol, dans le sens de la marche, pour les rues les plus
// proches du parcours, en nombre et en distance plafonnés (APP-003). Ce sont des maillages de la ville : le fondu tête baissée les efface
// et la zone tapis les découpe (APP-001).
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
export const MAX_STREET_NAMES = 8;
export const MAX_NAME_DISTANCE_M = 60;
const WIDTH_PX = 512;
const HEIGHT_PX = 128;
const MARGIN_PX = 16;
/** La plaque au sol : 6 m sur 1,5 m, un panneau de rue lisible à quelques pas. */
const PLATE_WIDTH_M = 6;
const PLATE_HEIGHT_M = 1.5;
const PLATE_LIFT_M = 0.15;
/** Le sens d'une polyligne autour du sommet `i` (différence centrée). */
function directionAt(points, i) {
    const [a, b] = [points[Math.max(i - 1, 0)], points[Math.min(i + 1, points.length - 1)]];
    return { x: b.x - a.x, z: b.z - a.z };
}
/** Une plaque par nom, au sommet de sa rue le plus proche du parcours ; les rues trop loin ne sont pas nommées. */
export function pickStreetLabels(roads, route) {
    const best = new Map();
    for (const road of roads) {
        if (road.name === undefined || road.footway !== undefined)
            continue;
        for (const [i, at] of road.points.entries()) {
            const near = route.points
                .map((p, j) => ({ j, d: Math.hypot(p.x - at.x, p.z - at.z) }))
                .reduce((a, b) => (b.d < a.d ? b : a));
            if (near.d > MAX_NAME_DISTANCE_M || near.d >= (best.get(road.name)?.d ?? Infinity))
                continue;
            const along = directionAt(road.points, i);
            const walking = directionAt(route.points, near.j);
            const sign = along.x * walking.x + along.z * walking.z < 0 ? -1 : 1;
            best.set(road.name, { text: road.name, at, direction: { x: along.x * sign, z: along.z * sign }, d: near.d });
        }
    }
    return [...best.values()].sort((a, b) => a.d - b.d).slice(0, MAX_STREET_NAMES);
}
function plate(doc, label) {
    const canvas = doc.createElement("canvas");
    canvas.width = WIDTH_PX;
    canvas.height = HEIGHT_PX;
    const context = canvas.getContext("2d");
    if (!context)
        throw new Error("Canvas 2D indisponible : les noms des rues ne peuvent pas être dessinés.");
    context.fillStyle = "#10141c";
    context.fillRect(0, 0, WIDTH_PX, HEIGHT_PX);
    context.fillStyle = "#f2f5fa";
    context.font = "bold 64px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    // Un nom long est comprimé, jamais tronqué.
    context.fillText(label.text, WIDTH_PX / 2, HEIGHT_PX / 2, WIDTH_PX - 2 * MARGIN_PX);
    const mesh = new Mesh(new PlaneGeometry(PLATE_WIDTH_M, PLATE_HEIGHT_M), new MeshBasicMaterial({ map: new CanvasTexture(canvas) }));
    mesh.name = `rue-${label.text}`;
    // À plat (le haut du texte vers -z), puis tournée dans le sens de lecture.
    mesh.rotation.order = "YXZ";
    mesh.rotation.set(-Math.PI / 2, Math.atan2(-label.direction.z, label.direction.x), 0);
    mesh.position.set(label.at.x, PLATE_LIFT_M, label.at.z);
    return mesh;
}
/** Les repères nommés (gen-09) : au plus MAX_LANDMARK_NAMES plaques, au bord du parcours, du côté du repère, les plus proches d'abord. */
export const MAX_LANDMARK_NAMES = 6;
const SIGN_OFFSET_M = 4.5;
export function pickLandmarkLabels(signs, route) {
    const seen = new Set();
    return signs.map(({ name, at }) => {
        const near = route.points.map((p, j) => ({ j, d: Math.hypot(p.x - at.x, p.z - at.z) })).reduce((a, b) => (b.d < a.d ? b : a));
        const p = route.points[near.j];
        const walk = directionAt(route.points, near.j);
        const length = Math.hypot(walk.x, walk.z) || 1;
        // La droite du marcheur : le texte se lit en marchant, la plaque est à côté du chemin, jamais dessus.
        const right = { x: -walk.z / length, z: walk.x / length };
        const side = (at.x - p.x) * right.x + (at.z - p.z) * right.z < 0 ? -SIGN_OFFSET_M : SIGN_OFFSET_M;
        return { text: name, d: near.d, at: { x: p.x + right.x * side, z: p.z + right.z * side }, direction: right };
    })
        .filter((l) => l.d <= MAX_NAME_DISTANCE_M)
        .sort((a, b) => a.d - b.d)
        .filter((l) => !seen.has(l.text) && seen.add(l.text))
        .slice(0, MAX_LANDMARK_NAMES);
}
export function buildStreetLabels(doc, roads, route, signs = []) {
    const group = new Group();
    group.name = "noms-de-rues";
    // `add()` sans argument est une erreur pour three.js : on ajoute plaque par plaque (aucune plaque sur un réseau vide).
    for (const label of [...pickStreetLabels(roads, route), ...pickLandmarkLabels(signs, route)])
        group.add(plate(doc, label));
    return group;
}
