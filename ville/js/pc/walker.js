// Le personnage de la vue « de derrière » : un marcheur simple (buste, tête, bras et jambes qui pivotent), bâti avec three.js.
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { swing } from "./gait.js";
export const WALKER_NAME = "personnage";
/** Couleurs : veste, pantalon, peau, cheveux, chaussures. */
export const COLORS = { shirt: 0x2f6fba, pants: 0x2b2f3a, skin: 0xe0b08c, hair: 0x3a2a20, shoes: 0xf2f2f2 };
const mat = (color) => new MeshStandardMaterial({ color, roughness: 0.85 });
/** Une boîte dont le haut est à l'origine : elle pivote par l'épaule ou la hanche. */
function limb(w, h, d, color, x, y) {
    const pivot = new Group();
    const mesh = new Mesh(new BoxGeometry(w, h, d), mat(color));
    mesh.position.y = -h / 2;
    mesh.castShadow = true;
    pivot.add(mesh);
    pivot.position.set(x, y, 0);
    return pivot;
}
/** Le personnage debout en (0, 0, 0), de face vers -z : `root`, et `pose(phase, speedMs, gradePct)` pour l'animer. */
export function buildWalker() {
    const root = new Group();
    root.name = WALKER_NAME;
    const body = new Group();
    const torso = new Mesh(new BoxGeometry(0.4, 0.6, 0.22), mat(COLORS.shirt));
    torso.position.y = 1.18;
    const head = new Mesh(new SphereGeometry(0.11, 14, 10), mat(COLORS.skin));
    head.position.y = 1.62;
    const hair = new Mesh(new SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), mat(COLORS.hair));
    hair.position.y = 1.63;
    hair.rotation.x = 0.55;   // la calotte couvre le dessus et l'arrière de la tête (le visage est vers -z)
    const parts = {
        legL: limb(0.16, 0.88, 0.17, COLORS.pants, -0.1, 0.88), legR: limb(0.16, 0.88, 0.17, COLORS.pants, 0.1, 0.88),
        armL: limb(0.12, 0.56, 0.13, COLORS.shirt, -0.27, 1.46), armR: limb(0.12, 0.56, 0.13, COLORS.shirt, 0.27, 1.46),
    };
    for (const m of [torso, head, hair])
        m.castShadow = true;
    body.add(torso, head, hair, parts.armL, parts.armR);
    root.add(body, parts.legL, parts.legR);
    return {
        root, parts,
        pose(phase, speedMs, gradePct) {
            const s = swing(phase, speedMs, gradePct);
            parts.legL.rotation.x = s.legL;
            parts.legR.rotation.x = s.legR;
            parts.armL.rotation.x = s.armL;
            parts.armR.rotation.x = s.armR;
            body.position.y = s.bob;
            body.rotation.x = -s.lean;   // penché vers l'avant (vers -z)
            return s;
        },
    };
}
