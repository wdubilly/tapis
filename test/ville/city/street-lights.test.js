import { KERB_LIFT_M } from "../../../ville/js/city/walkways.js";
import { Plane } from "three";
import { Window } from "happy-dom";
import { AddEquation, CustomBlending, Matrix4, Mesh, OneFactor, Vector3, ZeroFactor } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { createPath } from "../../../ville/js/route/path.js";
import { startAmbience } from "../../../ville/js/xr/ambience.js";
import { withCanvasContext } from "../doubles/canvas-double.js";
import { LANTERN_AT_M, furnitureParts } from "../../../ville/js/city/furniture.js";
import { MAX_CITY_MESHES, createSouqScene, setCityOpacity } from "../../../ville/js/city/souq.js";
import { HALO_CORE, HALO_LIFT_M, HALO_RADIUS_M, STREET_LIGHTS_NAME, buildStreetLights, haloGeometry, lampMatrix } from "../../../ville/js/city/street-lights.js";
const route = createPath([{ x: 0, z: 0 }, { x: 0, z: -600 }]);
const souq = {
    origin: [51.5, 25.3],
    route,
    palette: { ground: 0x808080, road: 0x202020, buildings: [0xff0000] },
    roads: [{ highway: "tertiary", id: 3, points: [{ x: 0, z: 0 }, { x: 0, z: -600 }] }],
    areas: [],
    hedges: [],
    props: [{ kind: "lamp", source: "osm", at: { x: 5, z: -10 }, yaw: 0.4 }, { kind: "bench", source: "osm", at: { x: 6, z: -12 } }],
    buildings: [],
};
const doc = () => withCanvasContext(new Window().document);
const lightsOf = (group) => group.getObjectByName(STREET_LIGHTS_NAME);
const at = (hour) => () => new Date(2026, 10, 5, hour, 0);
const ambience = (scene, hour) => startAmbience({ scene, target: "casque", fog: false, soundPct: 0, now: at(hour), window: null });
describe("lanternes allumées la nuit", () => {
    it("APP-011: chaque lampadaire dessiné, du relevé comme produit, a sa lanterne et son halo, en deux maillages sans aucune lumière", () => {
        const { osm, furnitureSources } = createSouqScene(doc(), souq);
        const lights = lightsOf(osm);
        const [lanterns, halos] = lights.children;
        const lamps = furnitureSources.generated + 1;
        expect(lights.userData["count"]).toBe(lamps);
        expect(lanterns?.count).toBe(lamps);
        expect(halos?.count).toBe(lamps);
        let sources = 0;
        lights.traverse((o) => {
            if ("isLight" in o)
                sources++;
        });
        expect(sources).toBe(0);
        let meshes = 0;
        osm.traverse((o) => {
            if (o instanceof Mesh)
                meshes++;
        });
        expect(meshes).toBeLessThanOrEqual(MAX_CITY_MESHES);
    });
    it("APP-011: la lanterne allumée est à la place de celle du mât, le halo au sol juste dessous", () => {
        const lamp = { at: { x: 5, z: -10 }, yaw: 0.4 };
        const group = buildStreetLights([lamp]);
        const [lanterns, halos] = group.children;
        const placed = new Matrix4();
        lanterns.getMatrixAt(0, placed);
        lampMatrix(lamp).elements.forEach((value, i) => { expect(placed.elements[i]).toBeCloseTo(value, 5); });
        // La lueur est au bout du bras du modèle : sous son sommet, à moins de 30 cm de son extrémité côté chaussée.
        lanterns.geometry.computeBoundingBox();
        const glow = lanterns.geometry.boundingBox.getCenter(new Vector3());
        const [model] = furnitureParts({ kind: "lamp", source: "osm", at: { x: 0, z: 0 } }, 0);
        model.computeBoundingBox();
        const tip = model.boundingBox.max;
        expect(Math.abs(glow.z - (tip.z - 0.2))).toBeLessThan(0.3);
        expect(glow.y).toBeLessThan(tip.y);
        expect(glow.y).toBeGreaterThan(tip.y - 0.4);
        halos.geometry.computeBoundingBox();
        const halo = halos.geometry.boundingBox;
        // Juste au-dessus du trottoir en relief, que le halo doit éclairer.
        expect(halo?.max.y).toBeCloseTo(HALO_LIFT_M);
        expect(HALO_LIFT_M).toBeGreaterThan(KERB_LIFT_M);
        expect((halo?.max.z ?? 0) - LANTERN_AT_M.z).toBeCloseTo(HALO_RADIUS_M);
    });
    it("APP-001: le halo éclaircit le sol sans jamais toucher à l'alpha de l'image, donc sans rien masquer du réel", () => {
        const halos = buildStreetLights([]).getObjectByName("halos");
        const material = halos.material;
        expect(material.blending).toBe(CustomBlending);
        expect(material.blendEquation).toBe(AddEquation);
        expect(material.blendDst).toBe(OneFactor);
        expect([material.blendSrcAlpha, material.blendDstAlpha]).toEqual([ZeroFactor, OneFactor]);
        expect(material.depthWrite).toBe(false);
        expect(halos.renderOrder).toBeGreaterThan(0);
        const colors = haloGeometry().getAttribute("color");
        expect(colors.getX(0)).toBeCloseTo(((HALO_CORE >> 16) & 0xff) / 255);
        expect(colors.getX(colors.count - 1)).toBe(0);
    });
    it("APP-011: la nuit, soleil sous l'horizon, les lanternes brillent ; le jour, elles sont éteintes", () => {
        const night = createSouqScene(doc(), souq);
        expect(lightsOf(night.osm).visible).toBe(false);
        expect(ambience(night.scene, 23).lanterns).toBe("allumées");
        expect(lightsOf(night.osm).visible).toBe(true);
        const day = createSouqScene(doc(), souq);
        expect(ambience(day.scene, 12).lanterns).toBe("éteintes");
        expect(lightsOf(day.osm).visible).toBe(false);
        expect(ambience(day.scene, 5).lanterns).toBe("allumées");
        expect(ambience(day.scene, 19).lanterns).toBe("allumées");
        expect(ambience(day.scene, 7).lanterns).toBe("éteintes");
    });
    it("APP-011: le moteur peut préparer une variante sans lanternes, les mâts restent présents", () => {
        const page = doc();
        expect(lightsOf(createSouqScene(page, souq).osm)).toBeDefined();
        const off = createSouqScene(page, souq, { streetLights: false });
        expect(lightsOf(off.osm)).toBeUndefined();
        expect(ambience(off.scene, 23).lanterns).toBe("absentes");
        expect(lightsOf(createSouqScene(doc(), souq, { streetLights: false }).osm)).toBeUndefined();
        expect(lightsOf(createSouqScene(page, souq, { streetLights: true }).osm)).toBeDefined();
    });
    it("APP-001: les lanternes et leurs halos s'effacent avec la ville tête baissée et sont découpés dans la zone tapis", () => {
        const { world, osm } = createSouqScene(doc(), souq);
        const planes = [new Plane()];
        setCityOpacity(world, 0.3, planes);
        for (const mesh of lightsOf(osm).children) {
            const material = mesh.material;
            expect([material.transparent, material.opacity]).toEqual([true, 0.3]);
            expect(material.clippingPlanes).toBe(planes);
        }
        setCityOpacity(world, 0, planes);
        expect(world.visible).toBe(false);
    });
});
