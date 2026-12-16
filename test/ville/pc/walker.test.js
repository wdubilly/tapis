import { describe, expect, it } from "../../helpers/vitest.js";
import { Box3 } from "three";
import { WALKER_NAME, buildWalker } from "../../../ville/js/pc/walker.js";
describe("personnage", () => {
    it("un adulte debout en (0, 0, 0), de taille humaine, qui projette une ombre", () => {
        const w = buildWalker();
        expect(w.root.name).toBe(WALKER_NAME);
        const box = new Box3().setFromObject(w.root);
        expect(box.min.y).toBeGreaterThan(-0.05); expect(box.min.y).toBeLessThan(0.05);
        expect(box.max.y).toBeGreaterThan(1.6); expect(box.max.y).toBeLessThan(1.9);
        let casting = 0; w.root.traverse((o) => { if (o.castShadow) casting++; });
        expect(casting).toBeGreaterThanOrEqual(20);
    });
    it("pose : jambes et bras pivotent à contre-temps, le buste se penche et rebondit", () => {
        const w = buildWalker();
        const s = w.pose(0.25, 1.4, 5);
        expect(w.parts.legL.rotation.x).toBeCloseTo(s.legL); expect(w.parts.legR.rotation.x).toBeCloseTo(-s.legL);
        expect(w.parts.armL.rotation.x).toBeCloseTo(s.armL); expect(w.parts.armR.rotation.x).toBeCloseTo(-s.armL);
        expect(w.parts.body.rotation.x).toBeCloseTo(-s.lean); expect(w.parts.body.position.y).toBeCloseTo(s.bob);
        expect(w.parts.kneeL.rotation.x).toBeCloseTo(-s.kneeL); expect(w.parts.elbowL.rotation.x).toBeCloseTo(s.elbowL);
        w.pose(0.25, 0, 0); expect(w.parts.legL.rotation.x).toBe(0); expect(w.parts.body.rotation.x).toBeCloseTo(0);
    });
    it("geste : la tête se tourne vers toi, le buste suit un peu ; « invite » lève le bras droit devant, « salut » sur le côté", () => {
        const w = buildWalker();
        w.pose(0.25, 1.4, 0, { kind: "regard", e: 1 }, 0);
        expect(w.parts.head.rotation.y).toBeCloseTo(-2); expect(w.parts.body.rotation.y).toBeCloseTo(-0.4);
        const calm = w.parts.armR.rotation.x; w.pose(0.25, 1.4, 0, { kind: "invite", e: 1 }, 0);
        expect(w.parts.armR.rotation.x).toBeCloseTo(1.9); expect(w.parts.armR.rotation.x).not.toBeCloseTo(calm);
        w.pose(0.25, 1.4, 0, { kind: "salut", e: 1 }, 0); expect(w.parts.armR.rotation.z).toBeCloseTo(2.6);
        w.pose(0.25, 1.4, 0); expect(w.parts.armR.rotation.z).toBe(0); expect(Math.abs(w.parts.head.rotation.y)).toBeLessThan(0.01);
    });
    it("avec une texture de nom : une étiquette sur la face arrière du sac, tournée vers l'arrière (+z)", () => {
        const label = { isTexture: true }, w = buildWalker(label);
        let tag; w.root.traverse((o) => { if (o.material?.map === label) tag = o; });
        expect(tag).toBeDefined(); expect(tag.material.transparent).toBe(true);
        const pack = tag.parent, front = pack.position.z + tag.position.z;
        expect(front).toBeGreaterThan(pack.position.z + 0.065);
        let withoutTag = 0; buildWalker().root.traverse((o) => { if (o.material?.map) withoutTag++; });
        expect(withoutTag).toBe(0);
    });
});
