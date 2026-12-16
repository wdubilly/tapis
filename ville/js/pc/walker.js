// Le personnage de la vue « de derrière » : un marcheur aux formes arrondies (capsules et sphères), avec genoux, coudes, cou, sac à dos
// et visage, bâti avec three.js. Il marche au rythme du tapis (gait.js) et fait des gestes (gesture.js).
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from "three";
import { swing } from "./gait.js";
import { armGesture, headYaw } from "./gesture.js";
export const WALKER_NAME = "personnage";
/** Couleurs : veste, pantalon, peau, cheveux, chaussures, sac à dos, yeux. */
export const COLORS = { shirt: 0x2f6fba, pants: 0x2b2f3a, skin: 0xe0b08c, hair: 0x3a2a20, shoes: 0xf2f2f2, pack: 0xe8742c, eyes: 0x1b1b1b };
const mat = (color) => new MeshStandardMaterial({ color, roughness: 0.85 });
const solid = (geometry, color, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, mat(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    return mesh;
};
/** Un membre à deux segments qui pivote par le haut : `top` (épaule ou hanche), `low` (coude ou genou) ; la main ou le pied au bout. */
function limb(r, upper, lower, color, endColor, x, y) {
    const top = new Group(), low = new Group();
    top.position.set(x, y, 0);
    top.add(solid(new CapsuleGeometry(r, upper, 4, 8), color, 0, -(upper / 2 + r)));
    low.position.y = -(upper + 2 * r);
    low.add(solid(new CapsuleGeometry(r * 0.85, lower, 4, 8), color, 0, -(lower / 2 + r * 0.85)));
    top.add(low);
    return { top, low, end: -(lower + 1.7 * r), endColor };
}
/** Le personnage debout en (0, 0, 0), de face vers -z : `root`, et `pose(phase, speedMs, gradePct, gesture, now)` pour l'animer.
 *  `label` : la texture du nom écrit sur le sac (label.js), sans elle le sac reste uni. */
export function buildWalker(label) {
    const root = new Group();
    root.name = WALKER_NAME;
    const body = new Group(), head = new Group();
    const legs = [-0.1, 0.1].map((x) => limb(0.075, 0.3, 0.3, COLORS.pants, COLORS.shoes, x, 0.93));
    const arms = [-0.25, 0.25].map((x) => limb(0.05, 0.2, 0.2, COLORS.shirt, COLORS.skin, x, 1.43));
    legs.forEach((l) => l.low.add(solid(new CapsuleGeometry(0.055, 0.14, 4, 8).rotateX(Math.PI / 2), COLORS.shoes, 0, l.end + 0.02, -0.05)));
    arms.forEach((a) => a.low.add(solid(new SphereGeometry(0.05, 10, 8), COLORS.skin, 0, a.end)));
    const torso = solid(new CapsuleGeometry(0.17, 0.3, 6, 12), COLORS.shirt, 0, 1.2);
    torso.scale.set(1.1, 1, 0.72);
    const pack = solid(new BoxGeometry(0.28, 0.36, 0.13), COLORS.pack, 0, 1.22, 0.16);
    if (label) {   // le nom, sur la face arrière du sac (vers +z), juste devant pour ne pas scintiller
        const tag = new Mesh(new PlaneGeometry(0.26, 0.098), new MeshBasicMaterial({ map: label, transparent: true }));
        tag.position.set(0, 0.05, 0.066);
        pack.add(tag);
    }
    const neck = solid(new CylinderGeometry(0.045, 0.05, 0.1, 10), COLORS.skin, 0, 1.55);
    head.position.y = 1.58;   // pivot : le cou ; la tête tourne par-dessus l'épaule
    head.add(solid(new SphereGeometry(0.115, 16, 12), COLORS.skin, 0, 0.12));
    const hair = solid(new SphereGeometry(0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), COLORS.hair, 0, 0.125);
    hair.rotation.x = 0.55;   // la calotte couvre le dessus et l'arrière de la tête (le visage est vers -z)
    head.add(hair, solid(new SphereGeometry(0.02, 8, 6), COLORS.eyes, -0.045, 0.14, -0.105), solid(new SphereGeometry(0.02, 8, 6), COLORS.eyes, 0.045, 0.14, -0.105), solid(new SphereGeometry(0.022, 8, 6), COLORS.skin, 0, 0.115, -0.118));
    body.add(torso, pack, neck, head, arms[0].top, arms[1].top);
    root.add(body, legs[0].top, legs[1].top);
    const parts = { legL: legs[0].top, legR: legs[1].top, armL: arms[0].top, armR: arms[1].top, kneeL: legs[0].low, kneeR: legs[1].low, elbowL: arms[0].low, elbowR: arms[1].low, head, body };
    return {
        root, parts,
        pose(phase, speedMs, gradePct, gesture = { kind: null, e: 0 }, now = 0) {
            const s = swing(phase, speedMs, gradePct), g = armGesture(gesture, now);
            parts.legL.rotation.x = s.legL;
            parts.legR.rotation.x = s.legR;
            parts.kneeL.rotation.x = -s.kneeL;
            parts.kneeR.rotation.x = -s.kneeR;
            parts.armL.rotation.x = s.armL;
            parts.elbowL.rotation.x = s.elbowL;
            parts.armR.rotation.x = s.armR * (1 - gesture.e) + g.x;   // en geste, le bras droit quitte le balancement
            parts.armR.rotation.z = g.z;
            parts.elbowR.rotation.x = s.elbowR * (1 - gesture.e) + g.elbow;
            parts.head.rotation.y = headYaw(gesture, now);
            body.position.y = s.bob;
            body.rotation.x = -s.lean;   // penché vers l'avant (vers -z)
            body.rotation.y = parts.head.rotation.y * 0.2;   // le buste suit un peu la tête
            return s;
        },
    };
}
