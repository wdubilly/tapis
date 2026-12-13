import { describe, expect, it } from "../../helpers/vitest.js";
import { KERB_SET_BACK_M, facingYaw, toKerb } from "../../../ville/js/city/kerb-props.js";
import { widthOf } from "../../../ville/js/city/roads.js";
// Une voie vers le nord (z décroissant) le long de x = 0 : sa droite est l'est (x > 0).
const north = (extra = {}) => ({ highway: "primary", points: [{ x: 0, z: 0 }, { x: 0, z: -100 }], ...extra });
const droite = { conduite: "droite", chaussee: ["primary"] };
const gauche = { conduite: "gauche", chaussee: ["primary"] };
const sign = (x, z = -50) => ({ kind: "sign", source: "osm", at: { x, z } });
const edge = widthOf("primary") / 2 + KERB_SET_BACK_M;
/** La direction vers laquelle regarde la face (−X du modèle) après rotation. */
const faces = (yaw) => ({ x: Math.round(-Math.cos(yaw)) || 0, z: Math.round(Math.sin(yaw)) || 0 });
describe("feux et panneaux au bord de la chaussée", () => {
    it("APP-009: la face du modèle regarde les voitures qui arrivent", () => {
        expect(faces(facingYaw({ x: 0, z: -1 }))).toEqual({ x: 0, z: 1 });
        expect(faces(facingYaw({ x: 1, z: 0 }))).toEqual({ x: -1, z: 0 });
    });
    it("APP-009: noté sur l'axe, le panneau va au bord du côté de conduite, face aux voitures de la file voisine", () => {
        const right = toKerb(sign(0), [north()], droite);
        expect(right.at.x).toBeCloseTo(edge);
        // À droite d'une voie vers le nord, on roule vers le nord : la face regarde le sud, d'où elles viennent.
        expect(faces(right.yaw)).toEqual({ x: 0, z: 1 });
        const left = toKerb(sign(0), [north()], gauche);
        expect(left.at.x).toBeCloseTo(-edge);
        expect(faces(left.yaw)).toEqual({ x: 0, z: 1 });
    });
    it("APP-009: noté d'un côté, il y reste ; déjà sur le trottoir, il ne bouge pas mais se tourne", () => {
        const west = toKerb(sign(-1), [north()], droite);
        expect(west.at.x).toBeCloseTo(-edge);
        // À gauche, en roulant à droite, la file voisine descend vers le sud : la face regarde le nord.
        expect(faces(west.yaw)).toEqual({ x: 0, z: -1 });
        const kerb = toKerb(sign(6.5), [north()], droite);
        expect(kerb.at).toEqual({ x: 6.5, z: -50 });
        expect(faces(kerb.yaw)).toEqual({ x: 0, z: 1 });
    });
    it("APP-009: sur un sens unique, la face regarde toujours d'où viennent les voitures", () => {
        expect(faces(toKerb(sign(-1), [north({ oneway: "forward" })], droite).yaw)).toEqual({ x: 0, z: 1 });
        expect(faces(toKerb(sign(1), [north({ oneway: "backward" })], droite).yaw)).toEqual({ x: 0, z: -1 });
    });
    it("APP-009: un feu suit la même règle ; un banc, un objet loin des voies ou un tronçon nul restent tels quels", () => {
        expect(toKerb({ ...sign(0), kind: "signal" }, [north()], droite).at.x).toBeCloseTo(edge);
        const bench = { ...sign(0), kind: "bench" };
        expect(toKerb(bench, [north()], droite)).toBe(bench);
        const far = sign(30);
        expect(toKerb(far, [north()], droite)).toBe(far);
        const dot = { highway: "primary", points: [{ x: 1, z: -50 }, { x: 1, z: -50 }] };
        const near = sign(0);
        expect(toKerb(near, [dot], droite)).toBe(near);
    });
});
