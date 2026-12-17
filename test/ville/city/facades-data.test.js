import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "../../helpers/vitest.js";
import { cityFor, CATALOG, loadCity } from "../../../ville/js/city/cities.js";
// les villes sont chargées à la demande : toutes ici, avant les tests
await Promise.all(CATALOG.map((e) => loadCity(e.itinerary)));
import { buildBuildingsGeometry } from "../../../ville/js/city/buildings.js";
import { SHOP_KINDS, regionOf } from "../../../ville/js/city/facade-family.js";
import { palettesOf } from "../../../ville/js/city/facade-palettes.js";
import { FACADE_BUDGETS } from "../../../ville/js/city/facades.js";
import { planAll } from "../../../ville/js/city/facades.js";
import { closest } from "../../../ville/js/city/near-route.js";
/** Toutes les villes du catalogue : une ville ajoutée par la commande passe ces tests sans une ligne de plus (gen-12). */
const ITINERARIES = CATALOG.map((c) => ({ id: c.itinerary, file: c.file.replace("data/", ""), region: regionOf([c.bbox.west, c.bbox.south]) }));
/** Une ville par région, la première du catalogue : les règles des façades (familles, teintes, boutiques, plafonds) dépendent de la
 * région, pas de la ville ; refaire toute la géométrie de chaque ville coûtait une demi-minute de plus par ville à chaque vérification. */
const SAMPLED = new Set(ITINERARIES.filter((c, i) => ITINERARIES.findIndex((d) => d.region === c.region) === i).map((c) => c.id));
/** Relu le 2026-12-13, extraits allégés à ce qui se voit : Paris, le plus dense, fait 2,7 Mo (0,4 Mo compressé). */
const MAX_EXTRACT_BYTES = 3_000_000;
/** La ville convertie, une fois par ville pour les tests qui ne font que la lire (la conversion coûte de 1 à 4 s) ;
 * « identiques à chaque chargement » garde deux conversions fraîches (cityFor). */
