// Le personnage de la vue « de derrière » : un marcheur ou une marcheuse aux formes arrondies (capsules et sphères), avec genoux, coudes,
// cou, sac à dos portant son nom et visage, bâti avec three.js. Il marche au rythme du tapis (gait.js) et fait des gestes (gesture.js).
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Sprite, SpriteMaterial } from "three";
import { swing } from "./gait.js";
import { armGesture, headYaw } from "./gesture.js";
export const WALKER_NAME = "personnage";
/** Couleurs communes : peau, chaussures, yeux. */
export const SKIN = 0xe0b08c, SHOES = 0xf2f2f2, EYES = 0x1b1b1b;
/** Les deux silhouettes : veste, pantalon, cheveux, sac ; épaules et hanches ; queue de cheval. */
export const STYLES = {
    drwil: { shirt: 0x2f6fba, pants: 0x2b2f3a, hair: 0x3a2a20, pack: 0xe8742c, shoulder: 0.25, hip: 0.1, torso: 1.1, pony: false },
    ley: { shirt: 0xd9577a, pants: 0x3b3f5c, hair: 0x8a4a22, pack: 0x6a4ea8, shoulder: 0.22, hip: 0.095, torso: 0.98, pony: true },
};
const mat = (color) => new MeshStandardMaterial({ color, roughness: 0.85 });
export const solid = (geometry, color, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geometry, mat(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    return mesh;
};
/** Un membre à deux segments qui pivote par le haut : `top` (épaule ou hanche), `low` (coude ou genou) ; la main ou le pied au bout. */
function limb(r, upper, lower, color, x, y) {
    const top = new Group(), low = new Group();
    top.position.set(x, y, 0);
    top.add(solid(new CapsuleGeometry(r, upper, 4, 8), color, 0, -(upper / 2 + r)));
    low.position.y = -(upper + 2 * r);
    low.add(solid(new CapsuleGeometry(r * 0.85, lower, 4, 8), color, 0, -(lower / 2 + r * 0.85)));
    top.add(low);
    return { top, low, end: -(lower + 1.7 * r) };
}
/** L'étiquette du nom : un plan qui montre la texture, toujours éclairé pareil (jour, nuit, pluie). */
const plate = (label, w, h) => new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: label, transparent: true }));
/**
 * Le personnage debout en (0, 0, 0), de face vers -z : `root`, et `pose(phase, speedMs, gradePct, gesture, now)` pour l'animer.
 * `label` : la texture du nom (label.js), écrit sur le sac et flottant au-dessus de la tête ; sans elle, rien n'est écrit.
 * `kind` : « drwil » ou « ley ».
 */
export function buildWalker(label, kind = "drwil") {
    const st = STYLES[kind];
    const root = new Group();
    root.name = WALKER_NAME;
    const body = new Group(), head = new Group();
    const legs = [-st.hip, st.hip].map((x) => limb(0.075, 0.3, 0.3, st.pants, x, 0.93));
    const arms = [-st.shoulder, st.shoulder].map((x) => limb(0.05, 0.2, 0.2, st.shirt, x, 1.43));
    legs.forEach((l) => l.low.add(solid(new CapsuleGeometry(0.055, 0.14, 4, 8).rotateX(Math.PI / 2), SHOES, 0, l.end + 0.02, -0.05)));
    arms.forEach((a) => a.low.add(solid(new SphereGeometry(0.05, 10, 8), SKIN, 0, a.end)));
    const torso = solid(new CapsuleGeometry(0.17, 0.3, 6, 12), st.shirt, 0, 1.2);
    torso.scale.set(st.torso, 1, 0.72);
    const pack = solid(new BoxGeometry(0.34, 0.4, 0.14), st.pack, 0, 1.22, 0.17);
    if (label) {   // le nom, sur la face arrière du sac (vers +z), juste devant pour ne pas scintiller
        const tag = plate(label, 0.3, 0.113);
        tag.position.set(0, 0.04, 0.071);
        pack.add(tag);
    }
    const neck = solid(new CylinderGeometry(0.045, 0.05, 0.1, 10), SKIN, 0, 1.55);
    head.position.y = 1.58;   // pivot : le cou ; la tête tourne par-dessus l'épaule
    head.add(solid(new SphereGeometry(0.115, 16, 12), SKIN, 0, 0.12));
    const hair = solid(new SphereGeometry(0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), st.hair, 0, 0.125);
    hair.rotation.x = 0.55;   // la calotte couvre le dessus et l'arrière de la tête (le visage est vers -z)
    head.add(hair, solid(new SphereGeometry(0.02, 8, 6), EYES, -0.045, 0.14, -0.105), solid(new SphereGeometry(0.02, 8, 6), EYES, 0.045, 0.14, -0.105), solid(new SphereGeometry(0.022, 8, 6), SKIN, 0, 0.115, -0.118));
    if (st.pony) {   // queue de cheval : elle pend dans le dos et suit la tête
        const pony = solid(new CapsuleGeometry(0.04, 0.2, 4, 8), st.hair, 0, 0.07, 0.14);
        pony.rotation.x = -0.25;
        head.add(pony);
    }
    if (label) {
        const name = new Sprite(new SpriteMaterial({ map: label, transparent: true }));
        name.scale.set(0.5, 0.1875, 1);
        name.position.y = 0.45;
        head.add(name);
    }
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
