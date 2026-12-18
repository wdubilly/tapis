// La ville vivante dans la scène (APP-014) : le groupe « figurants », un maillage instancié par modèle (un appel de rendu
// chacun), mis à jour avant chaque image d'après l'horloge et la position de l'utilisateur. Il est dans la ville : fondu tête
// baissée, vignette et découpe de la zone tapis s'y appliquent comme au reste (APP-001).
import { FLAT } from "./terrain.js";
import { Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { KERB_LIFT_M } from "./walkways.js";
import { shadowDisc, shadowMaterial } from "./contact-shadows.js";
import { figurantsKeyOf } from "./region-palette.js";
import { toonMaterial } from "./toon.js";
import { readCatalogue } from "./traffic-catalog.js";
import { createCrowd, poolCaps } from "./crowd.js";
import { readTrafficPack } from "./traffic-pack.js";
import { planTraffic } from "./traffic-rule.js";
import { codeModels } from "./traffic-shapes.js";
import { blinker } from "./beacons.js";
import { walker } from "./walk-cycle.js";
/** Écart maximal entre l'échelle verticale (la hauteur du gabarit fait foi) et les horizontales : un modèle n'est jamais trop déformé. */
export const MAX_STRETCH = 1.6;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
/** L'échelle qui amène un modèle à son gabarit : la hauteur exacte, la longueur et la largeur au plus près sans trop déformer. */
export function scaleOf(agent, size) {
    const y = agent.gabarit.hauteurM / size.y;
    return new Vector3(clamp(agent.gabarit.largeurM / size.x, y / MAX_STRETCH, y * MAX_STRETCH), y, clamp(agent.gabarit.longueurM / size.z, y / MAX_STRETCH, y * MAX_STRETCH));
}
/** Les places d'un modèle : ses figurants, au plus le plafond de leur lieu. */
const roomOf = (agents, caps) => Math.min(agents.length, agents[0].lieu === "chaussee" ? caps.vehicles : caps.pedestrians);
/** Demi-largeur et demi-longueur de l'ombre d'un figurant, rapportées à son gabarit (un peu plus large que lui). */
export const SHADOW_SPREAD = 0.6;
/** Au-dessus de la chaussée (et du trottoir en relief pour un piéton), sous les pieds. */
export const FIGURE_SHADOW_LIFT_M = 0.07;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
/** L'ombre de contact de chaque figurant montré, dans les places [offset, offset + room) du maillage d'ombres partagé ; les autres places, vides. */
function shadeFigures(shade, shown, room, base) {
    const matrix = new Matrix4();
    for (let i = 0; i < room; i += 1) {
        const figure = shown[i];
        if (figure === undefined) {
            shade.mesh.setMatrixAt(shade.offset + i, HIDDEN);
            continue;
        }
        const { agent, pose, grow } = figure;
        const [sx, sz] = [agent.gabarit.largeurM * SHADOW_SPREAD * grow, agent.gabarit.longueurM * SHADOW_SPREAD * grow];
        matrix.compose(new Vector3(pose.x, base(agent, pose) + FIGURE_SHADOW_LIFT_M, pose.z), new Quaternion().setFromEuler(new Euler(0, pose.yaw, 0)), new Vector3(sx, 1, sz));
        shade.mesh.setMatrixAt(shade.offset + i, matrix);
    }
    shade.mesh.instanceMatrix.needsUpdate = true;
}
/** Le pied d'un figurant : le dessus du trottoir en relief pour un piéton des trottoirs, le sol sinon ; sur le relief (drape.js). */
const footOf = (agent, pose, heightAt) => (agent.lieu === "trottoir" ? KERB_LIFT_M : 0) + heightAt(pose.x, pose.z);
function instanced(name, model, agents, group, now, crowd, caps, shade, heightAt) {
    const onRoad = agents[0].lieu === "chaussee";
    const room = roomOf(agents, caps);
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
    const blink = blinker(model.geometry); // gyrophares
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
        camera.getWorldPosition(user);
        group.worldToLocal(user);
        const t = now();
        blink(t);
        const shown = crowd.at(t, { x: user.x, z: user.z }).get(name) ?? [];
        shown.forEach(({ agent, pose, grow }, i) => {
            turn.setFromEuler(new Euler(0, pose.yaw, 0));
            // Les piétons des trottoirs marchent sur le dessus du trottoir en relief, pas à sa base.
            matrix.compose(new Vector3(pose.x, footOf(agent, pose, heightAt), pose.z), turn, grown.copy(scales.get(agent)).multiplyScalar(grow));
            mesh.setMatrixAt(i, matrix);
            walk?.step(i, agent.startM + agent.speedMs * t);
        });
        mesh.count = shown.length;
        mesh.instanceMatrix.needsUpdate = true;
        shadeFigures(shade, shown, room, (agent, pose) => footOf(agent, pose, heightAt));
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
        const agents = planTraffic(souq.roads, souq.buildings, souq.route, catalogue, figurantsKeyOf(souq.origin), new Set(pack.keys()), poolCaps(options.caps, souq.route.lengthM), souq.props.filter((p) => p.kind === "signal").map((p) => p.at));
        const crowd = createCrowd(agents, options.caps);
        const byModel = new Map();
        for (const agent of agents)
            byModel.set(agent.model, [...(byModel.get(agent.model) ?? []), agent]);
        // Une seule ombre de contact pour tous les figurants : chaque modèle y a ses places, recalculées à chaque image.
        const lists = [...byModel];
        const rooms = lists.map(([, list]) => roomOf(list, options.caps));
        const shadows = new InstancedMesh(shadowDisc(), shadowMaterial(), rooms.reduce((a, b) => a + b, 0));
        shadows.name = "ombres-figurants";
        shadows.frustumCulled = false;
        shadows.renderOrder = 1;
        const offsets = rooms.map((_, i) => rooms.slice(0, i).reduce((a, b) => a + b, 0));
        const meshes = lists.map(([name, list], i) => instanced(name, pack.get(name), list, group, now, crowd, options.caps, { mesh: shadows, offset: offsets[i] }, options.heightAt ?? FLAT));
        group.add(...meshes, shadows);
        const vehicles = agents.filter((a) => a.lieu === "chaussee").length;
        write(`${String(vehicles)} véhicules · ${String(agents.length - vehicles)} piétons`);
    })().catch((error) => {
        write(`refusés : ${String(error)}`);
    });
    return { group, ready };
}
