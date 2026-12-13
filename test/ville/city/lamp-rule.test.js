import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { MAX_GENERATED_LAMPS } from "../../../ville/js/city/props.js";
import { MAX_LAMP_ROADS, MIN_OBJECT_GAP_M, SPACING_JITTER, generateLamps, onOtherRoad, roadSeed, spacingOf } from "../../../ville/js/city/lamp-rule.js";
const route = createPath([{ x: 0, z: 0 }, { x: 400, z: 0 }]);
const street = (highway, id, extra = {}) => ({ ...(id === undefined ? {} : { id }), highway, points: [{ x: 0, z: 0 }, { x: 400, z: 0 }], ...extra });
const sortedX = (lamps) => lamps.map((l) => l.at.x).sort((a, b) => a - b);
const gaps = (lamps) => sortedX(lamps).slice(1).map((x, i) => x - sortedX(lamps)[i]);
const box = (x0, z0, x1, z1) => ({ footprint: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }], heightM: 9 });
describe("lampadaires produits par règle", () => {
    it("APP-013: l'intervalle dépend de la classe de voie : plus serré en ruelle, plus large en rue de quartier", () => {
        const count = (highway) => generateLamps([street(highway, 7)], [], [], route).length;
        expect(count("service")).toBeGreaterThan(count("tertiary"));
        expect(count("tertiary")).toBeGreaterThan(count("residential"));
        expect(spacingOf("primary_link")).toBe(spacingOf("primary"));
        expect(spacingOf("footway")).toBeUndefined();
        expect(generateLamps([street("steps", 7), street("path", 8), street("residential", 9, { footway: "sidewalk" })], [], [], route)).toEqual([]);
    });
    it("APP-013: l'espacement n'est jamais mécaniquement régulier, mais reste dans l'écart de la graine", () => {
        const lamps = generateLamps([street("tertiary", 12, { sidewalk: "right" })], [], [], route);
        const spaces = gaps(lamps);
        expect(new Set(spaces.map((g) => g.toFixed(3))).size).toBeGreaterThan(spaces.length / 2);
        for (const g of spaces) {
            expect(g).toBeGreaterThanOrEqual(27.5 * (1 - SPACING_JITTER) - 1e-9);
            expect(g).toBeLessThanOrEqual(27.5 * (1 + SPACING_JITTER) + 1e-9);
        }
    });
    it("APP-013: le même quartier donne toujours les mêmes lampadaires, et une autre voie d'autres emplacements", () => {
        const roads = [street("tertiary", 12), street("service", 13, { points: [{ x: 0, z: 30 }, { x: 300, z: 30 }] })];
        expect(generateLamps(roads, [], [], route)).toEqual(generateLamps(roads, [], [], route));
        const other = generateLamps([street("tertiary", 99)], [], [], route);
        expect(other).not.toEqual(generateLamps([street("tertiary", 12)], [], [], route));
        const oldData = street("tertiary");
        expect(roadSeed(oldData)).toBe(roadSeed(street("tertiary")));
        expect(roadSeed(oldData)).not.toBe(roadSeed(street("tertiary", 12)));
        expect(roadSeed(street("tertiary", 2 ** 33))).not.toBe(roadSeed(street("tertiary", 0)));
    });
    it("APP-013: les mâts sont posés au bord de la voie, côté choisi par tronçon, bras tendu vers la chaussée", () => {
        const bent = street("tertiary", 5, { points: [{ x: 0, z: 0 }, { x: 150, z: 0 }, { x: 150, z: 150 }, { x: 150, z: 0 }] });
        const lamps = generateLamps([bent], [], [], route);
        expect(lamps.length).toBeGreaterThan(8);
        expect(lamps.every((l) => l.kind === "lamp" && l.source === "generated" && typeof l.yaw === "number")).toBe(true);
        // Le bras (axe Z du modèle, tourné de yaw) pointe vers l'axe de la voie.
        const first = lamps.find((l) => l.at.x < 150 && Math.abs(l.at.z) < 10);
        expect(Math.abs(first.at.z)).toBeCloseTo(3.5 + 0.6, 5);
        expect(Math.cos(first.yaw) * Math.sign(first.at.z)).toBeLessThan(-0.99);
        const sides = new Set(lamps.filter((l) => l.at.x < 149).map((l) => Math.sign(l.at.z)));
        expect(sides.size).toBeGreaterThanOrEqual(1);
        const onePerSegment = (sidewalk) => generateLamps([street("tertiary", 5, { sidewalk })], [], [], route).map((l) => Math.sign(l.at.z));
        expect(new Set(onePerSegment("left"))).toEqual(new Set([-1]));
        expect(new Set(onePerSegment("right"))).toEqual(new Set([1]));
    });
    it("APP-013: aucun lampadaire dans un bâtiment ni devant un trottoir trop étroit", () => {
        const base = generateLamps([street("tertiary", 12, { sidewalk: "right" })], [], [], route);
        expect(base.length).toBeGreaterThan(10);
        const wall = box(100, 3.6, 220, 40);
        const narrow = box(240, 4.1, 300, 40);
        const kept = generateLamps([street("tertiary", 12, { sidewalk: "right" })], [wall, narrow], [], route);
        const inside = (l, x0, x1) => l.at.x > x0 - 1.3 && l.at.x < x1 + 1.3;
        expect(base.some((l) => inside(l, 100, 220) || inside(l, 240, 300))).toBe(true);
        expect(kept.some((l) => inside(l, 100, 220) || inside(l, 240, 300))).toBe(false);
        const wide = box(100, 8, 220, 40);
        expect(generateLamps([street("tertiary", 12, { sidewalk: "right" })], [wide], [], route)).toEqual(base);
    });
    it("APP-013: le relevé est posé le premier et jamais écarté ; aucun objet à moins de 2 m d'un autre", () => {
        const base = generateLamps([street("tertiary", 12, { sidewalk: "right" })], [], [], route);
        const real = [{ kind: "tree", source: "osm", at: base[3].at }, { kind: "bench", source: "osm", at: { x: base[5].at.x + 1.5, z: base[5].at.z } }];
        const lamps = generateLamps([street("tertiary", 12, { sidewalk: "right" })], [], real, route);
        expect(lamps.length).toBe(base.length - 2);
        const all = [...real, ...lamps].map((p) => p.at);
        for (const [i, a] of all.entries())
            for (const b of all.slice(i + 1))
                expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(MIN_OBJECT_GAP_M);
        expect(real.every((p) => p.source === "osm")).toBe(true);
    });
    it("APP-013: deux voies qui se croisent ne portent pas deux mâts à moins de 2 m, et seules les voies proches du parcours comptent", () => {
        const crossing = [street("service", 1), street("service", 2, { points: [{ x: 0, z: 0.5 }, { x: 400, z: 0.5 }] })];
        const lamps = generateLamps(crossing, [], [], route);
        for (const [i, a] of lamps.entries())
            for (const b of lamps.slice(i + 1))
                expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z)).toBeGreaterThanOrEqual(MIN_OBJECT_GAP_M);
        const farRoads = Array.from({ length: MAX_LAMP_ROADS + 5 }, (_, i) => street("service", i, { points: [{ x: 0, z: 100 + i }, { x: 4, z: 100 + i }] }));
        const near = street("service", 999, { points: [{ x: 0, z: 1 }, { x: 40, z: 1 }] });
        expect(generateLamps([...farRoads, near], [], [], route).some((l) => l.at.z < 20)).toBe(true);
        expect(generateLamps([street("service", 1, { points: [{ x: 5, z: 0 }, { x: 5, z: 0 }, { x: 40, z: 0 }] })], [], [], route).length).toBeGreaterThan(0);
    });
    it("APP-013: au plus le plafond de lampadaires, les plus proches du parcours d'abord", () => {
        const grid = Array.from({ length: 40 }, (_, i) => street("service", i, { points: [{ x: 0, z: 10 * i }, { x: 400, z: 10 * i }] }));
        const lamps = generateLamps(grid, [], [], route);
        expect(lamps).toHaveLength(MAX_GENERATED_LAMPS);
        expect(Math.max(...lamps.map((l) => l.at.z))).toBeLessThan(200);
    });
    it("APP-013: aucun mât sur la chaussée d'une voie perpendiculaire, et un mât par carrefour", () => {
        const main = street("tertiary", 1, { sidewalk: "right", points: [{ x: 0, z: 0 }, { x: 200, z: 0 }, { x: 400, z: 0 }] });
        const side = street("tertiary", 2, { points: [{ x: 200, z: 0 }, { x: 200, z: 120 }] });
        const lamps = generateLamps([main, side], [], [], route);
        expect(lamps.length).toBeGreaterThan(5);
        expect(lamps.every((l) => Math.abs(l.at.x - 200) >= 3.5 || Math.abs(l.at.z) > 120)).toBe(true);
        // Un mât de carrefour, près du croisement, hors des deux chaussées.
        const corner = lamps.filter((l) => Math.hypot(l.at.x - 200, l.at.z) < 8);
        expect(corner).toHaveLength(1);
        expect(Math.abs(corner[0].at.x - 200)).toBeGreaterThanOrEqual(3.5);
        expect(Math.abs(corner[0].at.z)).toBeGreaterThanOrEqual(3.5);
        // Sans autre voie, aucun mât ne tombe sur une chaussée ; le même tracé redonne les mêmes mâts.
        expect(generateLamps([main, side], [], [], route)).toEqual(lamps);
        const crossing = street("service", 3, { points: [{ x: 100, z: -40 }, { x: 100, z: 40 }] });
        const withCrossing = generateLamps([main, crossing], [], [], route);
        expect(withCrossing.every((l) => Math.abs(l.at.x - 100) >= 1.5 || Math.abs(l.at.z) > 3)).toBe(true);
        // un sommet répété dans l'extrait ne donne ni direction ni mât illisible
        const doubled = street("tertiary", 4, { points: [{ x: 200, z: 0 }, { x: 200, z: 0 }, { x: 200, z: -120 }] });
        expect(generateLamps([doubled, street("tertiary", 6, { points: [{ x: 900, z: 0 }, { x: 200, z: 0 }] })], [], [], route).every((l) => Number.isFinite(l.at.x + l.at.z))).toBe(true);
        // un carrefour au bout d'une voie : la direction est celle d'où l'on vient
        const ending = street("tertiary", 5, { points: [{ x: 200, z: -120 }, { x: 200, z: 0 }] });
        expect(generateLamps([ending, main], [], [], route).some((l) => Math.hypot(l.at.x - 200, l.at.z) < 8)).toBe(true);
        expect(onOtherRoad({ x: 100, z: 0 }, main, [main, crossing])).toBe(true);
        expect(onOtherRoad({ x: 100, z: 0 }, crossing, [crossing])).toBe(false);
    });
});
