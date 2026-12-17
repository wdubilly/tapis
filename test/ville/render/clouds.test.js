import { DirectionalLight, Scene } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { DEFAULT_AMBIANCE, readAmbiance } from "../../../ville/js/render/ambiance-style.js";
import { CLOUDS_NAME, HEIGHT_M, MAX_CLOUDS, RING_M, buildClouds, paintClouds } from "../../../ville/js/render/clouds.js";
import { daylightAt } from "../../../ville/js/render/daylight.js";
import { MAP_PX, castShadows } from "../../../ville/js/render/shadows.js";
import { RECIPE, readRecipe, styleOf } from "../../../ville/js/city/region-palette.js";
import { startAmbience } from "../../../ville/js/xr/ambience.js";
const TROPIQUE = { zenith: 0x2d78e0, horizon: 0xaad8f6, ombre: 0xc3baf0, nuages: 0.7 };
const blue = (hex) => hex & 0xff, red = (hex) => hex >> 16;
describe("ambiance de plein jour, venue de la région", () => {
    it("APP-011: une ambiance se lit en trois couleurs et une part de nuages ; une valeur mal formée est refusée", () => {
        expect(readAmbiance(TROPIQUE)).toEqual(TROPIQUE);
        expect(readAmbiance(null)).toBeUndefined();
        expect(readAmbiance("bleu")).toBeUndefined();
        expect(readAmbiance({ ...TROPIQUE, nuages: 1.5 })).toBeUndefined();
        expect(readAmbiance({ ...TROPIQUE, nuages: "beaucoup" })).toBeUndefined();
        expect(readAmbiance({ ...TROPIQUE, ombre: -1 })).toBeUndefined();
        expect(DEFAULT_AMBIANCE.nuages).toBe(0);
    });
    it("APP-011: le plein jour prend le ciel et la teinte d'ombre de l'ambiance ; la nuit reste la nuit", () => {
        const midi = daylightAt(12, TROPIQUE);
        expect(midi.zenithColor).toBe(TROPIQUE.zenith);
        expect(midi.horizonColor).toBe(TROPIQUE.horizon);
        // la lumière du ciel, celle des ombres, est mauve : plus de rouge que la teinte d'avant, toujours du bleu
        expect(midi.skyColor).toBe(TROPIQUE.ombre);
        expect(red(midi.skyColor)).toBeGreaterThan(red(DEFAULT_AMBIANCE.ombre));
        expect(midi.clouds).toBe(0.7);
        expect(midi.cloudColor).toBe(0xffffff);
        const nuit = daylightAt(0, TROPIQUE);
        expect(nuit.night).toBe(true);
        expect(blue(nuit.cloudColor)).toBeLessThan(0x80);
        // sans ambiance, le ciel d'avant
        expect(daylightAt(12)).toMatchObject({ zenithColor: DEFAULT_AMBIANCE.zenith, clouds: 0 });
    });
    it("APP-011: chaque région de la recette porte son ambiance ; Port-Louis a un ciel tropical bien nuageux", () => {
        for (const [name, region] of Object.entries(RECIPE.regions))
            expect([name, readAmbiance(region.ambiance?.value) !== undefined]).toEqual([name, true]);
        const portLouis = styleOf([57.502, -20.162]).ambiance;
        expect(portLouis.nuages).toBeGreaterThan(styleOf([51.533, 25.287]).ambiance.nuages);   // plus que Doha, ciel du désert
        const base = { regions: { ailleurs: { palette: { value: { ground: 1, road: 2, buildings: [3] }, origin: "regle" }, facadeSet: { value: "base", origin: "regle" }, figurants: { value: { conduite: "droite" }, origin: "regle" } } } };
        expect(() => readRecipe({ regions: { ...base.regions, golfe: { ambiance: { value: { nuages: 2 }, origin: "regle" } } } })).toThrow("ambiance : valeur invalide");
    });
});
describe("nuages sur écran", () => {
    it("APP-011: un seul maillage, sans brouillard, sous la voûte, autant de nuages que le dit l'ambiance", () => {
        const clouds = buildClouds(daylightAt(12, TROPIQUE));
        expect(clouds.name).toBe(CLOUDS_NAME);
        expect(clouds.material.fog).toBe(false);
        const position = clouds.geometry.getAttribute("position");
        let far = 0, low = Infinity, high = 0;
        for (let i = 0; i < position.count; i++) {
            far = Math.max(far, Math.hypot(position.getX(i), position.getZ(i)));
            low = Math.min(low, position.getY(i));
            high = Math.max(high, position.getY(i));
        }
        expect(far).toBeLessThan(900);
        expect(far).toBeGreaterThan(RING_M[0]);
        expect(low).toBeGreaterThan(HEIGHT_M[0] - 40);
        expect(high).toBeLessThan(HEIGHT_M[1] + 60);
        expect(buildClouds({ ...daylightAt(12), clouds: 0 })).toBe(null);
        expect(Math.round(TROPIQUE.nuages * MAX_CLOUDS)).toBeGreaterThan(8);
    });
    it("APP-011: le même ciel à chaque chargement ; blancs dessus, plus sombres dessous ; repeints la nuit", () => {
        const day = daylightAt(12, TROPIQUE);
        const a = buildClouds(day).geometry.getAttribute("position").array, b = buildClouds(day).geometry.getAttribute("position").array;
        expect(Array.from(a)).toEqual(Array.from(b));
        const clouds = buildClouds(day), colors = clouds.geometry.getAttribute("color");
        const shades = new Set(Array.from({ length: colors.count }, (_, i) => colors.getX(i).toFixed(3)));
        expect(shades.size).toBe(2);
        expect(Math.max(...[...shades].map(Number))).toBe(1);
        const night = paintClouds(clouds, daylightAt(0, TROPIQUE)).geometry.getAttribute("color");
        expect(night.getX(0)).toBeLessThan(0.5);
    });
    it("APP-001/APP-011: l'ambiance pose les nuages sur écran, les repeint ensuite ; au casque, aucun nuage", () => {
        const scene = new Scene();
        const start = (target, hour) => startAmbience({ scene, target, fog: false, soundPct: 0, ambiance: TROPIQUE, now: () => new Date(2026, 0, 1, hour), window: undefined });
        start("ecran", 12);
        const clouds = scene.getObjectByName(CLOUDS_NAME);
        expect(clouds).toBeTruthy();
        start("ecran", 0);
        expect(scene.getObjectsByProperty("name", CLOUDS_NAME)).toHaveLength(1);
        expect(clouds.geometry.getAttribute("color").getX(0)).toBeLessThan(0.5);
        const casque = new Scene();
        startAmbience({ scene: casque, target: "casque", fog: false, soundPct: 0, ambiance: TROPIQUE, now: () => new Date(2026, 0, 1, 12), window: undefined });
        expect(casque.getObjectByName(CLOUDS_NAME)).toBeUndefined();
        const clair = new Scene();
        startAmbience({ scene: clair, target: "ecran", fog: false, soundPct: 0, now: () => new Date(2026, 0, 1, 12), window: undefined });
        expect(clair.getObjectByName(CLOUDS_NAME)).toBeUndefined();
    });
});
describe("ombres plus légères", () => {
    it("APP-006: la carte d'ombre prend la taille demandée par le profil, sinon la taille de repli", () => {
        const renderer = { shadowMap: {} };
        for (const [px, expected] of [[1024, 1024], [undefined, MAP_PX]]) {
            const scene = new Scene(), sun = new DirectionalLight();
            scene.add(sun);
            castShadows(scene, renderer, px);
            expect(sun.shadow.mapSize.x).toBe(expected);
        }
    });
});
