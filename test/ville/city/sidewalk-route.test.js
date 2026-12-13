import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath, pointAt } from "../../../ville/js/route/path.js";
import { footprintOf } from "../../../ville/js/city/lamp-rule.js";
import {
    BESIDE_M, KERB_TO_WALK_M, ROAD_SNAP_M, SIMPLIFY_M, simplify, clearOffsets, facing, forwardOnly, reversedLoop, roadUnder, shifted, sidewalkRoute, smooth, wantedOffset,
} from "../../../ville/js/city/sidewalk-route.js";
const CARS = ["primary", "residential"];
// Une voie vers le nord (z décroissant) le long de x = 0 : sa droite est l'est (x > 0).
const north = (extra = {}, x = 0) => ({ highway: "primary", points: [{ x, z: 0 }, { x, z: -100 }], ...extra });
const up = (n, x = 0) => Array.from({ length: n }, (_, i) => ({ x, z: -2 * i }));
const box = (x0, z0, x1, z1) => footprintOf({ footprint: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }] });
describe("parcours sur le trottoir", () => {
    it("trouve la voie à voitures sous les pieds, jamais un trottoir, un sentier ni une voie trop loin", () => {
        const p = { x: 1, z: -50 };
        expect(roadUnder(p, [north()], CARS)?.d).toBeCloseTo(1);
        expect(roadUnder(p, [north({ footway: "sidewalk" })], CARS)).toBeUndefined();
        expect(roadUnder(p, [north({ highway: "pedestrian" })], CARS)).toBeUndefined();
        expect(roadUnder(p, [north({}, 10)], CARS)).toBeUndefined();
        expect(roadUnder(p, [north({}, 10)], CARS, BESIDE_M)?.d).toBeCloseTo(9);
        // Un tronçon de longueur nulle ne fait pas d'erreur.
        const dot = { highway: "primary", points: [{ x: 2, z: -50 }, { x: 2, z: -50 }] };
        expect(roadUnder(p, [dot], CARS)?.d).toBeCloseTo(1);
        expect(ROAD_SNAP_M).toBeLessThan(BESIDE_M);
    });
    it("l'écart voulu : demi-chaussée plus trottoir, zéro sans chaussée", () => {
        expect(wantedOffset(undefined)).toBe(0);
        expect(wantedOffset({ road: north() })).toBeCloseTo(4.5 + KERB_TO_WALK_M);
    });
    it("dit où les voitures viennent en face : sens unique à contresens, ou voie à double sens longée du côté de conduite", () => {
        const axis = up(3);
        const on = (road) => roadUnder(axis[1], [road], CARS, BESIDE_M);
        const mid = (u, side) => facing(axis, [undefined, u, undefined], side)[1];
        expect(facing(axis, [undefined, undefined, undefined], 1)).toEqual([0, 0, 0]);
        // Sous les pieds, à double sens : le décalage s'en charge.
        expect(mid(on(north()), 1)).toBe(0);
        expect(mid(on(north({ oneway: "forward" })), 1)).toBe(-1);
        expect(mid(on(north({ oneway: "backward" })), 1)).toBe(1);
        const south = { highway: "primary", oneway: "forward", points: [{ x: 0, z: -100 }, { x: 0, z: 0 }] };
        expect(mid(on(south), 1)).toBe(1);
        // Longée à 8 m sur la droite : on roule à droite, sa file proche vient en face ; à gauche, elle va dans notre sens.
        expect(mid(on(north({}, 8)), 1)).toBe(1);
        expect(mid(on(north({}, 8)), -1)).toBe(-1);
        expect(mid(on(north({}, -8)), 1)).toBe(-1);
    });
    it("retourne une boucle depuis le même départ, refermée ou non", () => {
        expect(reversedLoop([1, 2, 3, 1], true)).toEqual([1, 3, 2, 1]);
        expect(reversedLoop([1, 2, 3], false)).toEqual([1, 3, 2]);
    });
    it("adoucit les écarts, refermés sur eux-mêmes pour une boucle", () => {
        expect(smooth([0, 3, 0], 1, true)).toEqual([1, 1, 1]);
        expect(smooth([0, 3, 0], 1, false)).toEqual([1, 1, 1]);
        expect(smooth([3, 0, 0, 0], 1, false)).toEqual([2, 1, 0, 0]);
    });
    it("prend le trottoir d'en face si un mur gêne, l'axe si les deux côtés sont pris", () => {
        const axis = up(3);
        expect(clearOffsets(axis, [5, 5, 5], [])).toEqual([5, 5, 5]);
        expect(clearOffsets(axis, [5, 5, 5], [box(3, 10, 20, -10)])).toEqual([-5, -5, -5]);
        expect(clearOffsets(axis, [5, 5, 5], [box(3, 10, 20, -10), box(-20, 10, -3, -10)])).toEqual([0, 0, 0]);
        // Un mur seulement au-delà du trottoir : on serre vers la bordure.
        expect(clearOffsets(axis, [5, 5, 5], [box(5, 10, 20, -10)])).toEqual([4, 4, 4]);
    });
    it("décale chaque point sur la droite de la marche, et ne recule jamais", () => {
        expect(shifted(up(2), [1, -1])).toEqual([{ x: 1, z: 0 }, { x: -1, z: -2 }]);
        expect(shifted([{ x: 0, z: 0 }], [1])).toEqual([{ x: 0, z: 0 }]);
        const axis = up(3);
        expect(forwardOnly([{ x: 0, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -4 }], axis)).toEqual([{ x: 0, z: 0 }, { x: 0, z: -4 }]);
    });
    it("marche sur le trottoir du côté de conduite, et la boucle retombe sur son départ", () => {
        const loop = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }, { x: 0, z: 0 }]);
        const right = sidewalkRoute(loop, [north()], [], { conduite: "droite", chaussee: CARS });
        expect(right.points[0]).toEqual(right.points[right.points.length - 1]);
        expect(right.points.some((p) => Math.abs(p.x - 5.7) < 0.01)).toBe(true);
        const left = sidewalkRoute(createPath(up(40)), [north()], [], { conduite: "gauche", chaussee: CARS });
        const along = Array.from({ length: Math.floor(left.lengthM / 2) }, (_, i) => pointAt(left, 2 * i));
        expect(along.filter((p) => Math.abs(p.x + 5.7) < 0.01).length).toBeGreaterThan(along.length / 2);
    });
    it("parcourt la boucle dans l'autre sens si elle remonte surtout un sens unique", () => {
        const loop = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }, { x: 30, z: -100 }, { x: 0, z: 0 }]);
        const southbound = { highway: "primary", oneway: "forward", points: [{ x: 0, z: -100 }, { x: 0, z: 0 }] };
        const drive = { conduite: "droite", chaussee: CARS };
        // Retournée : après 50 m on est sur le bord oblique, loin de la voie ; on la redescendra dans le sens des voitures.
        expect(pointAt(sidewalkRoute(loop, [southbound], [], drive), 50).x).toBeGreaterThan(10);
        // Gardée : on remonte la voie (sens unique vers le nord) sur son trottoir de droite.
        expect(pointAt(sidewalkRoute(loop, [{ ...southbound, oneway: "backward" }], [], drive), 50).x).toBeCloseTo(5.7);
        // Un aller simple n'est jamais retourné.
        const open = sidewalkRoute(createPath(up(20), false), [southbound], [], drive);
        expect(open.loop).toBe(false);
        expect(open.points[open.points.length - 1].z).toBeLessThan(-30);
    });
    it("allège le tracé : les points alignés disparaissent, les coins et les extrémités restent", () => {
        const straight = Array.from({ length: 50 }, (_, i) => ({ x: 0, z: -2 * i }));
        expect(simplify(straight)).toEqual([straight[0], straight[49]]);
        const corner = [...straight, ...Array.from({ length: 20 }, (_, i) => ({ x: 2 * (i + 1), z: -98 }))];
        expect(simplify(corner)).toEqual([corner[0], corner[49], corner[69]]);
        // Une boucle fermée (départ et arrivée confondus) garde ses sommets.
        const ring = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }, { x: 0, z: 0 }];
        expect(simplify(ring)).toEqual(ring);
        expect(SIMPLIFY_M).toBeLessThan(0.5);
    });
});

