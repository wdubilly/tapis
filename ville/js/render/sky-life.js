// La vie du ciel et des places (render/birds.js pour les règles) : les vols et les mouettes autour du marcheur, les pigeons le long
// du parcours (dans le groupe de la ville, qui défile), et de temps en temps un avion de ligne très haut, avec sa traînée blanche.
// Trois maillages en plus de la ville (oiseaux du ciel, pigeons, avion et traînée en un), aucun la nuit ni au casque.
import { BoxGeometry, Color, CylinderGeometry, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FLOCK_SIZE, GULLS_PER_UNIT, PIGEONS_PER_GROUP, birdGeometry, flockAt, gullAt, pigeonAt, pigeonGroup, stepPigeons } from "./birds.js";
export const SKY_LIFE_NAME = "vie-du-ciel";
export const PIGEONS_NAME = "pigeons";
const DARK = 0x2b2f36, GULL = 0xf4f4f0, PIGEON = 0x575e6b;
/** Un avion passe toutes les PLANE_PERIOD_S secondes (divisées par le nombre d'avions de la recette), et traverse en CROSSING_S. */
export const PLANE_PERIOD_S = 100;
export const CROSSING_S = 32;
export const PLANE_HEIGHT_M = 330;
const CROSSING_M = 1300;
/** L'avion à l'instant `t` : null entre deux passages ; sinon sa position et son cap, sur une ligne droite qui change à chaque passage. */
export function planeAt(t, planes) {
    if (planes === 0)
        return null;
    const period = PLANE_PERIOD_S / planes, cycle = Math.floor(t / period), p = (t - cycle * period) / CROSSING_S;
    if (p >= 1)
        return null;
    const yaw = (cycle * 2.4) % (2 * Math.PI), offset = 150 + 100 * (cycle % 3), along = (p - 0.5) * CROSSING_M;
    const dir = { x: Math.sin(yaw), z: Math.cos(yaw) };
    return { x: dir.z * offset + dir.x * along, y: PLANE_HEIGHT_M, z: -dir.x * offset + dir.z * along, yaw };
}
/** L'avion de ligne, vers +z : fuselage, ailes, dérive et empennage, et sa traînée de condensation derrière lui. */
export function planeMesh() {
    const body = new CylinderGeometry(1.9, 1.6, 36, 10).rotateX(Math.PI / 2);
    const wings = new BoxGeometry(34, 0.6, 6).translate(0, -0.6, 1);
    const fin = new BoxGeometry(0.6, 6, 4).translate(0, 3.5, -15);
    const tail = new BoxGeometry(12, 0.4, 3).translate(0, 0.5, -15.5);
    const plane = new Mesh(mergeGeometries([body, wings, fin, tail]), new MeshBasicMaterial({ color: 0xe9edf2, fog: false }));
    const trail = new Mesh(new BoxGeometry(2.6, 2.6, 260).translate(0, 0, -150), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, fog: false, depthWrite: false }));
    const group = new Group();
    group.add(plane, trail);
    return group;
}
const matrix = new Matrix4(), turn = new Quaternion(), place = new Vector3(), size = new Vector3(), euler = new Euler();
/** Pose l'oiseau `i` (position, cap, battement d'ailes) dans le maillage `mesh`. */
export function setBird(mesh, i, bird) {
    turn.setFromEuler(euler.set(0, bird.yaw, 0));
    matrix.compose(place.set(bird.x, bird.y, bird.z), turn, size.set(bird.span, bird.span * bird.wings, bird.span));
    mesh.setMatrixAt(i, matrix);
}
const birdsMesh = (count, fog) => {
    const mesh = new InstancedMesh(birdGeometry(), new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, fog }), count);
    mesh.frustumCulled = false;
    return mesh;
};
/**
 * Pose la faune de la recette (`fauna`) : dans `scene` le ciel (vols, mouettes, avion), dans `city` les pigeons. `place(d)` rend le
 * point du parcours à d mètres et la normale au parcours (`across`), `ground(x, z)` la hauteur du sol. Rend `frame(t, walkedM)` et `dispose()`.
 */
export function createSkyLife({ scene, city, fauna, place: spot, ground, random, night }) {
    const own = night ? { vols: 0, mouettes: 0, pigeons: 0, avions: 0 } : fauna;
    const skyCount = own.vols * FLOCK_SIZE + own.mouettes * GULLS_PER_UNIT;
    const meshes = [];
    const sky = skyCount > 0 ? birdsMesh(skyCount, false) : null;
    if (sky) {
        sky.name = SKY_LIFE_NAME;
        for (let i = 0; i < skyCount; i++)
            sky.setColorAt(i, new Color(i < own.vols * FLOCK_SIZE ? DARK : GULL));
        scene.add(sky);
        meshes.push([scene, sky]);
    }
    let groups = Array.from({ length: own.pigeons * 3 }, (_, slot) => pigeonGroup(slot, 0, random));
    const pigeons = groups.length > 0 ? birdsMesh(groups.length * PIGEONS_PER_GROUP, true) : null;
    if (pigeons) {
        pigeons.name = PIGEONS_NAME;
        for (let i = 0; i < pigeons.count; i++)
            pigeons.setColorAt(i, new Color(PIGEON));
        city.add(pigeons);
        meshes.push([city, pigeons]);
    }
    const plane = own.avions > 0 ? planeMesh() : null;
    if (plane) {
        plane.visible = false;
        scene.add(plane);
        meshes.push([scene, plane]);
    }
    return {
        frame(t, walkedM) {
            if (sky) {
                let i = 0;
                for (let f = 0; f < own.vols; f++)
                    for (const bird of flockAt(f, t))
                        setBird(sky, i++, bird);
                for (let g = 0; g < own.mouettes * GULLS_PER_UNIT; g++)
                    setBird(sky, i++, gullAt(g, t));
                sky.instanceMatrix.needsUpdate = true;
            }
            if (pigeons) {
                groups = groups.map((group) => stepPigeons(group, walkedM, t, random));
                groups.forEach((group, g) => {
                    const { at, across } = spot(group.spotM);
                    for (let k = 0; k < PIGEONS_PER_GROUP; k++)
                        setBird(pigeons, g * PIGEONS_PER_GROUP + k, pigeonAt(group, k, at, across, ground, t));
                });
                pigeons.instanceMatrix.needsUpdate = true;
            }
            if (plane) {
                const at = planeAt(t, own.avions);
                plane.visible = at !== null;
                if (at) {
                    plane.position.set(at.x, at.y, at.z);
                    plane.rotation.set(0, at.yaw, 0);
                }
            }
        },
        dispose() {
            for (const [parent, mesh] of meshes) {
                parent.remove(mesh);
                mesh.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
            }
        },
    };
}
