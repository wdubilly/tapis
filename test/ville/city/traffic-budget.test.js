import { Window } from "happy-dom";
import { InstancedMesh, Mesh, PerspectiveCamera } from "three";
import { describe, expect, it } from "../../helpers/vitest.js";
import { settingsOf, sceneOptionsOf } from "../../../ville/js/render/profiles.js";
import { withCanvasContext } from "../doubles/canvas-double.js";
import { cityFor, CATALOG, loadCity } from "../../../ville/js/city/cities.js";
// les villes sont chargées à la demande : toutes ici, avant les tests
await Promise.all(CATALOG.map((e) => loadCity(e.itinerary)));
import { createSouqScene } from "../../../ville/js/city/souq.js";
import { MAX_TRAFFIC_MODELS } from "../../../ville/js/city/traffic-pack.js";
// Les budgets de rendu provisoires d'APP-006 : 150 appels de rendu et 500 000 triangles par image.
const BUDGET = { calls: 150, triangles: 500_000 };
const page = () => {
    const doc = withCanvasContext(new Window().document);
    const app = Object.assign(doc.createElement("div"), { id: "app" });
    app.dataset["route"] = "doha-souq-waqif";
    doc.body.append(app);
    return doc;
};
const measure = (root) => {
    const total = { calls: 0, triangles: 0 };
    root.traverse((o) => {
        if (!(o instanceof Mesh))
            return;
        const g = o.geometry;
        const perInstance = (g.index?.count ?? g.getAttribute("position").count) / 3;
        total.calls += 1;
        total.triangles += perInstance * (o instanceof InstancedMesh ? o.count : 1);
    });
    return total;
};
describe("budgets de rendu de la ville vivante", () => {
    it("APP-006 APP-014: au souk, profil le plus riche, les figurants restent dans les budgets, relevés avant et après", async () => {
        const options = sceneOptionsOf(settingsOf("qualite"));
        const without = measure(createSouqScene(page(), cityFor("doha-souq-waqif"), { ...options, traffic: false }).osm);
        const scene = createSouqScene(page(), cityFor("doha-souq-waqif"), { ...options, traffic: true });
        await scene.trafficReady;
        // la foule se compose autour du marcheur avant chaque image
        const camera = new PerspectiveCamera();
        for (const mesh of scene.osm.getObjectByName("figurants").children)
            mesh.onBeforeRender({}, {}, camera);
        const withTraffic = measure(scene.osm);
        const added = { calls: withTraffic.calls - without.calls, triangles: withTraffic.triangles - without.triangles };
        expect(added.calls).toBeGreaterThan(0);
        expect(added.calls).toBeLessThanOrEqual(MAX_TRAFFIC_MODELS);
        expect(withTraffic.calls).toBeLessThanOrEqual(BUDGET.calls);
        expect(withTraffic.triangles).toBeLessThanOrEqual(BUDGET.triangles);
    });
});
