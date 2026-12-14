import { describe, expect, it } from "../../helpers/vitest.js";
import { HORIZON, H_FOV_DEG, MAX_V_FOV_DEG, MIN_V_FOV_DEG, frameFor } from "../../../ville/js/pc/frame.js";
const RAD = Math.PI / 180;
// champ horizontal réellement vu, d'après le champ vertical visible et le format
const hfov = (f, w, h) => 2 * Math.atan(Math.tan((f.visible / 2) * RAD) * w / h) / RAD;
// place de l'horizon dans l'image montrée : le centre de l'image entière, vu depuis le haut de la fenêtre
const horizon = (f, h) => (f.fullH / 2 - f.offY) / h;
describe("cadrage de la vue de ville", () => {
    it("la rue garde sa largeur : même champ horizontal en paysage et en portrait", () => {
        expect(hfov(frameFor(1280, 1000), 1280, 1000)).toBeCloseTo(H_FOV_DEG);
        expect(hfov(frameFor(390, 520), 390, 520)).toBeCloseTo(H_FOV_DEG);
    });
    it("bornes du champ vertical : ni trop serré (très large), ni déformé (très étroit)", () => {
        expect(frameFor(3000, 400).visible).toBe(MIN_V_FOV_DEG);
        expect(frameFor(360, 640).visible).toBe(MAX_V_FOV_DEG);
    });
    it("horizon abaissé par décentrement : à HORIZON de la hauteur, la caméra reste droite", () => {
        for (const [w, h] of [[360, 640], [1280, 720]]) {
            const f = frameFor(w, h);
            expect(horizon(f, h)).toBeCloseTo(HORIZON);
            expect(f.aspect).toBeCloseTo(w / f.fullH);
            // l'image entière est plus haute : son champ couvre le champ visible décentré
            expect(Math.tan((f.fov / 2) * RAD) * h / f.fullH).toBeCloseTo(Math.tan((f.visible / 2) * RAD));
        }
    });
    it("taille nulle (cadre pas encore affiché) : un cadrage valide quand même", () => {
        const f = frameFor(0, 0);
        expect(Number.isFinite(f.fov) && f.fov > 0).toBe(true);
    });
});
