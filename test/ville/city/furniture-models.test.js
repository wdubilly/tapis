import { describe, expect, it } from "../../helpers/vitest.js";
import { MODEL_KINDS, modelGeometry, modelParts } from "../../../ville/js/city/furniture-models.js";
import { furnitureParts } from "../../../ville/js/city/furniture.js";
import { signModel } from "../../../ville/js/city/souq-data.js";
describe("mobilier tiré de modèles", () => {
    it("APP-009: banc, poubelle, lampadaire et panneau des packs, posés au sol, colorés par sommet, à facettes", () => {
        expect(MODEL_KINDS).toEqual(["bench", "bin", "lamp", "sign", "sign-stop", "sign-warning", "signal", "fence", "planter", "cypres-1", "cypres-2"]);
        for (const kind of MODEL_KINDS) {
            const [g] = modelParts(kind);
            g.computeBoundingBox();
            expect(g.boundingBox.min.y).toBeCloseTo(0);
            expect(g.getAttribute("color").count).toBe(g.getAttribute("position").count);
            expect(g.getAttribute("normal").count).toBe(g.getAttribute("position").count);
        }
        // Le bras du lampadaire se tend vers +Z (la chaussée), le mât au pied de l'origine.
        const [lamp] = modelParts("lamp");
        lamp.computeBoundingBox();
        expect(lamp.boundingBox.max.z).toBeGreaterThan(1);
        expect(lamp.boundingBox.min.z).toBeGreaterThan(-0.3);
    });
    it("APP-009: chaque mobilier a sa copie : tourner l'un ne touche pas les autres", () => {
        const [a] = modelParts("bench");
        a.rotateY(1);
        const [b] = modelParts("bench");
        expect(b.getAttribute("position").array).not.toEqual(a.getAttribute("position").array);
    });
    it("les couleurs du fichier (sRGB) passent dans l'espace linéaire de three.js", () => {
        const g = modelGeometry({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], colors: [0.5, 0.5, 0.5, 1, 1, 1, 0, 0, 0] });
        const c = g.getAttribute("color");
        expect(c.getX(0)).toBeCloseTo(0.214, 2);
        expect(c.getX(1)).toBeCloseTo(1);
        expect(c.getX(2)).toBe(0);
    });
    it("APP-009: un panneau dessine son modèle propre (stop, danger), sinon la plaque de rue ; un feu a le sien", () => {
        const count = (prop) => furnitureParts({ at: { x: 0, z: 0 }, source: "osm", ...prop }, 0)[0].getAttribute("position").count;
        expect(count({ kind: "sign", model: "sign-stop" })).not.toBe(count({ kind: "sign" }));
        expect(count({ kind: "signal" })).toBeGreaterThan(0);
        expect(signModel("stop")).toEqual({ model: "sign-stop" });
        expect(signModel("danger")).toEqual({ model: "sign-warning" });
        expect(signModel("autre")).toEqual({});
        expect(signModel(undefined)).toEqual({});
    });
});

