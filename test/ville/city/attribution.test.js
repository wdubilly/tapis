import { Window } from "happy-dom";
import { describe, expect, it, vi } from "../../helpers/vitest.js";
import { createAttributionLabel } from "../../../ville/js/city/attribution.js";
import { withCanvasContext } from "../doubles/canvas-double.js";
function docWithContext(context) {
    return withCanvasContext(new Window().document, context);
}
describe("mentions de données dans le casque", () => {
    it("APP-003: dessine la mention sur un panneau placé devant l'utilisateur", () => {
        const context = { fillRect: vi.fn(), fillText: vi.fn() };
        const { mesh } = createAttributionLabel(docWithContext(context));
        expect(context.fillText).toHaveBeenCalledWith("© contributeurs OpenStreetMap", 512, 64, 1000);
        expect(mesh.name).toBe("attribution");
        expect(mesh.position.z).toBeLessThan(0);
    });
    it("APP-003: redessine le panneau quand le texte change, entier et comprimé s'il est long", () => {
        const context = { fillRect: vi.fn(), fillText: vi.fn() };
        const label = createAttributionLabel(docWithContext(context), "© A");
        label.setText("© A · Google · Landsat / Copernicus");
        expect(context.fillText).toHaveBeenLastCalledWith("© A · Google · Landsat / Copernicus", 512, 64, 1000);
    });
    it("dit pourquoi la mention ne peut pas être dessinée", () => {
        expect(() => createAttributionLabel(docWithContext(null))).toThrow("Canvas 2D indisponible");
    });
});
describe("panneau secondaire", () => {
    it("se nomme et se place à la hauteur demandée (message d'arrivée)", () => {
        const { mesh } = createAttributionLabel(docWithContext({ fillRect: vi.fn(), fillText: vi.fn() }), "Arrivée", { name: "arrivee", y: 1.6 });
        expect(mesh.name).toBe("arrivee");
        expect(mesh.position.y).toBe(1.6);
    });
});
