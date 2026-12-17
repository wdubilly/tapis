import { DirectionalLight, Group, Mesh, PlaneGeometry, Scene } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { toonMaterial } from "../../../ville/js/city/toon.js";
import { clockFor, daylightAt } from "../../../ville/js/render/daylight.js";
import { fogFor } from "../../../ville/js/render/fog.js";
import { PROFILES, settingsOf } from "../../../ville/js/render/profiles.js";
import { aimSun, castShadows } from "../../../ville/js/render/shadows.js";
import { RAIN_RANGE_M, applyRain, createRain, overcastOf, wetten } from "../../../ville/js/render/weather.js";
import { startAmbience } from "../../../ville/js/xr/ambience.js";
const named = (name, material = toonMaterial({})) => Object.assign(new Mesh(new PlaneGeometry(1, 1), material), { name });
const shaderDouble = () => ({ uniforms: {}, vertexShader: "#include <common>\n#include <begin_vertex>", fragmentShader: "#include <common>\n#include <opaque_fragment>" });
const light = (hex) => (hex >> 16) + ((hex >> 8) & 255) + (hex & 255);
describe("pluie (gen-13)", () => {
    it("APP-011: un ciel couvert éteint le soleil et grise le ciel, la nuit reste la nuit", () => {
        const [noon, night] = [daylightAt(12), daylightAt(0)];
        expect(overcastOf(noon).sunIntensity).toBeLessThan(noon.sunIntensity / 2);
        expect(overcastOf(noon).skyColor).not.toBe(noon.skyColor);
        expect(light(overcastOf(night).skyColor)).toBeLessThan(light(overcastOf(noon).skyColor) / 2);
        expect(overcastOf(night).night).toBe(true);
    });
    it("APP-006: le rideau a le nombre de gouttes du profil et tombe avec l'horloge", () => {
        const rain = createRain(150, () => 1.5);
        expect(rain.geometry.getAttribute("position").count).toBe(300);
        const shader = shaderDouble();
        rain.material.onBeforeCompile(shader);
        rain.onBeforeRender();
        expect(shader.uniforms.fall.value).toBeCloseTo((1.5 * 11) % 12);
        expect(shader.vertexShader).toContain("mod(transformed.y - fall");
        const real = createRain(1);
        expect(() => real.onBeforeRender()).not.toThrow();
    });
    it("APP-006: sol, voies et verdure sont mouillés, sauf dans le profil le plus léger", () => {
        for (const { id } of PROFILES) {
            const scene = new Scene();
            const [road, wall, group] = [named("voies"), named("batiments"), Object.assign(new Group(), { name: "sol" })];
            scene.add(road, wall, group);
            const [before, wallBefore] = [road.material.onBeforeCompile, wall.material.onBeforeCompile];
            applyRain(scene, settingsOf(id), 0x888888);
            expect(scene.getObjectByName("pluie").geometry.getAttribute("position").count).toBe(2 * settingsOf(id).rainDrops);
            expect(road.material.onBeforeCompile === before).toBe(!settingsOf(id).wetGround);
            expect(wall.material.onBeforeCompile).toBe(wallBefore);
        }
        const material = toonMaterial({});
        let kept = 0;
        material.onBeforeCompile = () => { kept += 1; };
        wetten(material, 0x888888);
        const shader = shaderDouble();
        material.onBeforeCompile(shader);
        expect(kept).toBe(1);
        expect(shader.fragmentShader).toContain("puddle");
        expect(material.customProgramCacheKey()).toContain("mouille");
    });
    it("APP-011: sous la pluie, le voile est plus proche", () => {
        const start = (overcast) => startAmbience({ scene: new Scene(), target: "ecran", fog: true, soundPct: 0, overcast, now: () => new Date(2026, 0, 1, 12), window: undefined });
        expect(start(true).fog.far).toBeLessThan(start(false).fog.far / 2);
        expect(start(true).fog).toEqual(fogFor("ecran", start(true).daylight.fogColor, RAIN_RANGE_M));
    });
});
describe("lumière et ombres (gen-13)", () => {
    it("APP-011: la lumière suit le téléphone, ou reste de jour ou de nuit", () => {
        const date = new Date(2026, 0, 1, 19);
        expect(clockFor("reel", date)).toBe(date);
        expect([clockFor("jour", date).getHours(), clockFor("nuit", date).getHours()]).toEqual([10, 22]);
    });
    it("APP-006: les ombres : soleil, objets qui en portent, sols qui en reçoivent", () => {
        const scene = new Scene();
        const sun = new DirectionalLight();
        const trees = Object.assign(new Group(), { name: "arbres" });
        trees.add(named("tronc"));
        scene.add(sun, trees, named("voies"), named("batiments"));
        const renderer = { shadowMap: {} };
        castShadows(scene, renderer);
        expect([renderer.shadowMap.enabled, sun.castShadow, trees.children[0].castShadow]).toEqual([true, true, true]);
        const [road, wall] = ["voies", "batiments"].map((n) => scene.getObjectByName(n));
        expect([road.castShadow, road.receiveShadow, wall.castShadow, wall.receiveShadow]).toEqual([false, true, true, true]);
        aimSun(scene, { x: 1, y: 1, z: 0 }, Math.PI / 2);
        expect(sun.position.x).toBeCloseTo(0);
        expect(sun.position.y).toBeGreaterThan(80);
        expect(sun.position.z).toBeCloseTo(-sun.position.y);
        expect(() => aimSun(new Scene(), { x: 1, y: 1, z: 0 }, 0)).not.toThrow();
    });
    it("APP-006: Équilibré et Qualité ont les ombres, Équilibré sur une carte plus légère ; chacun dit sa pluie", () => {
        expect(PROFILES.filter((p) => p.settings.shadows).map((p) => p.id)).toEqual(["equilibre", "qualite"]);
        const px = Object.fromEntries(PROFILES.map((p) => [p.id, p.settings.shadowPx]));
        expect(px.equilibre).toBeLessThan(px.qualite);
        expect(PROFILES.every((p) => p.settings.rainDrops > 0)).toBe(true);
    });
});
