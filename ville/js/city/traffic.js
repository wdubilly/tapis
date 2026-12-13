// La ville vivante dans la scène (APP-014) : le groupe « figurants », un maillage instancié par modèle (un appel de rendu
// chacun), mis à jour avant chaque image d'après l'horloge et la position de l'utilisateur. Il est dans la ville : fondu tête
// baissée, vignette et découpe de la zone tapis s'y appliquent comme au reste (APP-001).
import { Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { KERB_LIFT_M } from "./walkways.js";
import { figurantsKeyOf } from "./region-palette.js";
import { toonMaterial } from "./toon.js";
import { readCatalogue } from "./traffic-catalog.js";
import { createCrowd, poolCaps } from "./crowd.js";
import { readTrafficPack } from "./traffic-pack.js";
import { planTraffic } from "./traffic-rule.js";
import { codeModels } from "./traffic-shapes.js";
import { walker } from "./walk-cycle.js";
/** Écart maximal entre l'échelle verticale (la hauteur du gabarit fait foi) et les horizontales : un modèle n'est jamais trop déformé. */
export const MAX_STRETCH = 1.6;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
/** L'échelle qui amène un modèle à son gabarit : la hauteur exacte, la longueur et la largeur au plus près sans trop déformer. */
export function scaleOf(agent, size) {
    const y = agent.gabarit.hauteurM / size.y;
    return new Vector3(clamp(agent.gabarit.largeurM / size.x, y / MAX_STRETCH, y * MAX_STRETCH), y, clamp(agent.gabarit.longueurM / size.z, y / MAX_STRETCH, y * MAX_STRETCH));
}
function instanced(name, model, agents, group, now, crowd, caps) {
    const onRoad = agents[0].lieu === "chaussee";
    const room = Math.min(agents.length, onRoad ? caps.vehicles : caps.pedestrians);
    const walk = onRoad ? undefined : walker(model, room); // un piéton marche, un véhicule roule
    const mesh = new InstancedMesh(model.geometry, walk?.material ?? toonMaterial({ vertexColors: true }), room);
    // Les figurants sont répartis dans toute la ville : la boîte du modèle seul ne dit pas où ils sont.
    mesh.frustumCulled = false;
    mesh.count = 0; // la foule se compose à la première image
    const scales = new Map(agents.map((a) => [a, scaleOf(a, model.size)]));
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const user = new Vector3();
    const grown = new Vector3();
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
        camera.getWorldPosition(user);
        group.worldToLocal(user);
        const t = now();
        const shown = crowd.at(t, { x: user.x, z: user.z }).get(name) ?? [];
        shown.forEach(({ agent, pose, grow }, i) => {
            turn.setFromEuler(new Euler(0, pose.yaw, 0));
            // Les piétons des trottoirs marchent sur le dessus du trottoir en relief, pas à sa base.
            matrix.compose(new Vector3(pose.x, agent.lieu === "trottoir" ? KERB_LIFT_M : 0, pose.z), turn, grown.copy(scales.get(agent)).multiplyScalar(grow));
            mesh.setMatrixAt(i, matrix);
            walk?.step(i, agent.startM + agent.speedMs * t);
        });
        mesh.count = shown.length;
        mesh.instanceMatrix.needsUpdate = true;
    };
    return mesh;
}
/** Le groupe des figurants (vide d'abord), rempli quand les modèles sont lus ; le compte, ou la raison d'un refus, est écrit sur la page. */
export function buildTraffic(doc, souq, options) {
    const group = new Group();
    group.name = "figurants";
    const page = doc.getElementById("app");
    const write = (text) => {
        group.userData["summary"] = text;
        if (page)
            page.dataset["figurants"] = text;
    };
    const start = performance.now() / 1000;
    const now = options.now ?? (() => performance.now() / 1000 - start);
    const ready = (async () => {
        const catalogue = readCatalogue(options.catalogue);
        const pack = new Map([...readTrafficPack(await options.loadModels()), ...codeModels()]);
        const agents = planTraffic(souq.roads, souq.buildings, souq.route, catalogue, figurantsKeyOf(souq.origin), new Set(pack.keys()), poolCaps(options.caps, souq.route.lengthM));
        const crowd = createCrowd(agents, options.caps);
        const byModel = new Map();
        for (const agent of agents)
            byModel.set(agent.model, [...(byModel.get(agent.model) ?? []), agent]);
        const meshes = [...byModel].map(([name, list]) => instanced(name, pack.get(name), list, group, now, crowd, options.caps));
        group.add(...meshes);
        const vehicles = agents.filter((a) => a.lieu === "chaussee").length;
        write(`${String(vehicles)} véhicules · ${String(agents.length - vehicles)} piétons`);
    })().catch((error) => {
        write(`refusés : ${String(error)}`);
    });
    return { group, ready };
}
