// Le personnage de la vue « de derrière » : un randonneur ou une randonneuse aux formes arrondies (capsules et sphères), avec genoux, coudes,
// cou, cheveux courts ou coupe afro (Ley), veste à col et fermeture, sac en toile à bretelles portant son nom, chaussures de randonnée à semelle, visage (oreilles, sourcils,
// bouche ; barbe courte pour drwil), bâti avec three.js. Direction artistique v2 : celle du « Docteur Will v2 » de l'atelier CUBE (couleurs
// mates de plein air), reprise en formes simples et animées. Il marche au rythme du tapis (gait.js) et fait des gestes (gesture.js).
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry } from "three";
import { swing } from "./gait.js";
import { armGesture, headYaw } from "./gesture.js";
export const WALKER_NAME = "personnage";
/** Couleurs communes : yeux, semelles, bouche. */
export const EYES = 0x1b1b1b, SOLE = 0x333c38, MOUTH = 0x835247, SHADES = 0x15181c;
/** Le rayon de la coupe afro (la tête en fait 0,115) : elle monte au-dessus de la tête, le personnage reste sous 1,95 m. */
export const AFRO_M = 0.15;
/**
 * Les deux silhouettes : peau ; veste et son col ; pantalon ; cheveux et sourcils ; sac et bretelles ; chaussures ; barbe (ou null) ;
 * épaules et hanches ; largeur du buste ; coupe de cheveux (« court », « afro », « long » avec sa queue de cheval, ou « chauve »).
 * Mon avatar (src/avatar.js) en est une de plus, faite dans le Profil.
 */
