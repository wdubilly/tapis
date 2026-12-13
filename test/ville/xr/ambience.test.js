import { Color, DirectionalLight, HemisphereLight, Scene } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { HEADSET_FOG_MAX, fogFactorAt, VIEW_RANGE_M } from "../../../ville/js/render/fog.js";
import { startAmbience } from "../../../ville/js/xr/ambience.js";
import { SKY_NAME } from "../../../ville/js/render/sky.js";
import { NIGHT } from "../../../ville/js/city/toon.js";
function scene() {
    const s = new Scene();
    s.add(new HemisphereLight(0xffffff, 0x444444, 1.2), new DirectionalLight(0xffffff, 1.6));
    return s;
}
const at = (hour) => () => new Date(2026, 10, 3, hour, 0);
function options(over = {}) {
    return { scene: scene(), target: "casque", fog: over.fog ?? false, soundPct: over.soundPct ?? 0, now: at(over.hour ?? 12), window: null };
}
const lights = (s) => ({
    hemi: s.children.find((c) => c instanceof HemisphereLight),
    sun: s.children.find((c) => c instanceof DirectionalLight),
});
describe("ambiance de la scène", () => {
    it("APP-011: les lumières de la scène suivent l'heure réelle", () => {
        const jour = options({ hour: 13 });
        startAmbience(jour);
        const nuit = options({ hour: 2 });
        startAmbience(nuit);
        expect(lights(jour.scene).sun?.intensity).toBeGreaterThan(lights(nuit.scene).sun?.intensity ?? 0);
        expect(lights(jour.scene).hemi?.intensity).toBeGreaterThan(lights(nuit.scene).hemi?.intensity ?? 0);
        expect(lights(jour.scene).sun?.position.y).toBeGreaterThan(0);
    });
    it("APP-001: au casque, aucun ciel n'est posé et le brouillard est éteint par défaut", () => {
        const o = options();
        const ambience = startAmbience(o);
        expect(o.scene.background).toBeNull();
        expect(o.scene.fog).toBeNull();
        expect(ambience.fog).toBeNull();
        expect(ambience.summary).toBe("brouillard éteint · sons 0 %");
    });
    it("APP-001: le brouillard allumé au casque reste sous son plafond et ne pose jamais de fond", () => {
        const o = options({ fog: true });
        const ambience = startAmbience(o);
        expect(o.scene.background).toBeNull();
        expect(o.scene.fog).not.toBeNull();
        expect(ambience.fog).not.toBeNull();
        expect(fogFactorAt(VIEW_RANGE_M, ambience.fog)).toBeCloseTo(HEADSET_FOG_MAX);
        expect(ambience.summary).toBe("brouillard 15 % · sons 0 %");
    });
    it("APP-011: sur un écran sans passthrough, le ciel suit l'heure et le brouillard peut aller plus loin", () => {
        const o = { ...options({ fog: true, hour: 13 }), target: "ecran" };
        const ambience = startAmbience(o);
        expect(o.scene.background).toBeInstanceOf(Color);
        expect(ambience.summary).toBe("brouillard 90 % · sons 0 %");
    });
    it("APP-011: sur écran, une voûte en dégradé, repeinte (jamais doublée) quand l'heure change ; au casque, aucune", () => {
        const o = { ...options({ hour: 13 }), target: "ecran" };
        startAmbience(o);
        const sky = o.scene.getObjectByName(SKY_NAME);
        expect(sky).toBeDefined();
        const noon = sky.geometry.getAttribute("color").getZ(0);
        startAmbience({ ...o, now: at(2) });
        expect(o.scene.children.filter((c) => c.name === SKY_NAME)).toHaveLength(1);
        expect(sky.geometry.getAttribute("color").getZ(0)).toBeLessThan(noon);
        const casque = options();
        startAmbience(casque);
        expect(casque.scene.getObjectByName(SKY_NAME)).toBeUndefined();
    });
    it("APP-011: le sol renvoie une lumière chaude le jour ; la nuit, les fenêtres des façades s'allument", () => {
        const jour = options({ hour: 13 });
        startAmbience(jour);
        const ground = lights(jour.scene).hemi.groundColor;
        expect(ground.r).toBeGreaterThan(ground.b);
        expect(NIGHT.value).toBe(0);
        startAmbience(options({ hour: 2 }));
        expect(NIGHT.value).toBe(1);
        startAmbience(options({ hour: 13 }));
    });
    it("APP-011: le volume choisi se lit sur la page, sans son sans navigateur audio", () => {
        const ambience = startAmbience({ ...options({ soundPct: 100 }), window: null });
        expect(ambience.summary).toBe("brouillard éteint · sons 20 %");
        expect(() => { ambience.stop(); }).not.toThrow();
    });
    it("APP-001 APP-011: brouillard et volume changent à chaud sans poser de fond au casque", () => {
        const o = options();
        const ambience = startAmbience(o);
        ambience.update(true, 50);
        expect(ambience.summary).toBe("brouillard 15 % · sons 10 %");
        expect(o.scene.background).toBeNull();
        ambience.update(false, 0);
        expect(o.scene.fog).toBeNull();
        expect(ambience.summary).toBe("brouillard éteint · sons 0 %");
        ambience.stop();
    });
});