const converted = new Map();
const cityOf = (id) => { if (!converted.has(id)) converted.set(id, cityFor(id)); return converted.get(id); };
const read = (file) => JSON.parse(readFileSync(new URL(`../../../ville/data/${file}`, import.meta.url), "utf8"));
describe("façades de toutes les villes du catalogue", () => {
    it("APP-008: une ville par région passe les tests de géométrie", () => {
        expect(new Set(ITINERARIES.filter((c) => SAMPLED.has(c.id)).map((c) => c.region)).size).toBe(new Set(ITINERARIES.map((c) => c.region)).size);
    });
    it("APP-008: les étages relevés sont gardés par l'extrait (un village peut n'en avoir aucun dans OpenStreetMap)", () => {
        const tagged = ITINERARIES.filter(({ file }) => read(file).features.some((f) => f.properties.kind === "building" && f.properties.levels !== undefined));
        expect(tagged.length).toBeGreaterThan(ITINERARIES.length / 2);
    });
    for (const { id, file, region: expected } of ITINERARIES) {
        it(`APP-008: ${id}, l'extrait garde identifiant, balise building et étages, sous le plafond de poids`, () => {
            const buildings = read(file).features.filter((f) => f.properties.kind === "building");
            expect(buildings.length).toBeGreaterThan(50);
            expect(buildings.every((f) => Number.isInteger(f.id) && f.id > 0 && typeof f.properties.building === "string")).toBe(true);
            expect(new Set(buildings.map((f) => f.id)).size).toBe(buildings.length);
            expect(statSync(new URL(`../../../ville/data/${file}`, import.meta.url)).size).toBeLessThan(MAX_EXTRACT_BYTES);
        });
        it(`APP-008: ${id}, famille provençale en Provence seulement, et plus d'une famille`, () => {
            const city = cityOf(id);
            expect(regionOf(city.origin)).toBe(expected);
            const near = closest(city.buildings, city.route, FACADE_BUDGETS.full.maxBuildings, (x) => x.footprint[0]);
            const families = new Set([...planAll(near, expected).values()].map((p) => p.family));
            expect(families.has("provencale")).toBe(expected === "provence");
            expect(families.size).toBeGreaterThan(1);
        });
        it(`APP-008: ${id}, chaque plan de façade prend une palette de sa région`, () => {
            const city = cityOf(id);
            const near = closest(city.buildings, city.route, FACADE_BUDGETS.full.maxBuildings, (x) => x.footprint[0]);
            for (const plan of planAll(near, expected).values())
                expect(palettesOf(expected)[plan.family]).toContain(plan.palette);
        });
        it(`APP-013: ${id}, chaque boutique des façades dit son origine : relevée dans les données ou ajoutée par la règle`, () => {
            const city = cityOf(id);
            const near = closest(city.buildings, city.route, FACADE_BUDGETS.full.maxBuildings, (x) => x.footprint[0]);
            const plans = [...planAll(near, expected).entries()].filter(([, p]) => p.shop);
            expect(plans.length).toBeGreaterThan(5);
            for (const [b, plan] of plans)
                expect(plan.shopOrigin).toBe(b.usage !== undefined || SHOP_KINDS.has(b.kind ?? "") ? "releve" : "regle");
            expect([...planAll(near, expected).values()].filter((p) => !p.shop).every((p) => p.shopOrigin === undefined && p.awning === "none")).toBe(true);
        });
        if (!SAMPLED.has(id))
            continue;
        it(`APP-008: ${id}, des façades valides, identiques à chaque chargement, sous le plafond de triangles`, () => {
            const [first, second] = [cityFor(id), cityFor(id)];
            expect(first.buildings.every((b) => b.id !== undefined)).toBe(true);
            const region = regionOf(first.origin);
            expect(region).toBe(expected);
            const options = { detail: "full", region };
            const a = buildBuildingsGeometry(first.buildings, first.palette.buildings, first.route, options);
            const b = buildBuildingsGeometry(second.buildings, second.palette.buildings, second.route, options);
            expect(Array.from(a.getAttribute("position").array)).toEqual(Array.from(b.getAttribute("position").array));
            const bare = buildBuildingsGeometry(first.buildings, first.palette.buildings, first.route);
            const added = (a.getAttribute("position").count - bare.getAttribute("position").count) / 3;
            expect(added).toBeGreaterThan(100);
            expect(Array.from(a.getAttribute("position").array).every(Number.isFinite)).toBe(true);
            const { maxBuildings, trianglesPerBuilding } = FACADE_BUDGETS.full;
            // Les façades, les toits à deux pans et les auvents : le plafond des façades est la part qui domine.
            expect(added).toBeLessThan(maxBuildings * trianglesPerBuilding + 300 * 12 + 80 * 8);
        });
        it(`APP-008: ${id}, les boutiques et leurs auvents tiennent dans le plafond de triangles par bâtiment`, () => {
            const city = cityOf(id);
            const { trianglesPerBuilding } = FACADE_BUDGETS.full;
            for (const b of city.buildings.slice(0, 300)) {
                const one = buildBuildingsGeometry([b], city.palette.buildings, city.route, { detail: "full", region: expected });
                const bare = buildBuildingsGeometry([b], city.palette.buildings, city.route);
                expect((one.getAttribute("position").count - bare.getAttribute("position").count) / 3).toBeLessThanOrEqual(trianglesPerBuilding + 12 + 8);
            }
        });
        it(`APP-008: ${id}, les teintes et les boutiques de sa région restent dans le plafond de triangles des palettes de base`, () => {
            const city = cityOf(id);
            const own = buildBuildingsGeometry(city.buildings, city.palette.buildings, city.route, { detail: "full", region: expected });
            const base = buildBuildingsGeometry(city.buildings, city.palette.buildings, city.route, { detail: "full", region: "ailleurs" });
            const { maxBuildings, trianglesPerBuilding } = FACADE_BUDGETS.full;
            expect(Math.abs(own.getAttribute("position").count - base.getAttribute("position").count) / 3).toBeLessThanOrEqual(maxBuildings * trianglesPerBuilding);
            expect(Array.from(own.getAttribute("color").array)).not.toEqual(Array.from(base.getAttribute("color").array));
        });
    }
});
describe("façades de deux régions", () => {
    it("APP-008: Pune et Doha, de régions différentes, ne portent aucune palette de détails en commun", () => {
        const used = (id) => {
            const city = cityOf(id);
            const near = closest(city.buildings, city.route, FACADE_BUDGETS.full.maxBuildings, (x) => x.footprint[0]);
            return new Set([...planAll(near, regionOf(city.origin)).values()].map((p) => JSON.stringify(p.palette)));
        };
        const [pune, doha] = [used("pune-vieille-ville"), used("doha-souq-waqif")];
        expect(pune.size).toBeGreaterThan(1);
        expect([...pune].filter((p) => doha.has(p))).toEqual([]);
    });
});
