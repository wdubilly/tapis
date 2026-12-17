import { describe, expect, it } from "../../helpers/vitest.js";
import { toLocalMetres } from "../../../ville/js/route/geo.js";
import { FLAT, heightAtOf, heightSampler } from "../../../ville/js/city/terrain.js";
import { GRID_STEP_M, MAX_NODES, PIN_M, filtered, fromLocal, gridOf, pinned, terrainOf } from "../../../tools/ville/terrain-grid.ts";
const ORIGIN = [10, 50];
describe("relief de toute la ville (grille de hauteurs du générateur)", () => {
    it("la grille couvre l'emprise, nœud tous les 20 m, mailles élargies au-delà de 160 nœuds par côté", () => {
        const small = gridOf(ORIGIN, { south: 49.999, west: 9.999, north: 50.001, east: 10.001 });
        expect([small.stepM, small.cols * small.rows]).toEqual([GRID_STEP_M, small.points.length]);
        const nw = toLocalMetres(ORIGIN, small.points[0]);
        expect(nw.x).toBeCloseTo(small.x0, 0);
        expect(nw.z).toBeCloseTo(small.z0, 0);
        const p = fromLocal(ORIGIN, { x: 120, z: -80 }), back = toLocalMetres(ORIGIN, p);
        expect(back.x).toBeCloseTo(120, 5);
        expect(back.z).toBeCloseTo(-80, 5);
        const big = gridOf(ORIGIN, { south: 49.98, west: 9.97, north: 50.02, east: 10.03 });
        expect(big.stepM).toBeGreaterThan(GRID_STEP_M);
        expect(Math.max(big.cols, big.rows)).toBeLessThanOrEqual(MAX_NODES + 1);
        const tiny = gridOf(ORIGIN, { south: 50, west: 10, north: 50, east: 10 });   // emprise réduite à un point : deux nœuds par côté
        expect([tiny.cols, tiny.rows]).toEqual([2, 2]);
    });
    it("le plus bas alentour efface un toit, la moyenne lisse, sur les lignes puis les colonnes", () => {
        const roof = Array(25).fill(10);
        roof[12] = 40;
        expect(filtered(roof, 5, 5, 1, (v) => Math.min(...v))).toEqual(Array(25).fill(10));
        const mean = filtered([0, 0, 9, 0, 0, 0, 0, 0, 0], 3, 3, 1, (v) => v.reduce((s, x) => s + x, 0) / v.length);
        expect(mean[0]).toBe(0);
        expect(mean[5]).toBeCloseTo(9 / 6);
    });
    it("près du tracé, la grille rejoint l'altitude du profil (un pont), loin, elle ne bouge pas", () => {
        const grid = { stepM: 20, x0: -100, z0: -100, cols: 11, rows: 11 };
        const flat = Array(121).fill(0), route = [{ x: -10, z: 0 }, { x: 0, z: 0 }, { x: 10, z: 0 }];
        const lifted = pinned(grid, flat, route, [5, 5, 5]);
        expect(heightSampler(grid, lifted)(0, 0)).toBeCloseTo(5);
        expect(lifted[0]).toBe(0);   // coin, à plus de PIN_M
        expect(PIN_M).toBeLessThan(100);
        const t = terrainOf(grid, flat.map((_, k) => 30 + (k % 11)), route, [35, 35, 35]);
        expect(t.h.length).toBe(121);
        expect(Math.abs(heightAtOf(t)(0, 0))).toBeLessThan(1);   // au départ, hauteur presque nulle
        expect(heightAtOf(t)(-500, 0)).toBeLessThan(0);   // hors de la grille : le bord
        expect(t.source).toContain("Terrarium");
        const sea = terrainOf(grid, flat.map((_, k) => (k % 11 < 5 ? -20 : 2)), route, [2, 2, 2]);
        expect(Math.min(...sea.h)).toBeGreaterThan(-25);   // fond de la mer à −20 m : le sol s'arrête au niveau de l'eau
        // une ruelle où le modèle voit les toits (profil à 8 m sur un sol à 2 m) : le tracé reste au sol ; sur un pont, au tablier
        const roofs = terrainOf(grid, flat.map(() => 2), route, [8, 8, 8]);
        expect(heightAtOf(roofs)(-300, 0)).toBeCloseTo(0);
        // un pont sur une rivière (le sol y descend à 0) : il relie ses rives, à 2 m, sans plonger
        const river = terrainOf(grid, flat.map((_, k) => (k % 11 === 5 ? -8 : 2)), route, [2, 9, 2], [false, true, false]);
        expect(heightAtOf(river)(0, 0)).toBeCloseTo(0, 0);
    });
    it("une ville sans relief est à plat", () => {
        expect([heightAtOf(undefined), FLAT(3, 4)]).toEqual([FLAT, 0]);
        const at = heightSampler({ stepM: 10, x0: 0, z0: 0, cols: 2, rows: 2 }, [0, 10, 20, 30]);
        expect([at(5, 5), at(10, 10), at(99, 99)]).toEqual([15, 30, 30]);
    });
});
