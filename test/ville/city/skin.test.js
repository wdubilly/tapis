import { ACESFilmicToneMapping, BufferGeometry, MeshStandardMaterial, MeshToonMaterial, NoToneMapping } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { DEFAULT_SKIN, SKINS, STYLISE, applySkinRendering, isSkinId, skin, useSkin } from "../../../ville/js/city/skin.js";
import { furnitureParts } from "../../../ville/js/city/furniture.js";
import { buildingMaterial, toonMaterial } from "../../../ville/js/city/toon.js";
/** Un habillage d'essai : surfaces « réalistes », un banc d'une seule pièce, rendu cinéma. */
const other = {
    id: "essai",
    surface: (p) => new MeshStandardMaterial(p),
    furniture: (kind) => (kind === "bench" ? [new BufferGeometry()] : []),
    loadTrees: async () => undefined,
    loadTraffic: async () => ({}),
    toneMapping: ACESFilmicToneMapping,
    exposure: 1.2,
};
describe("habillage de la ville", () => {
    it("le style stylisé est celui par défaut : surfaces toon, mobilier tiré des modèles, couleurs sans retouche", () => {
        expect(DEFAULT_SKIN).toBe("stylise");
        expect(Object.keys(SKINS)).toEqual(["stylise"]);
        expect(skin()).toBe(STYLISE);
        expect(toonMaterial({ vertexColors: true })).toBeInstanceOf(MeshToonMaterial);
        expect(furnitureParts({ kind: "lamp", at: { x: 0, z: 0 } }, 0).length).toBe(1);
        expect(STYLISE.furniture("inconnu")).toEqual([]);
        const renderer = {};
        applySkinRendering(renderer);
        expect(renderer).toEqual({ toneMapping: NoToneMapping, toneMappingExposure: 1 });
    });
    it("un autre habillage change le dessin sans toucher au placement, puis l'on revient au style par défaut", () => {
        expect(useSkin(other)).toBe(other);
        expect(toonMaterial({})).toBeInstanceOf(MeshStandardMaterial);
        // Le motif de fenêtres s'ajoute à n'importe quel matériau de surface.
        expect(buildingMaterial()).toBeInstanceOf(MeshStandardMaterial);
        expect(furnitureParts({ kind: "bench", at: { x: 3, z: 4 } }, 0)).toHaveLength(1);
        const renderer = {};
        applySkinRendering(renderer);
        expect(renderer).toEqual({ toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.2 });
        expect(useSkin("inconnu")).toBe(STYLISE);
        expect(useSkin(null)).toBe(STYLISE);
        expect(useSkin("stylise")).toBe(STYLISE);
        expect(isSkinId("stylise")).toBe(true);
        expect(isSkinId("toString")).toBe(false);
    });
    it("les packs de l'habillage se chargent à la demande : figurants embarqués, arbres (qui demandent une page)", async () => {
        expect(Object.keys(await STYLISE.loadTraffic()).length).toBeGreaterThan(0);
        // Hors navigateur, l'image du pack d'arbres ne se décode pas : le refus le dit, rien n'est chargé à l'import.
        expect(await STYLISE.loadTrees().catch((e) => e.message)).toMatch(/document/);
    });
});
