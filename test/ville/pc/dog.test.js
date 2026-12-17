import { describe, expect, it } from "../../helpers/vitest.js";
import { Box3 } from "three";
import { COLLAR, CREAM, DOG_NAME, FUR, TAG, TROT_SWING, buildDog, trot } from "../../../ville/js/pc/dog.js";
describe("chien", () => {
    it("trot : pattes en diagonale (avant gauche avec arrière droite), à l'arrêt tout est droit", () => {
        const t = trot(0.25, 1.4);
        expect(t.frontL).toBeCloseTo(TROT_SWING); expect(t.backR).toBeCloseTo(t.frontL); expect(t.frontR).toBeCloseTo(-t.frontL); expect(t.backL).toBeCloseTo(-t.frontL); expect(t.bob).toBeGreaterThan(0);
        const still = trot(0.25, 0); expect(still.frontL).toBe(0); expect(still.bob).toBe(0);
        expect(Math.abs(trot(0.25, 0.7).frontL)).toBeLessThan(TROT_SWING);
    });
    it("un chien de la taille d'un grand chien, debout, qui projette une ombre", () => {
        const d = buildDog(), box = new Box3().setFromObject(d.root);
        expect(d.root.name).toBe(DOG_NAME);
        expect(box.min.y).toBeGreaterThan(-0.05); expect(box.min.y).toBeLessThan(0.05); expect(box.max.y).toBeGreaterThan(0.5); expect(box.max.y).toBeLessThan(0.8);
        let casting = 0; d.root.traverse((o) => { if (o.castShadow) casting++; });
        expect(casting).toBeGreaterThanOrEqual(15);
    });
    it("pose : le trot, la queue qui remue plus fort en geste, le regard par-dessus l'épaule", () => {
        const d = buildDog(), t = d.pose(0.25, 1.4, 0, { kind: null, e: 0 }, 0.05);
        expect(d.parts.frontL.rotation.x).toBeCloseTo(t.frontL); expect(d.parts.backL.rotation.x).toBeCloseTo(t.backL); expect(d.parts.body.position.y).toBeCloseTo(t.bob);
        const calm = Math.abs(d.parts.tail.rotation.y); d.pose(0.25, 1.4, 0, { kind: "regard", e: 1 }, 0.05);
        expect(Math.abs(d.parts.tail.rotation.y)).toBeGreaterThan(calm); expect(d.parts.head.rotation.y).toBeCloseTo(-1.6);
        d.pose(0.25, 1.4, 0);   // sans geste ni instant : valeurs par défaut
        expect(d.parts.body.rotation.x).toBe(0);
    });
    it("« invite » : il s'incline pour jouer ; « salut » : une patte avant se lève", () => {
        const d = buildDog(); d.pose(0.25, 0, 0, { kind: "invite", e: 1 }, 0);
        expect(d.parts.body.rotation.x).toBeCloseTo(-0.3);
        d.pose(0.25, 0, 0, { kind: "salut", e: 1 }, 0); expect(d.parts.frontR.rotation.x).toBeCloseTo(1.3); expect(d.parts.body.rotation.x).toBe(0);
    });
    it("v2 : pelage roux, poitrail, museau et bout de queue crème, collier à médaille qui suit le corps", () => {
        const d = buildDog(), seen = new Map();
        d.root.traverse((m) => { if (m.isMesh) seen.set(m.material.color.getHex(), (seen.get(m.material.color.getHex()) ?? 0) + 1); });
        expect(seen.get(CREAM)).toBe(3); expect(seen.get(COLLAR)).toBe(1); expect(seen.get(TAG)).toBe(1); expect(seen.get(FUR)).toBeGreaterThan(5);
        let tip = null; d.parts.tail.traverse((m) => { if (m.isMesh && m.material.color.getHex() === CREAM) tip = m; });
        expect(tip).not.toBe(null);   // le bout de la queue remue avec elle
    });
});
