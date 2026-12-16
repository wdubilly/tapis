import { describe, expect, it } from "../../helpers/vitest.js";
import { AIM_M, BACK_M, RIGS, FULL_MS, STILL_MS, STRIDE_M, UP_M, advance, followRig, smoothSpeed, swing } from "../../../ville/js/pc/gait.js";
describe("marche du personnage", () => {
    it("la vitesse tirée de la distance se lisse, sans reculer ni diviser par zéro", () => {
        expect(smoothSpeed(0, 1.4, 1)).toBeCloseTo(1.4);
        expect(smoothSpeed(0, 0.14, 0.1)).toBeCloseTo(1.4 / 3);
        expect(smoothSpeed(1, -5, 0.1)).toBeLessThan(1);
        expect(smoothSpeed(1.2, 3, 0)).toBe(1.2);
    });
    it("la phase avance d'un tour par foulée de deux pas, et revient à zéro", () => {
        expect(advance(0, 2 * STRIDE_M, 1)).toBeCloseTo(0);
        expect(advance(0, STRIDE_M, 1)).toBeCloseTo(0.5);
        expect(advance(0.9, STRIDE_M, 0.4)).toBeCloseTo(0.1);
        expect(advance(0.3, 0, 5)).toBe(0.3);
    });
    it("à l'arrêt le personnage se tient droit ; à la marche, bras et jambes vont à contre-temps", () => {
        const still = swing(0.25, STILL_MS);
        expect(still.legL).toBe(0); expect(still.armR).toBe(0); expect(still.bob).toBe(0); expect(still.lean).toBe(0);
        const walk = swing(0.25, FULL_MS);
        expect(walk.legL).toBeGreaterThan(0.3); expect(walk.legR).toBeCloseTo(-walk.legL);
        expect(walk.armL).toBeCloseTo(-walk.legL * (0.5 / 0.55)); expect(walk.bob).toBeGreaterThan(0);
        expect(swing(0, FULL_MS).legL).toBeCloseTo(0);
    });
    it("l'amplitude croît avec la vitesse mais reste bornée ; la pente penche le buste, dans la limite", () => {
        expect(Math.abs(swing(0.25, 0.7).legL)).toBeLessThan(Math.abs(swing(0.25, 1.4).legL));
        expect(Math.abs(swing(0.25, 9).legL)).toBeLessThan(0.55 * 1.7);
        expect(swing(0.25, 1.4, 10).lean).toBeGreaterThan(swing(0.25, 1.4, 0).lean);
        expect(swing(0.25, 1.4, 99).lean).toBeCloseTo(0.03 + 0.25);
        expect(swing(0.25, 1.4, -5).lean).toBeCloseTo(0.03);
    });
    it("les genoux plient quand la jambe passe vers l'avant, les coudes un peu bras en avant ; tout est droit à l'arrêt", () => {
        const a = swing(0, FULL_MS), b = swing(0.5, FULL_MS);
        expect(a.kneeL).toBeGreaterThan(0.5); expect(a.kneeR).toBe(0); expect(b.kneeR).toBeGreaterThan(0.5); expect(b.kneeL).toBe(0);
        const c = swing(0.25, FULL_MS); expect(c.elbowR).toBeGreaterThan(0.5); expect(c.elbowL).toBeCloseTo(0.2);
        const d = swing(0.75, FULL_MS); expect(d.elbowL).toBeGreaterThan(0.5); expect(d.elbowR).toBeCloseTo(0.2);
        expect(swing(0.25, 0).kneeL).toBe(0);
    });
    it("la caméra est derrière le personnage, au-dessus, et tourne autour de lui avec le regard", () => {
        const r = followRig(0);
        expect(r.x).toBeCloseTo(0); expect(r.z).toBe(BACK_M); expect(r.y).toBe(UP_M); expect(r.pitchRad).toBeCloseTo(-Math.atan2(UP_M - AIM_M, BACK_M));
        const dog = followRig(0, "chien"); expect(dog.z).toBe(RIGS.chien.back); expect(dog.y).toBe(RIGS.chien.up); expect(dog.pitchRad).toBeCloseTo(-Math.atan2(RIGS.chien.up - RIGS.chien.aim, RIGS.chien.back));
        const side = followRig(Math.PI / 2);
        expect(side.x).toBeCloseTo(BACK_M); expect(side.z).toBeCloseTo(0);
    });
});
