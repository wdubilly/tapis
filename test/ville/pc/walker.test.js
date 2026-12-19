import { describe, expect, it } from "../../helpers/vitest.js";
import { Box3 } from "three";
import { MOUTH, SHADES, SOLE, STYLES, WALKER_NAME, buildWalker } from "../../../ville/js/pc/walker.js";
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
    it("avec une texture de nom : une seule étiquette, sur la face arrière du sac (vers +z), rien au-dessus de la tête", () => {
        const label = { isTexture: true }, w = buildWalker(label);
        const tags = []; w.root.traverse((o) => { if (o.material?.map === label) tags.push(o); });
        expect(tags).toHaveLength(1);
        const plate = tags[0];
        expect(plate.isMesh).toBe(true); expect(plate.material.transparent).toBe(true); expect(plate.position.z).toBeGreaterThan(0.065);
        let without = 0; buildWalker().root.traverse((o) => { if (o.material?.map) without++; });
        expect(without).toBe(0);
    });
    it("Ley : mêmes proportions humaines, autres couleurs, coupe afro qui suit la tête et dépasse la tête de drwil ; drwil a la barbe", () => {
        const ley = buildWalker(undefined, "ley"), drwil = buildWalker(undefined, "drwil");
        const box = new Box3().setFromObject(ley.root), top = (w) => new Box3().setFromObject(w.parts.head).max.y;
        expect(box.max.y).toBeGreaterThan(1.6); expect(box.max.y).toBeLessThan(1.95);   // la coupe afro comprise
        const hairTop = (w, kind) => Math.max(...w.parts.head.children.filter((m) => m.geometry?.type === "SphereGeometry" && m.material.color.getHex() === STYLES[kind].hair).map((m) => new Box3().setFromObject(m).max.y));   // la coiffure seule, sans le chapeau de drwil
        expect(hairTop(ley, "ley")).toBeGreaterThan(hairTop(drwil, "drwil") + 0.03);
        const hairBack = (w, kind) => Math.max(...w.parts.head.children.filter((m) => m.geometry?.type === "SphereGeometry" && m.material.color.getHex() === STYLES[kind].hair).map((m) => new Box3().setFromObject(m).max.z));
        expect(hairBack(ley, "ley")).toBeGreaterThan(hairBack(drwil, "drwil"));   // le volume, vers l'arrière
        const colours = (o) => { const c = []; o.traverse((m) => { if (m.isMesh) c.push(m.material.color.getHex()); }); return c; };
        expect(colours(drwil.parts.head)).toContain(STYLES.drwil.beard); expect(STYLES.ley.beard).toBe(null);
        expect([STYLES.drwil.cut, STYLES.ley.cut]).toEqual(["court", "afro"]);
        expect(STYLES.ley.shirt).not.toBe(STYLES.drwil.shirt); expect(STYLES.ley.shoulder).toBeLessThan(STYLES.drwil.shoulder);
        ley.pose(0.25, 1.4, 0, { kind: "regard", e: 1 }, 0); expect(ley.parts.head.rotation.y).toBeCloseTo(-2);
    });
    it("v2 : veste à col et fermeture, sac à rabat et bretelles, chaussures de randonnée à semelle, oreilles, sourcils et bouche", () => {
        for (const kind of ["drwil", "ley"]) {
            const st = STYLES[kind], w = buildWalker(undefined, kind), seen = new Map();
            w.root.traverse((m) => { if (m.isMesh) seen.set(m.material.color.getHex(), (seen.get(m.material.color.getHex()) ?? 0) + 1); });
            expect(seen.get(st.collar)).toBe(1); expect(seen.get(st.strap)).toBe(6);   // fermeture, rabat, deux bretelles en deux pièces
            expect(seen.get(SOLE)).toBe(2); expect(seen.get(st.shoes)).toBe(2); expect(seen.get(MOUTH)).toBe(1);
            expect(seen.get(st.skin)).toBe(7);   // tête, nez, deux oreilles, cou, deux mains
        }
        const shades = []; buildWalker(undefined, "drwil").parts.head.traverse((m) => { if (m.isMesh && m.material.color.getHex() === SHADES) shades.push(m); });
        expect(shades).toHaveLength(5);   // deux verres, deux branches, le pont ; Ley n'en porte pas
        expect(STYLES.ley.glasses).toBe(false);
        expect(STYLES.drwil.shirt).toBe(0x2f6fba);   // le pull bleu de toujours, préféré à la veste verte de la v2
    });
    it("mon avatar : sa propre silhouette ; rasé, plus de cheveux ; cheveux longs, une queue de cheval", () => {
        const count = (w, color) => { let n = 0; w.root.traverse((o) => { if (o.isMesh && o.material.color?.getHex() === color) n++; }); return n; };
        const mine = { ...STYLES.drwil, hair: 0x123456, shirt: 0x654321, cut: "chauve" };
        expect(count(buildWalker(undefined, "drwil", mine), 0x654321)).toBeGreaterThan(0);
        const bald = count(buildWalker(undefined, "drwil", mine), 0x123456), long = count(buildWalker(undefined, "drwil", { ...mine, cut: "long" }), 0x123456);
        expect(long).toBe(bald + 2);   // la calotte et la queue s'ajoutent aux deux sourcils
        expect(buildWalker(undefined, "avatar").root.name).toBe(WALKER_NAME);   // pas encore fait : drwil
    });
});
