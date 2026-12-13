import { describe, expect, it, vi } from "../../helpers/vitest.js";
import { CITIES, extractCity } from "../../../tools/ville/cities.ts";
import { buildQuery } from "../../../tools/ville/extract-souq.ts";
// Toutes les villes du catalogue, celles ajoutées par la commande comprises : aucune ligne de test par ville (gen-12).
describe("extraction de chaque ville depuis OpenStreetMap (CITIES)", () => {
    it.each(Object.entries(CITIES))("APP-003: %s — interroge Overpass dans l'emprise de la ville, en s'identifiant, ses étapes dans l'emprise", async (id, city) => {
        const fetchFn = vi.fn(() => Promise.resolve(Response.json({ elements: [] })));
        await extractCity(fetchFn, city);
        const [, init] = fetchFn.mock.calls[0];
        expect(init.headers["User-Agent"]).toBe("city-extract/0.1"); // un nom générique : ni personne ni projet dans les requêtes
        expect(init.body.get("data")).toBe(buildQuery(city.bbox));
        expect(city.route.points.length).toBeGreaterThan(1);
        for (const [lat, lon] of city.route.points) {
            expect(lat).toBeGreaterThan(city.bbox.south);
            expect(lat).toBeLessThan(city.bbox.north);
            expect(lon).toBeGreaterThan(city.bbox.west);
            expect(lon).toBeLessThan(city.bbox.east);
        }
    });
});
