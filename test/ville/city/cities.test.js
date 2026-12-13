import { readFileSync } from "node:fs";
import { describe, expect, it } from "../../helpers/vitest.js";
import { cityFor, CATALOG, loadCity } from "../../../ville/js/city/cities.js";
// les villes sont chargées à la demande : toutes ici, avant les tests
await Promise.all(CATALOG.map((e) => loadCity(e.itinerary)));
import { OSM_ATTRIBUTION } from "../../../ville/js/city/licence.js";
const read = (name) => JSON.parse(readFileSync(new URL(`../../../ville/data/${name}`, import.meta.url), "utf8"));
const extractFile = read("pune-vieille-ville.json");
const loopFile = read("pune-vieille-ville-boucle.json");
const fcRoad = {
    extract: read("pune-fc-road.json"),
    loop: read("pune-fc-road-boucle.json"),
};
const corniche = {
    extract: read("doha-corniche.json"),
    loop: read("doha-corniche-boucle.json"),
};
describe("villes des itinéraires", () => {
    it("APP-003: la Vieille ville de Pune affiche les bâtiments de son extrait OpenStreetMap versionné", () => {
        const inFile = extractFile.features.filter((f) => f.properties.kind === "building");
        const { buildings } = cityFor("pune-vieille-ville");
        expect(inFile.length).toBeGreaterThan(1000);
        expect(buildings).toHaveLength(inFile.length);
        expect(buildings.every((b) => b.footprint.length >= 4 && b.heightM > 0)).toBe(true);
        expect(extractFile.attribution).toContain(OSM_ATTRIBUTION);
    });
    it("APP-002: la boucle de Pune fait environ 1,5 km, revient à Shaniwar Wada et suit les voies de l'extrait", () => {
        const { route } = cityFor("pune-vieille-ville");
        expect(route.lengthM).toBeGreaterThan(1200);
        expect(route.lengthM).toBeLessThan(1800);
        const last = route.points[route.points.length - 1];
        // Départ sur le trottoir, à quelques mètres de l'axe relevé ; l'arrivée retombe sur le départ.
        expect(last).toEqual(route.points[0]);
        expect(Math.hypot(last.x, last.z)).toBeLessThan(8);
        const vertices = new Set(extractFile.features
            .filter((f) => f.properties.kind === "highway")
            .flatMap((f) => f.geometry.coordinates.map((p) => p.join(","))));
        expect(loopFile.geometry.coordinates.filter((p) => !vertices.has(p.join(",")))).toEqual([]);
    });
    it("APP-003: la Corniche de Doha affiche les bâtiments de son extrait OpenStreetMap versionné", () => {
        const inFile = corniche.extract.features.filter((f) => f.properties.kind === "building");
        const { buildings } = cityFor("doha-corniche");
        expect(inFile.length).toBeGreaterThan(50); // extrait allégé à ce qui se voit du parcours (gen-12)
        expect(buildings).toHaveLength(inFile.length);
        expect(buildings.every((b) => b.footprint.length >= 4 && b.heightM > 0)).toBe(true);
        expect(corniche.extract.attribution).toContain(OSM_ATTRIBUTION);
    });
    it("APP-002: la boucle de la Corniche est un aller-retour d'environ 4 km qui revient au départ et suit les voies de l'extrait", () => {
        const { route } = cityFor("doha-corniche");
        expect(route.lengthM).toBeGreaterThan(3500);
        expect(route.lengthM).toBeLessThan(4500);
        const last = route.points[route.points.length - 1];
        // Départ sur le trottoir, à quelques mètres de l'axe relevé ; l'arrivée retombe sur le départ.
        expect(last).toEqual(route.points[0]);
        expect(Math.hypot(last.x, last.z)).toBeLessThan(8);
        const vertices = new Set(corniche.extract.features
            .filter((f) => f.properties.kind === "highway")
            .flatMap((f) => f.geometry.coordinates.map((p) => p.join(","))));
        expect(corniche.loop.geometry.coordinates.filter((p) => !vertices.has(p.join(",")))).toEqual([]);
    });
    it("APP-003: FC Road affiche les bâtiments de son extrait OpenStreetMap versionné", () => {
        const inFile = fcRoad.extract.features.filter((f) => f.properties.kind === "building");
        const { buildings } = cityFor("pune-fc-road");
        expect(inFile.length).toBeGreaterThan(50); // extrait allégé à ce qui se voit du parcours (gen-12)
        expect(buildings).toHaveLength(inFile.length);
        expect(buildings.every((b) => b.footprint.length >= 4 && b.heightM > 0)).toBe(true);
        expect(fcRoad.extract.attribution).toContain(OSM_ATTRIBUTION);
    });
    it("APP-002: la boucle de FC Road est un aller-retour d'environ 3,5 km qui revient au départ et suit les voies de l'extrait", () => {
        const { route } = cityFor("pune-fc-road");
        expect(route.lengthM).toBeGreaterThan(3000);
        expect(route.lengthM).toBeLessThan(4000);
        const last = route.points[route.points.length - 1];
        // Départ sur le trottoir, à quelques mètres de l'axe relevé ; l'arrivée retombe sur le départ.
        expect(last).toEqual(route.points[0]);
        expect(Math.hypot(last.x, last.z)).toBeLessThan(8);
        const vertices = new Set(fcRoad.extract.features
            .filter((f) => f.properties.kind === "highway")
            .flatMap((f) => f.geometry.coordinates.map((p) => p.join(","))));
        expect(fcRoad.loop.geometry.coordinates.filter((p) => !vertices.has(p.join(",")))).toEqual([]);
    });
    it("chaque itinéraire a sa ville : celle de Pune n'est pas celle du souk", () => {
        const counts = ["doha-souq-waqif", "pune-vieille-ville", "doha-corniche", "pune-fc-road"].map((id) => cityFor(id).buildings.length);
        expect(new Set(counts).size).toBe(4);
    });
    it("QUA-002: un itinéraire sans ville dans le dépôt est une erreur dite, pas un repli muet", () => {
        expect(() => cityFor("inconnu")).toThrow("aucune ville dans le dépôt");
    });
    it("charge une ville à la demande, une seule fois ; une ville connue mais pas chargée est signalée", async () => {
        const fresh = await import("../../../ville/js/city/cities.js?frais");
        expect(() => fresh.cityFor("pune-fc-road")).toThrow("pas encore chargée");
        await expect(fresh.loadCity("inconnu")).rejects.toThrow("aucune ville dans le dépôt");
        expect((await fresh.loadCity("pune-fc-road")).buildings.length).toBeGreaterThan(0);
        expect(fresh.cityFor("pune-fc-road").buildings.length).toBe((await fresh.loadCity("pune-fc-road")).buildings.length);
    });
});
