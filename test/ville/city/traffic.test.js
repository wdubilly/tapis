import { Plane } from "three";
import { Window } from "happy-dom";
import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { bundledCatalogue } from "../../../ville/js/city/traffic-assets.js";
import { createPath } from "../../../ville/js/route/path.js";
import { withCanvasContext } from "../doubles/canvas-double.js";
import { createSouqScene, setCityOpacity } from "../../../ville/js/city/souq.js";
import { MAX_STRETCH, buildTraffic, scaleOf } from "../../../ville/js/city/traffic.js";
import { loadBundledModels } from "../../../ville/js/city/traffic-assets.js";
import { KERB_LIFT_M } from "../../../ville/js/city/walkways.js";
const souq = {
    origin: [51.53, 25.29],
    route: createPath([{ x: 0, z: 0 }, { x: 0, z: -600 }]),
    palette: { ground: 0x808080, road: 0x202020, buildings: [0xff0000] },
    roads: [
        { highway: "primary", id: 3, sidewalk: "both", points: [{ x: 30, z: 0 }, { x: 30, z: -600 }] },
        { highway: "pedestrian", id: 4, points: [{ x: -20, z: 0 }, { x: -20, z: -600 }] },
    ],
    areas: [],
    hedges: [],
    props: [],
    buildings: [],
};
const page = (route = "doha-souq-waqif") => {
    const doc = withCanvasContext(new Window().document);
    const app = Object.assign(doc.createElement("div"), { id: "app" });
    app.dataset["route"] = route;
    doc.body.append(app);
    return doc;
};
const SHADOWS = "ombres-figurants";
const meshesOf = (scene) => (scene.osm.getObjectByName("figurants")?.children ?? []).filter((m) => m.name !== SHADOWS);
const render = (mesh, camera = new PerspectiveCamera()) => {
    mesh.onBeforeRender({}, {}, camera, mesh.geometry, mesh.material, null);
};
describe("ville vivante dans la scène", () => {
    it("APP-014: les figurants du souk sont préparés, un maillage instancié par modèle, compte écrit sur la page", async () => {
        const doc = page();
        const scene = createSouqScene(doc, souq, { traffic: true, maxVehicles: 5, maxPedestrians: 7 });
        await scene.trafficReady;
        const meshes = meshesOf(scene);
        expect(meshes.length).toBeGreaterThan(1);
        expect(new Set(meshes.map((m) => m.geometry)).size).toBe(meshes.length);
        const shown = (z) => {
            const camera = new PerspectiveCamera();
            camera.position.z = z;
            camera.updateMatrixWorld();
            for (const m of meshes) render(m, camera);
            return meshes.reduce((sum, m) => sum + m.count, 0);
        };
        expect(meshes.reduce((sum, m) => sum + m.count, 0)).toBe(0);
        // autour du marcheur, le plafond du profil, où qu'il soit sur la boucle ; plus loin que la ville, personne
        for (const z of [-150, -300, -450]) {
            expect(shown(z)).toBeGreaterThan(3);
            expect(shown(z)).toBeLessThanOrEqual(12);
        }
        // Les piétons des trottoirs marchent sur le dessus du trottoir en relief ; les véhicules restent sur la chaussée.
        shown(-300);
        const heights = new Set(meshes.flatMap((m) => Array.from({ length: m.count }, (_, i) => new Vector3().setFromMatrixPosition(m.getMatrixAt(i, new Matrix4()) ?? new Matrix4()).y)));
        expect([...heights].sort()).toEqual([0, Math.fround(KERB_LIFT_M)]);
        // Chaque figurant montré a son ombre de contact sous lui ; les places libres sont vides (échelle nulle).
        const shadows = scene.osm.getObjectByName("figurants").getObjectByName(SHADOWS);
        const onScreen = meshes.reduce((sum, m) => sum + m.count, 0);
        const scales = Array.from({ length: shadows.count }, (_, i) => new Vector3().setFromMatrixScale(shadows.getMatrixAt(i, new Matrix4()) ?? new Matrix4()).x);
        expect(scales.filter((x) => x > 0)).toHaveLength(onScreen);
        expect(Math.min(...scales.filter((x) => x > 0))).toBeGreaterThan(0.1);
        expect(shown(5000)).toBe(0);
        expect(doc.getElementById("app")?.dataset["figurants"]).toMatch(/^\d+ véhicules · \d+ piétons$/);
    });
    it("APP-014: décochée, la scène n'en contient aucun ; cochée, toute ville a les siens, page d'accueil du casque ou pas (gen-11)", async () => {
        for (const doc of [page(), withCanvasContext(new Window().document)]) {
            const scene = createSouqScene(doc, souq);
            await scene.trafficReady;
            expect(scene.osm.getObjectByName("figurants")).toBeUndefined();
        }
        const scene = createSouqScene(withCanvasContext(new Window().document), { ...souq, origin: [73.857, 18.517] }, { traffic: true });
        await scene.trafficReady;
        expect(meshesOf(scene).length).toBeGreaterThan(1);
    });
    it("APP-014: un fichier de modèles illisible est refusé avec sa raison, la ville reste sans figurant", async () => {
        const doc = page();
        const scene = createSouqScene(doc, souq, { traffic: true, trafficModels: () => Promise.resolve({ models: [] }) });
        await scene.trafficReady;
        expect(meshesOf(scene)).toEqual([]);
        expect(doc.getElementById("app")?.dataset["figurants"]).toBe("refusés : Error: aucun modèle de figurant");
        const thrown = buildTraffic(page(), souq, { caps: { vehicles: 1, pedestrians: 1 }, catalogue: bundledCatalogue, loadModels: () => Promise.reject(new Error("réseau")) });
        await thrown.ready;
        const quiet = buildTraffic(withCanvasContext(new Window().document), souq, { caps: { vehicles: 1, pedestrians: 1 }, catalogue: bundledCatalogue, loadModels: loadBundledModels });
        await quiet.ready;
        expect(quiet.group.children.length).toBeGreaterThan(0);
    });
    it("APP-014: avant chaque image ils avancent, et près de l'utilisateur ils sont retirés de l'image ; le fondu de la ville s'y applique", async () => {
        let t = 0;
        const doc = page();
        const traffic = buildTraffic(doc, souq, { caps: { vehicles: 3, pedestrians: 3 }, catalogue: bundledCatalogue, loadModels: loadBundledModels, now: () => t });
        await traffic.ready;
        const matrix = new Matrix4();
        const camera = new PerspectiveCamera();
        camera.position.set(0, 0, -300);
        camera.updateMatrixWorld();
        for (const m of traffic.group.children) render(m, camera);
        const mesh = traffic.group.children.find((m) => m.count > 0);
        mesh.getMatrixAt(0, matrix);
        const start = new Vector3().setFromMatrixPosition(matrix);
        t = 2;
        render(mesh, camera);
        mesh.getMatrixAt(0, matrix);
        expect(new Vector3().setFromMatrixPosition(matrix).distanceTo(start)).toBeGreaterThan(0.5);
        expect(mesh.instanceMatrix.version).toBeGreaterThan(0);
        // L'utilisateur juste sur le figurant : il est retiré de l'image.
        const at = new Vector3().setFromMatrixPosition(matrix);
        camera.position.copy(at);
        camera.updateMatrixWorld();
        render(mesh, camera);
        for (let i = 0; i < mesh.count; i++) {
            mesh.getMatrixAt(i, matrix);
            expect(new Vector3().setFromMatrixPosition(matrix).distanceTo(at)).toBeGreaterThan(9);
        }
        const scene = createSouqScene(page(), souq, { traffic: true });
        await scene.trafficReady;
        setCityOpacity(scene.world, 0.4, [new Plane()]);
        for (const m of meshesOf(scene))
            expect(m.material).toMatchObject({ opacity: 0.4, transparent: true });
        // L'horloge réelle par défaut : la mise à jour avant l'image ne dépend d'aucune doublure.
        render(meshesOf(scene)[0]);
        expect(meshesOf(scene)[0]?.instanceMatrix.version).toBeGreaterThan(0);
    });
    it("APP-014: le modèle prend la hauteur de son gabarit, longueur et largeur au plus près sans trop le déformer", () => {
        const agent = { gabarit: { longueurM: 4, largeurM: 0.5, hauteurM: 2 } };
        expect(scaleOf(agent, { x: 1, y: 1, z: 2 })).toEqual(new Vector3(2 / MAX_STRETCH, 2, 2));
        expect(scaleOf(agent, { x: 1, y: 1, z: 0.5 })).toEqual(new Vector3(2 / MAX_STRETCH, 2, 2 * MAX_STRETCH));
    });
});
