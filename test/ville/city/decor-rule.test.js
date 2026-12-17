import { describe, expect, it } from "../../helpers/vitest.js";
import { DECOR_OFFSET_M, MAX_DECOR, buildDecor, decorSpots, pickWeighted } from "../../../ville/js/city/decor-rule.js";
import { PEDESTRIAN_WAYS } from "../../../ville/js/city/roads.js";
const line = (length, z = 0) => [{ x: 0, z }, { x: length, z }];
const souqOf = (extra) => ({ route: { points: line(400) }, roads: [], buildings: [], props: [], ...extra });
const BEACH = { objets: [{ nom: "parasol", poids: 3 }, { nom: "rocher", poids: 1 }], densite: 1 };
describe("décor du parcours", () => {
    it("APP-009: les objets de la région, de part et d'autre du chemin, en retrait de son trottoir, toujours les mêmes", () => {
        const spots = decorSpots(souqOf({}), BEACH);
        expect(spots.length).toBeGreaterThan(10);
        expect(spots.every((s) => Math.abs(s.z) >= DECOR_OFFSET_M)).toBe(true);
        expect(new Set(spots.map((s) => Math.sign(s.z))).size).toBe(2);
        expect(new Set(spots.map((s) => s.kind))).toEqual(new Set(["parasol", "rocher"]));
        expect(decorSpots(souqOf({}), BEACH)).toEqual(spots);
        expect(decorSpots(souqOf({}), { ...BEACH, densite: 0 })).toEqual([]);
        expect(decorSpots(souqOf({}), { objets: [], densite: 1 })).toEqual([]);
    });
    it("APP-009: rien sur une chaussée, dans un bâtiment, contre un objet ni sur le chemin ; les voies piétonnes restent au décor", () => {
        const free = decorSpots(souqOf({}), BEACH).length;
        const road = { highway: "primary", points: line(400, 4) };
        const pedestrian = { highway: "pedestrian", points: line(400, 4) };
        const block = { footprint: [{ x: 0, z: -2 }, { x: 400, z: -2 }, { x: 400, z: -30 }, { x: 0, z: -30 }] };
        expect(PEDESTRIAN_WAYS.has("pedestrian")).toBe(true);
        expect(decorSpots(souqOf({ roads: [road] }), BEACH).every((s) => s.z < 0)).toBe(true);
        expect(decorSpots(souqOf({ roads: [pedestrian] }), BEACH)).toHaveLength(free);
        expect(decorSpots(souqOf({ buildings: [block] }), BEACH).every((s) => s.z > 0)).toBe(true);
        const props = Array.from({ length: 400 }, (_, x) => ({ at: { x, z: 3 } }));
        expect(decorSpots(souqOf({ props }), BEACH).every((s) => s.z < 0)).toBe(true);
        // Un aller-retour à 3 m : chaque côté tombe sur l'autre brin du chemin, sauf au large.
        const back = { points: [{ x: 0, z: 0 }, { x: 400, z: 0 }, { x: 400, z: 3 }, { x: 0, z: 3 }] };
        expect(decorSpots(souqOf({ route: back }), BEACH).every((s) => s.z < -1 || s.z > 4)).toBe(true);
    });
    it("APP-009: au plus MAX_DECOR objets ; un point répété ne pose rien ; le maillage compte chaque objet", () => {
        const long = { points: [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 6000, z: 0 }] };
        expect(decorSpots(souqOf({ route: long }), { ...BEACH, densite: 3 })).toHaveLength(MAX_DECOR);
        const mesh = buildDecor(souqOf({}), BEACH);
        expect(mesh.name).toBe("decor");
        const counts = mesh.userData["counts"];
        expect(counts.parasol + counts.rocher).toBe(decorSpots(souqOf({}), BEACH).length);
        expect(mesh.geometry.getAttribute("position").count).toBeGreaterThan(0);
        expect(buildDecor(souqOf({}), { objets: [], densite: 0 }).userData["counts"]).toEqual({});
    });
    it("APP-009: le tirage suit les poids, le dernier objet au bout de l'intervalle", () => {
        const objets = [{ nom: "a", poids: 1 }, { nom: "b", poids: 3 }];
        expect([pickWeighted(objets, 0), pickWeighted(objets, 0.2), pickWeighted(objets, 0.5), pickWeighted(objets, 1)]).toEqual(["a", "a", "b", "b"]);
    });
});
