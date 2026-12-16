import { Color } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { MAX_SLOPED_HEIGHT_M, MAX_TOP_VERTICES, TOPS, addCornice, addSlopedRoof, addTop, insetRing, selfCrosses } from "../../../ville/js/city/building-tops.js";
import { buildBuildingsGeometry } from "../../../ville/js/city/buildings.js";
import { newSoup } from "../../../ville/js/city/soup.js";
const ring = (points) => [...points.map(([x, z]) => ({ x, z })), { x: points[0][0], z: points[0][1] }];
const rect = (w, d, heightM = 12, extra = {}) => ({ heightM, footprint: ring([[0, 0], [w, 0], [w, d], [0, d]]), ...extra });
const ys = (soup) => soup.positions.filter((_, i) => i % 3 === 1);
const round = (p) => p && [p.x, p.z].map((v) => Math.round(v * 10) / 10);
const GREY = new Color(0.5, 0.5, 0.5);
describe("haut des bâtiments : contour décalé", () => {
    it("gen-14: un rectangle rentré de 1 m garde ses côtés, quel que soit le sens du contour ; sorti, il grandit", () => {
        expect(insetRing(rect(10, 6).footprint, 1).map(round)).toEqual([[1, 1], [9, 1], [9, 5], [1, 5], [1, 1]]);
        expect(round(insetRing([...rect(10, 6).footprint].reverse(), 1)[1])).toEqual([1, 5]);
        expect(round(insetRing(rect(10, 6).footprint, -0.5)[0])).toEqual([-0.5, -0.5]);
    });
    it("gen-14: contour refusé : plat, sommet répété, trop de sommets, angle trop aigu, côtés retournés ou qui se croisent", () => {
        expect(insetRing(ring([[0, 0], [1, 0]]), 1)).toBeNull();
        expect(insetRing(ring([[0, 0], [1, 0], [2, 0]]), 1)).toBeNull();
        expect(insetRing(ring([[0, 0], [5, 0], [5, 0], [5, 5]]), 1)).toBeNull();
        const many = Array.from({ length: MAX_TOP_VERTICES + 1 }, (_, i) => [Math.cos(i / 8), Math.sin(i / 8)].map((v) => v * 20));
        expect(insetRing(ring(many), 1)).toBeNull();
        expect(insetRing(ring([[0, 0], [10, 0], [0, 0.5]]), 0.1)).toBeNull();
        expect(insetRing(rect(2, 2).footprint, 1.5)).toBeNull();
        // deux parties reliées par un passage étroit : rentrées, les bords du passage se croisent sans se retourner
        const neck = ring([[0, 0], [4, 0], [4, 1.5], [6, 1.5], [6, 0], [10, 0], [10, 4], [6, 4], [6, 2.5], [4.5, 2.5], [4.5, 4], [0, 4]]);
        expect(insetRing(neck, 0.8)).toBeNull();
        expect(insetRing(neck, 0.2)).not.toBeNull();
    });
    it("gen-14: croisement de deux côtés non voisins", () => {
        expect(selfCrosses([{ x: 0, z: 0 }, { x: 2, z: 2 }, { x: 2, z: 0 }, { x: 0, z: 2 }])).toBe(true);
        expect(selfCrosses([{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }])).toBe(false);
    });
});
describe("haut des bâtiments : corniche et toit", () => {
    it("gen-14: la corniche dépasse du mur, sous et au-dessus du bord du toit ; un acrotère a aussi sa face intérieure", () => {
        const soup = newSoup();
        expect(addCornice(soup, rect(10, 6), GREY, TOPS["ailleurs"].cornice)).toBe(true);
        expect(soup.positions.length / 9).toBe(4 * 3 * 2);
        expect(Math.min(...ys(soup))).toBeCloseTo(12 - 0.4);
        expect(Math.max(...soup.positions.filter((_, i) => i % 3 === 0))).toBeCloseTo(10.3);
        expect(soup.colors[0]).toBeGreaterThan(0.5);
        const parapet = newSoup();
        addCornice(parapet, rect(10, 6), GREY, TOPS["golfe"].cornice);
        expect(parapet.positions.length / 9).toBe(4 * 4 * 2);
        expect(Math.max(...ys(parapet))).toBeCloseTo(12.9);
        expect(addCornice(newSoup(), { heightM: 5, footprint: ring([[0, 0], [10, 0], [0, 0.5]]) }, GREY, { out: 0.3, depth: 0.4, up: 0 })).toBe(false);
    });
    it("gen-14: le toit en pente monte du bord au faîte en retrait, puis un dessus plat ; un bâtiment étroit prend un retrait plus petit", () => {
        const roof = { rise: 3, inset: 1.8 };
        const soup = newSoup();
        expect(addSlopedRoof(soup, rect(10, 6), GREY, roof)).toBe(true);
        expect(Math.max(...ys(soup))).toBeCloseTo(15);
        expect(soup.normals.filter((_, i) => i % 3 === 1).every((n) => n > 0)).toBe(true);
        const narrow = newSoup();
        expect(addSlopedRoof(narrow, rect(10, 3), GREY, roof)).toBe(true);
        expect(Math.max(...ys(narrow))).toBeCloseTo(12 + 3 * 0.6);
        expect(addSlopedRoof(newSoup(), rect(10, 0.5), GREY, roof)).toBe(false);
        expect(addSlopedRoof(newSoup(), rect(10, 6, MAX_SLOPED_HEIGHT_M + 1), GREY, roof)).toBe(false);
        expect(addSlopedRoof(newSoup(), rect(10, 6, 12, { holes: [ring([[4, 2], [6, 2], [6, 4]])] }), GREY, roof)).toBe(false);
    });
    it("gen-14: selon la région : mansarde à Paris (couleur d'OpenStreetMap d'abord), tuiles en Italie, corniche seule ailleurs", () => {
        const paris = newSoup();
        expect(addTop(paris, rect(10, 6), GREY, null, "france-nord")).toEqual({ corniced: true, sloped: true });
        expect(paris.colors.slice(-3)[2]).toBeGreaterThan(paris.colors.slice(-3)[0]);   // le zinc, gris-bleu
        const red = new Color(1, 0, 0), tagged = newSoup();
        addTop(tagged, rect(10, 6), GREY, red, "italie");
        expect(tagged.colors.slice(-3)).toEqual([0.8, 0, 0]);
        expect(addTop(newSoup(), rect(10, 6), GREY, null, "amerique-nord")).toEqual({ corniced: true, sloped: false });
        expect(addTop(newSoup(), rect(10, 6), GREY, null, "lune")).toEqual({ corniced: true, sloped: false });
    });
    it("gen-14: dans le maillage des bâtiments, seulement si on le demande ; la couleur de toit des balises est reprise", () => {
        const route = createPath([{ x: -5, z: -5 }, { x: 20, z: -5 }], false);
        const buildings = [rect(10, 6), { ...rect(10, 6), footprint: rect(10, 6).footprint.map((p) => ({ x: p.x + 30, z: p.z })), roof: "#aa0000" }];
        const count = (tops) => buildBuildingsGeometry(buildings, [0x888888], route, { detail: "off", region: "france-nord", tops }).getAttribute("position").count;
        expect(count(true)).toBeGreaterThan(count(false));
    });
});
