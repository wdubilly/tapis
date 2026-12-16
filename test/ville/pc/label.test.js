import { describe, expect, it } from "../../helpers/vitest.js";
import { LABEL_SIZE, LABEL_TEXT, labelCanvas, labelTexture } from "../../../ville/js/pc/label.js";
// un faux document : le canevas note ce qu'on y dessine
const fakeDoc = () => {
    const calls = [];
    const ctx = new Proxy({}, { get: (_, k) => (k === "calls" ? calls : (...a) => calls.push([k, ...a])), set: (_, k, v) => { calls.push(["set", k, v]); return true; } });
    return { calls, createElement: (tag) => ({ tag, getContext: () => ctx }) };
};
describe("inscription du sac", () => {
    it("le nom est « drwil », dessiné blanc cerclé de sombre au centre d'un canevas transparent", () => {
        const doc = fakeDoc(), c = labelCanvas(doc);
        expect(LABEL_TEXT).toBe("drwil");
        expect(c.width).toBe(LABEL_SIZE.w); expect(c.height).toBe(LABEL_SIZE.h);
        const set = Object.fromEntries(doc.calls.filter((x) => x[0] === "set").map(([, k, v]) => [k, v]));
        expect(set.textAlign).toBe("center"); expect(set.fillStyle).toBe("#ffffff");
        expect(doc.calls.filter((x) => x[0] === "strokeText")[0].slice(1)).toEqual(["drwil", LABEL_SIZE.w / 2, LABEL_SIZE.h / 2]);
        expect(doc.calls.filter((x) => x[0] === "fillText")[0].slice(1)).toEqual(["drwil", LABEL_SIZE.w / 2, LABEL_SIZE.h / 2]);
        expect(labelCanvas(fakeDoc(), "x").width).toBe(LABEL_SIZE.w);
    });
    it("la texture porte ce canevas", () => {
        const t = labelTexture(fakeDoc());
        expect(t.image.tag).toBe("canvas"); expect(t.colorSpace).toBe("srgb");
    });
});
