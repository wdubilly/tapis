// Les ombres de contact : une tache sombre et douce au pied de chaque arbre et de chaque lampadaire, pour qu'ils tiennent au sol
// au lieu d'y flotter. Un seul maillage instancié (un disque dont le bord s'efface), sans source de lumière ni calcul d'ombre.
import { CircleGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, RingGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const CONTACT_SHADOWS_NAME = "ombres-de-contact";
/** Au-dessus du trottoir en relief (15 cm) : sur la chaussée comme sur le trottoir, la tache reste visible. */
export const SHADOW_LIFT_M = 0.17;
/** Noirceur au centre de la tache (0 : aucune, 1 : noir). */
export const SHADOW_CORE = 0.45;
/** Rayon de la tache, en mètres, selon ce qui la porte. */
export const SHADOW_RADIUS_M = { tree: 2.4, lamp: 0.6 };
/** Part du rayon qui reste pleinement sombre : seul l'anneau au-delà s'efface vers le bord. */
export const SHADOW_FULL = 0.55;
/** La noirceur d'un point du disque à la distance `r` du centre (rayon 1). */
export const shadowAlpha = (r) => SHADOW_CORE * Math.min(1, Math.max(0, (1 - r) / (1 - SHADOW_FULL)));
/** Le disque : un cœur sombre, puis un anneau qui s'efface jusqu'au bord (couleurs noires à quatre composantes). */
export function shadowDisc() {
    const disc = mergeGeometries([new CircleGeometry(SHADOW_FULL, 16), new RingGeometry(SHADOW_FULL, 1, 16, 1)]).rotateX(-Math.PI / 2);
    const position = disc.getAttribute("position");
    const colors = Array.from({ length: position.count }, (_, i) => [0, 0, 0, shadowAlpha(Math.hypot(position.getX(i), position.getZ(i)))]).flat();
    disc.setAttribute("color", new Float32BufferAttribute(colors, 4));
    return disc;
}
/** Le matériau des taches : noir transparent, sans écriture de profondeur. Les voies reculent (polygonOffset -2) pour ne pas
 * scintiller avec le sol : la tache recule davantage, sinon un trottoir vu en biais la couvrirait. */
export const shadowMaterial = () => new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
/** Les taches de `spots` ({ at, kind }) ; un maillage vide s'il n'y en a pas. */
export function buildContactShadows(spots) {
    const mesh = new InstancedMesh(shadowDisc(), shadowMaterial(), spots.length);
    for (const [i, { at, kind }] of spots.entries()) {
        const r = SHADOW_RADIUS_M[kind];
        mesh.setMatrixAt(i, new Matrix4().makeScale(r, 1, r).setPosition(at.x, SHADOW_LIFT_M, at.z));
    }
    mesh.name = CONTACT_SHADOWS_NAME;
    // Dessinée après le sol et les voies, qu'elle assombrit.
    mesh.renderOrder = 1;
    return mesh;
}