export const STYLES = {
    drwil: { skin: 0xbf8c6c, shirt: 0x2f6fba, collar: 0x24579a, pants: 0x424b4d, hair: 0x523a30, pack: 0x8c6847, strap: 0x3d4941, shoes: 0x83735c, beard: 0x9e7a63, glasses: true, shoulder: 0.25, hip: 0.1, torso: 1.1, cut: "court" },
    ley: { skin: 0xd9a585, shirt: 0xb0566a, collar: 0x8c4354, pants: 0x3e4552, hair: 0x2e1f17, pack: 0x5f5478, strap: 0x3d4941, shoes: 0x8a7a66, beard: null, glasses: false, shoulder: 0.22, hip: 0.095, torso: 0.98, cut: "afro" },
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
 * `label` : la texture du nom (label.js), écrit sur le sac ; sans elle, rien n'est écrit.
 * `kind` : « drwil » ou « ley » ; `style` : une silhouette à soi (mon avatar), à la place de la sienne.
 */
export function buildWalker(label, kind = "drwil", style = STYLES[kind]) {
    const st = style ?? STYLES.drwil;   // un avatar pas encore fait : drwil
    const root = new Group();
    root.name = WALKER_NAME;
    const body = new Group(), head = new Group();
    const legs = [-st.hip, st.hip].map((x) => limb(0.075, 0.3, 0.3, st.pants, x, 0.93));
    const arms = [-st.shoulder, st.shoulder].map((x) => limb(0.05, 0.2, 0.2, st.shirt, x, 1.43));
    legs.forEach((l) => l.low.add(solid(new CapsuleGeometry(0.058, 0.14, 4, 8).rotateX(Math.PI / 2), st.shoes, 0, l.end + 0.03, -0.05),
        solid(new CapsuleGeometry(0.06, 0.15, 4, 8).rotateX(Math.PI / 2).scale(1, 0.4, 1), SOLE, 0, l.end - 0.012, -0.05)));
    arms.forEach((a) => a.low.add(solid(new SphereGeometry(0.05, 10, 8), st.skin, 0, a.end)));
    const torso = solid(new CapsuleGeometry(0.17, 0.3, 6, 12), st.shirt, 0, 1.2);
    torso.scale.set(st.torso, 1, 0.72);
    const front = -0.17 * 0.72;   // la face avant de la veste (vers -z)
    const collar = solid(new TorusGeometry(0.065, 0.024, 6, 16).rotateX(Math.PI / 2), st.collar, 0, 1.5);
    const zip = solid(new BoxGeometry(0.014, 0.4, 0.012), st.strap, 0, 1.22, front);
    const pack = solid(new BoxGeometry(0.34, 0.4, 0.14), st.pack, 0, 1.22, 0.17);
    pack.add(solid(new BoxGeometry(0.35, 0.08, 0.15), st.strap, 0, 0.19, 0));   // le rabat
    const straps = [-0.1, 0.1].flatMap((x) => [solid(new BoxGeometry(0.045, 0.02, 0.26), st.strap, x * st.torso, 1.46, 0.02),
        solid(new BoxGeometry(0.045, 0.3, 0.02), st.strap, x * st.torso, 1.3, front - 0.005)]);   // bretelles : sur l'épaule, puis devant
    if (label) {   // le nom, sur la face arrière du sac (vers +z), juste devant pour ne pas scintiller
        const tag = plate(label, 0.3, 0.113);
        tag.position.set(0, 0.02, 0.071);
        pack.add(tag);
    }
    const neck = solid(new CylinderGeometry(0.045, 0.05, 0.1, 10), st.skin, 0, 1.55);
    head.position.y = 1.58;   // pivot : le cou ; la tête tourne par-dessus l'épaule
    head.add(solid(new SphereGeometry(0.115, 16, 12), st.skin, 0, 0.12));
    // coupe courte : une calotte sur le dessus et l'arrière de la tête (le visage est vers -z) ; afro : un grand volume rond, plus haut et
    // plus large que la tête, reculé pour laisser le front, les sourcils et les yeux dégagés
    const hair = st.cut === "afro" ? solid(new SphereGeometry(AFRO_M, 18, 14).scale(1.12, 1, 1), st.hair, 0, 0.18, 0.05)
        : solid(new SphereGeometry(0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), st.hair, 0, 0.125);
    if (st.cut !== "afro")
        hair.rotation.x = 0.55;
    if (st.cut === "long")   // queue de cheval : derrière la tête, elle tombe dans le cou
        hair.add(solid(new CapsuleGeometry(0.035, 0.14, 4, 8).rotateX(-0.35), st.hair, 0, -0.02, 0.15));
    if (st.cut !== "chauve")
        head.add(hair);
    head.add(solid(new SphereGeometry(0.02, 8, 6), EYES, -0.045, 0.14, -0.105), solid(new SphereGeometry(0.02, 8, 6), EYES, 0.045, 0.14, -0.105), solid(new SphereGeometry(0.022, 8, 6), st.skin, 0, 0.115, -0.118),
        solid(new SphereGeometry(0.028, 8, 6).scale(0.6, 1, 1), st.skin, -0.113, 0.12, 0.005), solid(new SphereGeometry(0.028, 8, 6).scale(0.6, 1, 1), st.skin, 0.113, 0.12, 0.005),
        solid(new BoxGeometry(0.045, 0.012, 0.012), st.hair, -0.045, 0.17, -0.105), solid(new BoxGeometry(0.045, 0.012, 0.012), st.hair, 0.045, 0.17, -0.105),
        solid(new BoxGeometry(0.05, 0.01, 0.01), MOUTH, 0, 0.075, -0.11));
    if (st.beard !== null)   // barbe courte : la moitié basse et avant de la tête, à peine plus large que le crâne
        head.add(solid(new SphereGeometry(0.119, 16, 8, Math.PI, Math.PI, Math.PI * 0.55, Math.PI * 0.45), st.beard, 0, 0.12));
    if (st.glasses)   // lunettes de soleil : deux verres sur les yeux, le pont et les branches
        head.add(...[-1, 1].flatMap((s) => [solid(new BoxGeometry(0.052, 0.032, 0.012), SHADES, s * 0.045, 0.14, -0.113), solid(new BoxGeometry(0.008, 0.008, 0.11), SHADES, s * 0.104, 0.147, -0.06)]),
            solid(new BoxGeometry(0.03, 0.008, 0.008), SHADES, 0, 0.148, -0.115));
    body.add(torso, collar, zip, ...straps, pack, neck, head, arms[0].top, arms[1].top);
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
