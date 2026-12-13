import { describe, expect, it } from "../../helpers/vitest.js";
import { MAX_BUSHES, MAX_PLANTERS, PLANTER_SPACING_M, buildPlanters, bushSpots, planterSpots } from "../../../ville/js/city/planters.js";
import { distanceToLine } from "../../../ville/js/city/tree-instances.js";
import { nearBuilding, footprintOf } from "../../../ville/js/city/lamp-rule.js";
import { createPath } from "../../../ville/js/route/path.js";

// une rue droite de 400 m (nord-sud), le parcours sur une rue parallèle, un bâtiment au bord de la rue, un jardin carré
const route = createPath([{ x: 30, z: 0 }, { x: 30, z: -400 }]);
const street = { highway: "residential", id: 7, points: [{ x: 0, z: 0 }, { x: 0, z: -200 }, { x: 0, z: -200 }, { x: 0, z: -400 }] };
const walk = { highway: "pedestrian", id: 8, points: [{ x: 30, z: 0 }, { x: 30, z: -400 }] };
const path = { highway: "footway", footway: "sidewalk", id: 9, points: [{ x: -10, z: 0 }, { x: -10, z: -400 }] };
const house = { footprint: [{ x: 2, z: -50 }, { x: 12, z: -50 }, { x: 12, z: -80 }, { x: 2, z: -80 }] };
const ring = [{ x: -60, z: -10 }, { x: -20, z: -10 }, { x: -20, z: -50 }, { x: -60, z: -50 }, { x: -60, z: -10 }];
const souq = { roads: [street, walk, path], buildings: [house], props: [{ kind: "bench", at: { x: 4.5, z: -120 } }], route, areas: [{ kind: "park", ring }, { kind: "wood", ring }] };

describe("jardinières et buissons (gen-07)", () => {
    it("APP-003: les jardinières bordent les rues, à l'intervalle de la densité, jamais sur le parcours, dans un bâtiment ni près d'un objet", () => {
        const spots = planterSpots(souq.roads, souq.buildings, souq.props, route, 1);
        expect(spots.length).toBeGreaterThan(8);
        const walls = [footprintOf(house)];
        for (const p of spots) {
            expect(distanceToLine(p, route.points)).toBeGreaterThanOrEqual(1.5);
            expect(nearBuilding(p, walls, 0.4)).toBe(false);
            expect(Math.hypot(p.x - 4.5, p.z + 120)).toBeGreaterThanOrEqual(2);
            expect(Math.abs(Math.abs(p.yaw) - Math.PI / 2)).toBeCloseTo(0); // dans l'axe de la rue (nord-sud)
        }
        expect(planterSpots(souq.roads, souq.buildings, souq.props, route, 2).length).toBeGreaterThan(spots.length);
        expect(planterSpots(souq.roads, souq.buildings, souq.props, route, 1)).toEqual(spots); // déterministe
        expect(planterSpots(souq.roads, souq.buildings, souq.props, route, 0)).toEqual([]);
        expect(PLANTER_SPACING_M).toBe(24);
    });
    it("plafonne les jardinières aux plus proches du parcours", () => {
        const many = Array.from({ length: 60 }, (_, i) => ({ highway: "tertiary", id: 100 + i, points: [{ x: -200 - i * 15, z: 0 }, { x: -200 - i * 15, z: -400 }] }));
        expect(planterSpots(many, [], [], route, 4)).toHaveLength(MAX_PLANTERS);
    });
    it("APP-003: les buissons poussent dans les jardins et parcs (pas les bois), hors du parcours ; aucun à densité nulle", () => {
        const spots = bushSpots(souq.areas, route, 1);
        expect(spots).toHaveLength(3);
        for (const p of spots)
            expect(nearBuilding(p, [footprintOf({ footprint: ring.slice(0, -1) })], 0)).toBe(true);
        expect(bushSpots(souq.areas, route, 0)).toEqual([]);
        const crossed = createPath([{ x: -40, z: 0 }, { x: -40, z: -400 }]);
        for (const p of bushSpots(souq.areas, crossed, 4))
            expect(Math.abs(p.x + 40)).toBeGreaterThanOrEqual(1.5);
        const parks = Array.from({ length: 80 }, (_, i) => ({ kind: "garden", ring: ring.map((q) => ({ x: q.x - i * 50, z: q.z })) }));
        expect(bushSpots(parks, route, 4)).toHaveLength(MAX_BUSHES);
    });
    it("un seul maillage nommé, qui compte jardinières, buissons, haies et clôtures ; vide sans végétation", () => {
        const mesh = buildPlanters(souq, { essences: { feuillu: 1 }, jardinieres: 1, buissons: 1 });
        expect(mesh.name).toBe("jardinieres");
        expect(mesh.userData.counts.buissons).toBe(3);
        expect(mesh.userData.counts.jardinieres).toBeGreaterThan(8);
        expect(mesh.geometry.getAttribute("color").count).toBe(mesh.geometry.getAttribute("position").count);
        expect(buildPlanters(souq, { essences: { feuillu: 1 }, jardinieres: 0, buissons: 0 }).userData.counts).toEqual({ jardinieres: 0, buissons: 0, haies: 0, clotures: 0 });
    });
});
