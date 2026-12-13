import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { CONTACT_SHADOWS_NAME, SHADOW_CORE, SHADOW_FULL, SHADOW_LIFT_M, SHADOW_RADIUS_M, buildContactShadows, shadowAlpha, shadowDisc } from "../../../ville/js/city/contact-shadows.js";
import { KERB_LIFT_M } from "../../../ville/js/city/walkways.js";
describe("ombres de contact", () => {
    it("APP-003: un cœur sombre qui s'efface jusqu'au bord, noir et sans autre teinte", () => {
        expect(shadowAlpha(0)).toBe(SHADOW_CORE);
        expect(shadowAlpha(SHADOW_FULL)).toBeCloseTo(SHADOW_CORE);
        expect(shadowAlpha((1 + SHADOW_FULL) / 2)).toBeCloseTo(SHADOW_CORE / 2);
        expect(shadowAlpha(1)).toBe(0);
        const colors = shadowDisc().getAttribute("color");
        expect(colors.itemSize).toBe(4);
        expect(Math.max(...Array.from({ length: colors.count }, (_, i) => colors.getX(i)))).toBe(0);
    });
    it("APP-003: une tache par arbre et par lampadaire, à sa taille, posée au-dessus du trottoir en relief", () => {
        const mesh = buildContactShadows([{ at: { x: 5, z: -3 }, kind: "tree" }, { at: { x: 0, z: 0 }, kind: "lamp" }]);
        expect(mesh.name).toBe(CONTACT_SHADOWS_NAME);
        expect(mesh.count).toBe(2);
        const m = new Matrix4();
        mesh.getMatrixAt(0, m);
        const [at, scale] = [new Vector3().setFromMatrixPosition(m), new Vector3().setFromMatrixScale(m)];
        expect(at.toArray()).toEqual([5, Math.fround(SHADOW_LIFT_M), -3]);
        expect(scale.x).toBeCloseTo(SHADOW_RADIUS_M.tree);
        expect(SHADOW_LIFT_M).toBeGreaterThan(KERB_LIFT_M);
        expect(buildContactShadows([]).count).toBe(0);
    });
});
