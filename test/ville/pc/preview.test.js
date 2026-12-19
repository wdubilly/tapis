import { describe, expect, it } from "../../helpers/vitest.js";
import { STYLES } from "../../../ville/js/pc/walker.js";
import { PREVIEW, TURN_S, avatarPreview } from "../../../ville/js/pc/preview.js";
// un faux moteur de rendu : il note ce qu'on lui demande, et garde la boucle d'animation pour la faire tourner à la main
const fakeRenderer = () => { const r = { calls: [], loop: null, ratio: 1,
    setPixelRatio: (v) => { r.ratio = v; }, getPixelRatio: () => r.ratio, setSize: (w, h) => r.calls.push(["size", w, h]),
    setAnimationLoop: (f) => { r.loop = f; }, render: () => r.calls.push(["render"]), dispose: () => r.calls.push(["dispose"]), forceContextLoss: () => r.calls.push(["lost"]) }; return r; };
const fakeDoc = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
const REAL = PREVIEW.make;
describe("aperçu de mon avatar", () => {
    it("le personnage marche sur place et fait un tour complet en TURN_S secondes ; le canevas est mis à sa taille une fois", () => {
        const r = fakeRenderer(), canvas = { clientWidth: 200, clientHeight: 240, width: 0, ownerDocument: fakeDoc };
        PREVIEW.make = () => r; globalThis.devicePixelRatio = 3;
        const p = avatarPreview(canvas, STYLES.ley, "Ley");
        expect(r.ratio).toBe(2);
        const t0 = performance.now();
        r.loop(t0); expect(r.calls.filter((c) => c[0] === "size")).toEqual([["size", 200, 240]]);
        canvas.width = 400; r.loop(t0 + (TURN_S * 1000) / 4);
        expect(r.calls.filter((c) => c[0] === "size")).toHaveLength(1); expect(r.calls.filter((c) => c[0] === "render")).toHaveLength(2);
        p.set({ ...STYLES.drwil, cut: "long" }, ""); r.loop(t0 + 10);
        p.stop(); expect(r.loop).toBe(null); expect(r.calls.slice(-2)).toEqual([["dispose"], ["lost"]]);
    });
    it("un canevas sans taille encore, ni écran à haute densité : rendu quand même", () => {
        const r = fakeRenderer(), canvas = { clientWidth: 0, clientHeight: 0, width: 0, ownerDocument: fakeDoc };
        PREVIEW.make = () => r; delete globalThis.devicePixelRatio;
        const p = avatarPreview(canvas, STYLES.drwil, ""); r.loop(performance.now()); p.stop();
        expect(r.ratio).toBe(1); expect(r.calls).toEqual([["size", 1, 1], ["render"], ["dispose"], ["lost"]]);
    });
    it("le vrai moteur demande WebGL : hors navigateur, il refuse", () => {
        let failed = false; try { REAL({ getContext: () => null, addEventListener() {} }); } catch { failed = true; }
        expect(failed).toBe(true);
    });
});
