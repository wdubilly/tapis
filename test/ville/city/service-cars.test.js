import { describe, expect, it } from "../../helpers/vitest.js";
import { readFileSync } from "node:fs";
import { Color } from "three";
import { BLUE_LIGHT, RED_LIGHT, SERVICE_CARS, ladder, lightBar } from "../../../ville/js/city/service-cars.js";
import { codeModels } from "../../../ville/js/city/traffic-shapes.js";
const catalogue = JSON.parse(readFileSync(new URL("../../../ville/assets/figurants-catalogue.json", import.meta.url), "utf8"));
const recipe = JSON.parse(readFileSync(new URL("../../../ville/assets/recette-regions.json", import.meta.url), "utf8"));
const colours = (model) => {
    const c = model.geometry.getAttribute("color"), seen = new Set();
    for (let i = 0; i < c.count; i++) seen.add(new Color(c.getX(i), c.getY(i), c.getZ(i)).getHex());
    return seen;
};
describe("les véhicules de service", () => {
    it("police, ambulance, pompiers et benne : chacun a son type au catalogue, à sa taille, sans trop de triangles", () => {
        const models = codeModels(), types = Object.values(catalogue.types);
        for (const name of Object.keys(SERVICE_CARS)) {
            const type = types.find((t) => t.modeles.includes(name)), { size, triangles } = models.get(name);
            expect(type).toBeDefined();
            expect(Math.abs(size.z - type.gabarit.longueurM)).toBeLessThan(0.3);
            expect(Math.abs(size.x - type.gabarit.largeurM)).toBeLessThan(0.15);
            expect(Math.abs(size.y - type.gabarit.hauteurM)).toBeLessThan(0.2);
            expect(triangles).toBeLessThan(1500);
        }
        expect(models.get("camion-pompiers").size.z).toBeGreaterThan(models.get("ambulance").size.z + 1.5);
    });
    it("gyrophares bleus en Europe, rouge et bleu aux États-Unis ; échelle à barreaux sur le camion de pompiers", () => {
        const models = codeModels();
        expect(colours(models.get("police-europe")).has(BLUE_LIGHT)).toBe(true); expect(colours(models.get("police-europe")).has(RED_LIGHT)).toBe(false);
        expect(colours(models.get("police-us")).has(RED_LIGHT)).toBe(true); expect(colours(models.get("police-us")).has(BLUE_LIGHT)).toBe(true);
        expect(lightBar(2, 0, BLUE_LIGHT)).toHaveLength(2);
        expect(ladder(3, 2, -2).length).toBe(2 + Math.round(4 / 0.45));
    });
    it("chaque région en voit passer, rarement : la police des États-Unis à New York, celle d'Europe ailleurs", () => {
        for (const [name, region] of Object.entries(recipe.regions)) {
            const poids = region.figurants?.value.poids;
            if (!poids) continue;
            const all = Object.values(poids).reduce((a, b) => a + b, 0), service = ["police", "police-us", "ambulance", "pompiers", "poubelle"].reduce((a, k) => a + (poids[k] ?? 0), 0);
            expect(service).toBeGreaterThan(0); expect(service / all).toBeLessThan(0.1);
            expect(poids[name === "amerique-nord" ? "police-us" : "police"]).toBeGreaterThan(0);
        }
    });
});
