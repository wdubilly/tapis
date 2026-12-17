// Les deux-roues faits par code : une moto et son pilote casqué (le modèle du pack roulait sans personne dessus). Même forme
// qu'un modèle du pack (géométrie à couleurs par sommet), tournée vers +z, posée au sol ; la taille réelle vient du gabarit.
import { BoxGeometry, CylinderGeometry, DodecahedronGeometry } from "three";
import { colored } from "./furniture.js";
const TYRE = 0x1c1e21;
const METAL = 0x9aa0a6;
const SEAT = 0x26282c;
const VISOR = 0x1d2733;
const LIGHT = 0xfff0c2;
const SKIN_LEGS = 0x2f3640;   // pantalon
const box = (w, h, d, hex, x, y, z) => colored(new BoxGeometry(w, h, d), hex, x, y, z);
const wheel = (z) => colored(new CylinderGeometry(0.3, 0.3, 0.12, 12).rotateZ(Math.PI / 2), TYRE, 0, 0.3, z);
/** Une moto de teinte `paint`, son pilote en blouson `jacket` et casque `helmet`. */
export function moto(paint, jacket, helmet) {
    return () => [
        wheel(0.7), wheel(-0.7),
        box(0.3, 0.3, 1.0, paint, 0, 0.6, 0),   // cadre et moteur
        box(0.4, 0.25, 0.45, paint, 0, 0.88, 0.25),   // réservoir
        box(0.32, 0.1, 0.6, SEAT, 0, 0.85, -0.3),   // selle
        box(0.08, 0.6, 0.08, METAL, 0, 0.6, 0.66),   // fourche
        box(0.7, 0.05, 0.05, METAL, 0, 1.08, 0.5),   // guidon
        box(0.16, 0.14, 0.06, LIGHT, 0, 0.92, 0.74),   // phare
        // le pilote, assis, les mains au guidon
        ...[-0.16, 0.16].map((x) => box(0.14, 0.14, 0.5, SKIN_LEGS, x, 0.98, -0.1)),   // cuisses
        ...[-0.2, 0.2].map((x) => box(0.13, 0.5, 0.13, SKIN_LEGS, x, 0.68, 0.16)),   // jambes
        box(0.42, 0.6, 0.28, jacket, 0, 1.32, -0.25),   // buste
        ...[-0.25, 0.25].map((x) => box(0.1, 0.1, 0.62, jacket, x, 1.3, 0.12)),   // bras
        colored(new DodecahedronGeometry(0.17, 0), helmet, 0, 1.8, -0.18),   // casque
        box(0.24, 0.08, 0.06, VISOR, 0, 1.8, -0.02),   // visière
    ];
}
/** Trois deux-roues : rouge, bleu et noir, chacun avec son pilote. */
export const MOTOS = {
    "moto-rouge": moto(0xb3261e, 0x2b2b2b, 0xf2f2f2),
    "moto-bleue": moto(0x1f5fa8, 0x6b4a2e, 0x2b2b2b),
    "moto-noire": moto(0x222428, 0x3d5e8c, 0xd9a323),
};
