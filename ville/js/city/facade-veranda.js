// La varangue créole (APP-008, recette `batiments.varangue`) : devant le mur de la porte d'une maison basse, un auvent de tôle
// en légère pente porté par des poteaux fins, bordé d'une frise de lambrequins (dents) qui pend sous son bord. Des triangles
// ajoutés au maillage des bâtiments, payés sur leur plafond : ce qui ne tient plus n'est pas dessiné.
import { addQuad, addTriangle } from "./soup.js";
import { at, paint, panel, spend } from "./facade-parts.js";
/** Profondeur de la varangue, hauteur de son bord, entraxe des poteaux, pas et longueur des lambrequins. */
export const VERANDA_DEPTH_M = 1.9;
export const VERANDA_EDGE_M = 2.5;
export const POST_STEP_M = 2.6;
export const FRIEZE_STEP_M = 0.32;
export const FRIEZE_DROP_M = 0.22;
const POST_M = 0.12;
/** La varangue le long du mur `w` : toit (dessus et dessous), poteaux (face et côté), puis la frise tant qu'il reste du plafond. */
export function addVeranda(d, w) {
    const edge = Math.min(VERANDA_EDGE_M, d.plan.floorM - 0.2);
    const top = edge + 0.35;
    if (w.length < 2 || !spend(d, 4))
        return;
    const { accent, trim } = d.plan.palette;
    const [w0, w1, o0, o1] = [at(w, 0, top, 0), at(w, w.length, top, 0), at(w, w.length, edge, VERANDA_DEPTH_M), at(w, 0, edge, VERANDA_DEPTH_M)];
    const slope = [w.nx * 0.18, 0.98, w.nz * 0.18];
    addQuad(d.soup, w0, w1, o0, o1, paint(d, accent, top), slope);
    addQuad(d.soup, o1, o0, w1, w0, paint(d, accent, edge).multiplyScalar(0.8), [-slope[0], -slope[1], -slope[2]]);
    const posts = Math.max(2, Math.round(w.length / POST_STEP_M) + 1);
    for (let k = 0; k < posts; k++) {
        const a = 0.15 + ((w.length - 0.3) * k) / (posts - 1);
        if (!spend(d, 4))
            return;
        panel(d, w, [a - POST_M / 2, a + POST_M / 2], [0, edge], VERANDA_DEPTH_M - 0.1, trim);
        const side = [w.ux, 0, w.uz];
        addQuad(d.soup, at(w, a + POST_M / 2, 0, VERANDA_DEPTH_M - 0.1), at(w, a + POST_M / 2, 0, VERANDA_DEPTH_M - 0.1 - POST_M), at(w, a + POST_M / 2, edge, VERANDA_DEPTH_M - 0.1 - POST_M), at(w, a + POST_M / 2, edge, VERANDA_DEPTH_M - 0.1), paint(d, trim, edge / 2), side);
    }
    const lace = paint(d, trim, edge);
    for (let a = 0; a + FRIEZE_STEP_M <= w.length && spend(d, 1); a += FRIEZE_STEP_M)
        addTriangle(d.soup, at(w, a, edge, VERANDA_DEPTH_M + 0.02), at(w, a + FRIEZE_STEP_M, edge, VERANDA_DEPTH_M + 0.02), at(w, a + FRIEZE_STEP_M / 2, edge - FRIEZE_DROP_M, VERANDA_DEPTH_M + 0.02), lace, [w.nx, 0, w.nz]);
}
