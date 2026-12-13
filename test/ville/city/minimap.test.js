import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { LANDMARK_NEAR_M, MAP_MARGIN, STREET_NEAR_M, cityMap, fitOf, landmarkAt, streetAt } from "../../../ville/js/city/minimap.js";
// Une boucle carrée de 100 m, vers le nord puis l'est ; une rue nommée le long de son premier côté.
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -100 }, { x: 100, z: -100 }, { x: 100, z: 0 }, { x: 0, z: 0 }]);
const roads = [
    { highway: "residential", name: "Rue Haute", points: [{ x: 6, z: 0 }, { x: 6, z: -100 }] },
    { highway: "residential", points: [{ x: 0, z: -100 }, { x: 100, z: -100 }] },
    { highway: "residential", name: "Point", points: [{ x: 300, z: 300 }, { x: 300, z: 300 }] },
];
describe("carte de la boucle dans le lecteur", () => {
    it("APP-003: le tracé tient dans le carré, centré, avec sa marge, le nord en haut", () => {
        const fit = fitOf(route.points, 100);
        expect(fit({ x: 0, z: -100 })).toEqual({ x: 100 * MAP_MARGIN, y: 100 * MAP_MARGIN });
        expect(fit({ x: 100, z: 0 }).x).toBeCloseTo(100 * (1 - MAP_MARGIN));
        // Un tracé réduit à un point ne divise pas par zéro.
        expect(fitOf([{ x: 5, z: 5 }], 100)({ x: 5, z: 5 })).toEqual({ x: 50, y: 50 });
    });
    it("APP-003: le nom de la rue où l'on marche : la plus proche, nommée, à portée ; sinon rien", () => {
        expect(streetAt(roads, { x: 0, z: -50 })).toBe("Rue Haute");
        expect(streetAt(roads, { x: 50, z: -100 })).toBe("");
        expect(streetAt(roads, { x: 300 + STREET_NEAR_M / 2, z: 300 })).toBe("Point");
        expect(streetAt(roads, { x: 200, z: 200 })).toBe("");
    });
    it("APP-003: la carte d'une ville : le chemin SVG du tracé, la position et la rue à une distance, en faisant le tour", () => {
        const map = cityMap({ route, roads, buildings: [] });
        expect(map.path.startsWith("M8.0 92.0L8.0 8.0")).toBe(true);
        expect(map.at(50)).toEqual({ x: 8, y: 50, street: "Rue Haute" });
        expect(map.at(450).street).toBe("Rue Haute");
        // Les rues autour, sans trottoir ni passage piéton.
        expect(map.streets.match(/M/g)).toHaveLength(3);
        expect(cityMap({ route, buildings: [], roads: [{ footway: "sidewalk", points: [{ x: 0, z: 0 }, { x: 1, z: 1 }] }] }).streets).toBe("");
    });
    it("APP-003: le monument nommé tout proche s'ajoute au nom de la rue ; loin, la rue seule", () => {
        expect(landmarkAt([{ name: "Trevi", at: { x: 10, z: 0 } }, { name: "Loin", at: { x: 500, z: 0 } }], { x: 0, z: 0 })).toBe("Trevi");
        expect(landmarkAt([{ name: "Loin", at: { x: LANDMARK_NEAR_M + 1, z: 0 } }], { x: 0, z: 0 })).toBe("");
        const map = cityMap({ route, roads, buildings: [], landmarks: [{ kind: "fontaine", name: "Trevi", at: { x: -10, z: -50 } }] });
        expect(map.at(50).street).toBe("Rue Haute · Trevi");
        expect(map.at(250).street).toBe("");
    });
});

