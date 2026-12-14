import { describe, expect, it } from "../../helpers/vitest.js";
import { GLOW, glowComposer, wantsGlow } from "../../../ville/js/render/glow.js";
import { settingsOf } from "../../../ville/js/render/profiles.js";
describe("halo des lumières la nuit", () => {
    it("seulement la nuit et dans le profil Qualité", () => {
        expect(wantsGlow(settingsOf("qualite"), true)).toBe(true);
        expect(wantsGlow(settingsOf("qualite"), false)).toBe(false);
        expect(wantsGlow(settingsOf("equilibre"), true)).toBe(false);
        expect(wantsGlow(settingsOf("performance"), true)).toBe(false);
    });
    it("la scène, puis le halo à son seuil, puis la sortie", () => {
        const added = [];
        class EffectComposer { constructor(r) { this.r = r; } addPass(p) { added.push(p); } }
        class RenderPass { constructor(s, c) { this.kind = "scene"; this.s = s; this.c = c; } }
        class UnrealBloomPass { constructor(size, strength, radius, threshold) { this.kind = "halo"; this.args = [strength, radius, threshold]; } }
        class OutputPass { constructor() { this.kind = "sortie"; } }
        const composer = glowComposer("rendu", "scène", "caméra", { EffectComposer, RenderPass, UnrealBloomPass, OutputPass });
        expect(composer.r).toBe("rendu");
        expect(added.map((p) => p.kind)).toEqual(["scene", "halo", "sortie"]);
        expect(added[1].args).toEqual([GLOW.strength, GLOW.radius, GLOW.threshold]);
    });
});
