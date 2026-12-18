import { describe, expect, it } from "../../helpers/vitest.js";
import { onScreen } from "../../../ville/js/render/onscreen.js";
const el = (isConnected, boxes) => ({ isConnected, getClientRects: () => Array(boxes).fill({}) });
describe("la ville à l'écran", () => {
    it("dessinée seulement si son cadre est dans la page et affiché", () => {
        expect(onScreen(el(true, 1))).toBe(true);
        expect(onScreen(el(true, 0))).toBe(false); // cadre caché (autre écran de l'appli)
        expect(onScreen(el(false, 1))).toBe(false); // écran rangé hors de la page
    });
});
