import { BackSide } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { daylightAt } from "../../../ville/js/render/daylight.js";
import { SKY_NAME, SKY_RADIUS_M, ZENITH_FROM, buildSky, paintSky, zenithShare } from "../../../ville/js/render/sky.js";
describe("ciel en dégradé", () => {
    it("APP-011: l'horizon garde sa couleur, le zénith est atteint dès ZENITH_FROM, rien ne change sous l'horizon", () => {
        expect(zenithShare(-0.5)).toBe(0);
        expect(zenithShare(0)).toBe(0);
        expect(zenithShare(ZENITH_FROM / 2)).toBeGreaterThan(0.5);
        expect(zenithShare(ZENITH_FROM)).toBe(1);
        expect(zenithShare(1)).toBe(1);
    });
    it("APP-011: une voûte vue de l'intérieur, sans brouillard, derrière tout, sous la portée de la caméra", () => {
        const sky = buildSky(daylightAt(12));
        expect(sky.name).toBe(SKY_NAME);
        expect(sky.material.side).toBe(BackSide);
        expect(sky.material.fog).toBe(false);
        expect(sky.material.depthWrite).toBe(false);
        expect(SKY_RADIUS_M).toBeLessThan(1000);
        // Le sommet le plus haut a la teinte du zénith (plus bleue que l'horizon), le plus bas celle de l'horizon.
        const colors = sky.geometry.getAttribute("color");
        const top = 0;
        const bottom = colors.count - 1;
        expect(colors.getX(top)).toBeLessThan(colors.getX(bottom));
        const night = paintSky(sky, daylightAt(0)).geometry.getAttribute("color");
        expect(night.getZ(top)).toBeLessThan(colors.getZ(top) + 1);
        expect(night.getZ(bottom)).toBeLessThan(0.3);
    });
});
