import { describe, expect, it } from "../../helpers/vitest.js";
import { LABEL_SIZE, LABEL_TEXT, labelCanvas, labelTexture } from "../../../ville/js/pc/label.js";
// un faux document : le canevas note ce qu'on y dessine
const fakeDoc = () => {
    const calls = [];
    const ctx = new Proxy({}, { get: (_, k) => (k === "calls" ? calls : (...a) => calls.push([k, ...a])), set: (_, k, v) => { calls.push(["set", k, v]); return true; } });
    return { calls, createElement: (tag) => ({ tag, getContext: () => ctx }) };
};
describe("inscription du sac et étiquette", () => {
    it("le nom par défaut est « drwil » : blanc, centré, sur une plaque sombre aux coins arrondis qui garde la lecture de jour", () => {
        const doc = fakeDoc(), c = labelCanvas(doc);
        expect(LABEL_TEXT).toBe("drwil");
        expect(c.width).toBe(LABEL_SIZE.w); expect(c.height).toBe(LABEL_SIZE.h);
        const set = doc.calls.filter((x) => x[0] === "set").map(([, k, v]) => [k, v]);
        expect(set.some(([k, v]) => k === "textAlign" && v === "center")).toBe(true); expect(set.some(([k, v]) => k === "fillStyle" && v === "#ffffff")).toBe(true);
        expect(set[0][0]).toBe("fillStyle"); expect(set[0][1]).toMatch(/^#1b1b1b/);   // la plaque d'abord
        expect(doc.calls.some((x) => x[0] === "roundRect")).toBe(true); expect(doc.calls.some((x) => x[0] === "fill")).toBe(true);
        expect(doc.calls.find((x) => x[0] === "fillText").slice(1, 2)).toEqual(["drwil"]);
    });
    it("un autre nom, et la texture porte ce canevas", () => {
        const doc = fakeDoc(), t = labelTexture(doc, "Ley");
        expect(doc.calls.find((x) => x[0] === "fillText")[1]).toBe("Ley");
        expect(t.image.tag).toBe("canvas"); expect(t.colorSpace).toBe("srgb");
        expect(labelTexture(fakeDoc()).image.width).toBe(LABEL_SIZE.w);
    });
});
