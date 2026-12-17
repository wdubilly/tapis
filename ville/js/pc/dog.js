// Le chien de la vue « de derrière » (quand le profil n'a pas de sexe renseigné, ou au choix) : un chien roux aux formes arrondies, poitrail,
// museau et bout de queue crème, collier vert sapin à médaille (v2, même direction artistique que drwil et Ley), qui trotte au rythme du
// tapis, remue la queue, te regarde par-dessus l'épaule et s'incline pour jouer quand tu t'arrêtes.
import { CapsuleGeometry, Group, SphereGeometry, TorusGeometry } from "three";
import { STILL_MS } from "./gait.js";
import { HEAD_BACK, headYaw } from "./gesture.js";
import { solid } from "./walker.js";
export const DOG_NAME = "chien";
export const FUR = 0xb9773f, EARS = 0x7a4c26, NOSE = 0x1b1b1b;
/** Le crème du poitrail, du museau et du bout de la queue ; le collier et sa médaille. */
export const CREAM = 0xe8d3b0, COLLAR = 0x315c55, TAG = 0xd9b44a;
/** Amplitude de la foulée du chien (radians) et vitesse de la queue (rad/s), plus vive pendant un geste. */
export const TROT_SWING = 0.7, WAG_RATE = 10;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** Le balancement des quatre pattes à la phase donnée : l'avant gauche va avec l'arrière droite (trot), rebond du corps. */
export function trot(phase, speedMs) {
    const amp = clamp01((speedMs - STILL_MS) / 1.3), s = Math.sin(phase * 2 * Math.PI) * TROT_SWING * amp;
    return { frontL: s, backR: s, frontR: -s, backL: -s, bob: Math.abs(Math.sin(phase * 2 * Math.PI)) * 0.025 * amp };
}
const leg = (x, z) => {
    const g = new Group();
    g.position.set(x, 0.34, z);
    g.add(solid(new CapsuleGeometry(0.045, 0.2, 4, 8), FUR, 0, -0.145), solid(new SphereGeometry(0.052, 8, 6), EARS, 0, -0.3));
    return g;
};
/** Le chien debout en (0, 0, 0), le nez vers -z : `root`, et `pose(phase, speedMs, gradePct, gesture, now)` pour l'animer. */
export function buildDog() {
    const root = new Group(), body = new Group(), head = new Group(), tail = new Group();
    root.name = DOG_NAME;
    const parts = { frontL: leg(-0.09, -0.18), frontR: leg(0.09, -0.18), backL: leg(-0.09, 0.18), backR: leg(0.09, 0.18) };
    const trunk = solid(new CapsuleGeometry(0.125, 0.36, 6, 12).rotateX(Math.PI / 2), FUR, 0, 0.47);
    head.position.set(0, 0.56, -0.3);   // pivot : le cou
    head.add(solid(new SphereGeometry(0.1, 14, 10), FUR, 0, 0.04, -0.03), solid(new SphereGeometry(0.06, 10, 8), CREAM, 0, 0.01, -0.11), solid(new SphereGeometry(0.02, 8, 6), NOSE, 0, 0.03, -0.165),
        solid(new SphereGeometry(0.015, 8, 6), NOSE, -0.04, 0.08, -0.115), solid(new SphereGeometry(0.015, 8, 6), NOSE, 0.04, 0.08, -0.115),
        solid(new CapsuleGeometry(0.03, 0.07, 4, 8), EARS, -0.09, 0.05, 0.0), solid(new CapsuleGeometry(0.03, 0.07, 4, 8), EARS, 0.09, 0.05, 0.0));
    const chest = solid(new SphereGeometry(0.1, 12, 8).scale(1, 1.1, 0.7), CREAM, 0, 0.45, -0.2);
    const collar = solid(new TorusGeometry(0.075, 0.018, 6, 16).rotateX(Math.PI / 2 - 0.5), COLLAR, 0, 0.53, -0.26);
    collar.add(solid(new SphereGeometry(0.018, 8, 6), TAG, 0, -0.06, -0.06));   // la médaille, sous le cou
    tail.position.set(0, 0.5, 0.32);
    const wag = new Group();
    wag.add(solid(new CapsuleGeometry(0.025, 0.2, 4, 8), FUR, 0, 0.1), solid(new SphereGeometry(0.03, 8, 6), CREAM, 0, 0.22));
    tail.add(wag);
    tail.rotation.x = -0.6;   // la queue se lève vers l'arrière
    body.add(trunk, chest, collar, head, tail, parts.frontL, parts.frontR, parts.backL, parts.backR);
    root.add(body);
    return {
        root, parts: { ...parts, head, tail, body },
        pose(phase, speedMs, _gradePct, gesture = { kind: null, e: 0 }, now = 0) {
            const t = trot(phase, speedMs);
            for (const k of ["frontL", "frontR", "backL", "backR"])
                parts[k].rotation.x = t[k];
            if (gesture.kind === "salut")
                parts.frontR.rotation.x = t.frontR * (1 - gesture.e) + 1.3 * gesture.e;   // une patte levée pour dire bonjour
            body.position.y = t.bob;
            body.rotation.x = gesture.kind === "invite" ? -0.3 * gesture.e : 0;   // s'incline pour jouer : l'avant bas, l'arrière haut
            head.rotation.y = Math.max(-HEAD_BACK, headYaw(gesture, now)) * 0.8;
            tail.rotation.y = Math.sin(now * WAG_RATE) * (0.3 + 0.5 * gesture.e);
            return t;
        },
    };
}
