import { describe, expect, it } from "../../helpers/vitest.js";
import { DUSK_FOG_SHARE, FALLBACK_HOUR, daylightAt, duskGlow, daylightNow, hourOfDay, sunElevation } from "../../../ville/js/render/daylight.js";
describe("lumière du jour", () => {
    it("APP-011: l'éclairage suit l'heure locale réelle de l'utilisateur", () => {
        const midi = daylightNow(() => new Date(2026, 10, 3, 12, 0));
        const nuit = daylightNow(() => new Date(2026, 10, 3, 0, 0));
        expect(midi.sunIntensity).toBeGreaterThan(nuit.sunIntensity);
        expect(midi.hemiIntensity).toBeGreaterThan(nuit.hemiIntensity);
        // Le ciel de midi est plus clair que celui de la nuit, sur les trois canaux.
        expect(midi.skyColor).toBeGreaterThan(nuit.skyColor);
        // Le brouillard prend la teinte de l'horizon, plus claire que le zénith le jour ; la lune est froide.
        expect(midi.fogColor).toBe(midi.horizonColor);
        expect(DUSK_FOG_SHARE).toBeLessThan(0.5);
        expect(midi.horizonColor & 0xff).toBeGreaterThan(midi.zenithColor & 0xff);
        expect(nuit.sunColor & 0xff).toBeGreaterThan(nuit.sunColor >> 16);
    });
    it("APP-011: l'heure décimale vient de l'horloge locale, minutes comprises", () => {
        expect(hourOfDay(new Date(2026, 10, 3, 7, 30))).toBe(7.5);
        expect(hourOfDay(new Date(2026, 10, 3, 18, 0))).toBe(18);
    });
    it("APP-011: une heure illisible retombe sur le repli, jamais sur une ville noire", () => {
        expect(hourOfDay(new Date(Number.NaN))).toBe(FALLBACK_HOUR);
        const repli = daylightNow(() => new Date(Number.NaN));
        expect(repli).toEqual(daylightAt(FALLBACK_HOUR));
        expect(repli.sunIntensity).toBeGreaterThan(1);
    });
    it("APP-011: le soleil monte du lever au zénith et redescend au coucher", () => {
        expect(sunElevation(6)).toBeCloseTo(0);
        expect(sunElevation(12)).toBeCloseTo(1);
        expect(sunElevation(18)).toBeCloseTo(0);
        expect(sunElevation(0)).toBeCloseTo(-1);
        expect(daylightAt(8).sun.x).toBeGreaterThan(daylightAt(16).sun.x);
    });
    it("APP-011: la lumière reste toujours au-dessus de la ville, même la nuit", () => {
        for (let hour = 0; hour <= 24; hour += 0.5) {
            const light = daylightAt(hour);
            expect(light.sun.y).toBeGreaterThan(0);
            expect(light.sunIntensity).toBeGreaterThan(0);
            expect(light.hemiIntensity).toBeGreaterThan(0);
        }
    });
    it("APP-011: la nuit commence quand le soleil passe sous l'horizon, et finit à son lever", () => {
        expect([daylightAt(12).night, daylightAt(6.5).night, daylightAt(17.5).night]).toEqual([false, false, false]);
        expect([daylightAt(18.5).night, daylightAt(0).night, daylightAt(5.5).night]).toEqual([true, true, true]);
    });
    it("APP-011: au lever et au coucher, l'horizon rougeoie ; ni en plein jour ni en pleine nuit", () => {
        expect(duskGlow(0.05)).toBeGreaterThan(0.6);
        expect(duskGlow(1)).toBe(0);
        expect(duskGlow(-1)).toBe(0);
        const red = (hex) => hex >> 16, blue = (hex) => hex & 0xff;
        const dusk = daylightAt(17.8);
        expect(red(dusk.horizonColor) - blue(dusk.horizonColor)).toBeGreaterThan(40);
        expect(red(daylightAt(12).horizonColor) - blue(daylightAt(12).horizonColor)).toBeLessThan(0);
        // Le brouillard ne garde qu'une part de l'orangé : la ville n'est pas noyée dans la teinte du ciel.
        expect(red(dusk.fogColor) - blue(dusk.fogColor)).toBeLessThan((red(dusk.horizonColor) - blue(dusk.horizonColor)) / 2);
    });
});

