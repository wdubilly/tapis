import { describe, expect, it } from "../../helpers/vitest.js";
import { CATALOG, loadCity } from "../../../ville/js/city/cities.js";
describe("autres boucles d'une ville", () => {
    it("une boucle courte partage l'extrait de sa ville mais a son tracé à elle : plus courte, même départ", async () => {
        const variants = CATALOG.filter((c) => c.variantOf);
        expect(variants.length).toBeGreaterThan(10);
        for (const v of variants.slice(0, 3)) {
            const base = CATALOG.find((c) => !c.variantOf && c.file === v.file);
            const [short, full] = [await loadCity(v.itinerary), await loadCity(base.itinerary)];
            expect(short.route.lengthM).toBeLessThan(full.route.lengthM * 0.8);
            expect(Math.abs(short.route.lengthM / 1000 - v.lengthKm)).toBeLessThan(0.2);
            expect(short.buildings.length).toBe(full.buildings.length);
        }
    });
});
