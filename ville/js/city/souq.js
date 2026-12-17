// La scène du souk : sol, voies et bâtiments OpenStreetMap, mention d'attribution. L'utilisateur reste sur son tapis, à
// l'origine : c'est la ville qui glisse et pivote pour amener le point courant du parcours sous ses pieds.
import { DirectionalLight, DoubleSide, Group, HemisphereLight, Line, LineBasicMaterial, LineSegments, Mesh, PerspectiveCamera, Scene, Vector4, } from "three";
import { headingAt, pointAt } from "../route/path.js";
import { createAttributionLabel } from "./attribution.js";
import { FOOT_LIGHT, buildBuildingsGeometry } from "./buildings.js";
import { placeOf, styleOf, vegetationOf } from "./region-palette.js";
import { openPassages, routePassages } from "./passages.js";
import { buildLandmarks } from "./landmarks.js";
import { buildWater } from "./water.js";
import { buildPlanters } from "./planters.js";
import { buildDecor } from "./decor-rule.js";
import { MAX_LOCAL_MATERIALS } from "./material-library.js";
import { LOCAL_MATERIALS_NAME, buildLocalMaterials } from "./material-mesh.js";
import { generateLamps } from "./lamp-rule.js";
import { alignedTrees } from "./tree-instances.js";
import { MAX_TREES, buildFurniture, buildTrees } from "./props.js";
import { MAX_FOREST_TREES, buildForest, forestSpots, thinned } from "./forest.js";
import { buildContactShadows } from "./contact-shadows.js";
import { buildStreetLights } from "./street-lights.js";
import { buildOutlinesGeometry } from "./outlines.js";
import { pushMarkings } from "./markings.js";
import { buildRoadsGeometry } from "./roads.js";
import { roadMaterial } from "./road-surface.js";
import { buildVegetation } from "./vegetation.js";
import { buildWalkways, lookOf } from "./walkways.js";
import { buildingMaterial, toonMaterial } from "./toon.js";
import { buildTraffic } from "./traffic.js";
import { bundledCatalogue } from "./traffic-assets.js";
import { skin } from "./skin.js";
import { remember } from "./memo.js";
import { drape } from "./drape.js";
import { FLAT, heightAtOf } from "./terrain.js";
import { buildGround, rockOnSlopes } from "./terrain-ground.js";
import { MAX_TRAFFIC_MODELS } from "./traffic-pack.js";
import { DEFAULT_CAPS } from "./traffic-rule.js";
/** La caméra voit à partir de 30 cm : trois fois plus de précision de profondeur qu'à 10 cm (fenêtres et visages ne clignotent
 *  plus au loin), sans traverser un mur dans un angle étroit. Les passants s'effacent bien avant (traffic-motion.js). */
export const NEAR_M = 0.3;
/** Budget de maillages de la ville en OpenStreetMap, sans le pack d'arbres : sol, verdure, voies, bâtiments, arbres, jardinières et buissons, mobilier, lanternes et halos, contours, repères, eau et rivage, matériaux locaux, figurants et leurs ombres, ombres de contact. */
export const MAX_CITY_MESHES = 16 + MAX_LOCAL_MATERIALS + MAX_TRAFFIC_MODELS;
/** Le trait des contours : un bleu nuit presque noir, lisible sur toutes les teintes de bâtiments. */
const OUTLINE_COLOR = 0x1b1b2f;
/** La scène : pas de fond (le passthrough le remplace), une lumière douce, le souk. */
export function createSouqScene(doc, souq, options = {}) {
    const rich = options.richCity !== false;
    const vegetation = vegetationOf(souq.origin);
    const city = new Group();
    city.name = "ville";
    // le relief (gen-16) : sol maillé sur la grille (terrain-ground.js), puis toute la ville posée dessus (drape.js)
    const heightAt = heightAtOf(souq.terrain);
    const ground = buildGround(souq.terrain, heightAt, souq.palette.ground);
    city.userData["heightAt"] = heightAt;
    const marks = buildWalkways(souq.roads, souq.route, lookOf(souq.palette));
    if (options.markings !== false)
        pushMarkings(marks, souq.roads, souq.route);
    const roads = new Mesh(buildRoadsGeometry(souq.roads, souq.palette.road, marks, placeOf(souq.origin), souq.palette.pieton), roadMaterial(rich, { side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    roads.name = "voies";
    // Couleurs par sommet : la teinte de chaque bâtiment vient de la géométrie, le matériau reste blanc.
    const buildings = new Mesh(buildBuildingsGeometry(souq.buildings, souq.palette.buildings, souq.route, { detail: options.facades ?? "off", tops: true, ...placeOf(souq.origin) }), buildingMaterial());
    buildings.name = "batiments";
    const greenery = new Mesh(buildVegetation(rich ? souq.areas : [], souq.route, souq.palette.herbe), toonMaterial({ vertexColors: true, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    greenery.name = "verdure";
    // Les placements (lampadaires, arbres alignés, passages) ne dépendent que de la ville : gardés avec elle (options.memo, memo.js)
    const lamps = options.generatedLamps !== false ? remember(options.memo, "lamps", () => generateLamps(souq.roads, souq.buildings, souq.props, souq.route)) : [];
    const furniture = buildFurniture(options.liveLamps ? souq.props.filter((p) => p.kind !== "lamp") : souq.props, souq.route, options.maxFurniture, options.liveLamps ? [] : lamps, options.maxGeneratedLamps);
    const sources = furniture.userData["sources"];
    // Le relevé est écrit sur la page, comme l'ambiance : on y lit ce qui est réel et ce qui est produit.
    const page = doc.getElementById("app");
    if (page)
        page.dataset["mobilier"] = `${String(sources.osm)} d'OpenStreetMap · ${String(sources.generated)} produits`;
    const osm = new Group();
    osm.name = "osm";
    const trees = buildTrees(souq.props, souq.route, options.trees, options.maxTrees, remember(options.memo, "trees", () => alignedTrees(souq.roads, souq.buildings, souq.props, souq.route)), vegetation);
    // la forêt que traverse le parcours (forest.js) : trois arbres de forêt, très légers, pour un arbre de rue du profil
    const forest = buildForest(thinned(remember(options.memo, "forest", () => forestSpots(souq.areas, souq.route, MAX_FOREST_TREES, souq.roads)), 3 * (options.maxTrees ?? MAX_TREES)));
    osm.add(ground, greenery, roads, buildings, trees, forest, furniture);
    // repères et eau (gen-09, gen-10) : dans tous les profils, c'est ce qui fait reconnaître un lieu
    const style = styleOf(souq.origin);
    osm.add(buildLandmarks(souq, style.reperes), buildWater(souq, style.eau, undefined, style.rivage));
    // jardinières et buissons (gen-07) : avec la ville riche seulement, comme la verdure
    if (rich)
        osm.add(buildPlanters(souq, vegetation), buildDecor(souq, style.decor));
    if (options.liveLamps) {
        const masts = buildFurniture(souq.props.filter((p) => p.kind === "lamp"), souq.route, options.maxFurniture, lamps, options.maxGeneratedLamps);
        masts.name = "lampadaires";
        const mastSources = masts.userData["sources"];
        sources.osm += mastSources.osm;
        sources.generated += mastSources.generated;
        osm.add(masts, buildStreetLights(masts.userData["lamps"]));
    }
    else if (options.streetLights !== false)
        osm.add(buildStreetLights(furniture.userData["lamps"]));
    // Les ombres de contact des arbres et des lampadaires (ceux du mobilier, ou des mâts vivants).
    const lampSpots = (osm.getObjectByName("lampadaires") ?? furniture).userData["lamps"].map((l) => ({ at: l.at, kind: "lamp" }));
    osm.add(buildContactShadows([...trees.userData["spots"], ...lampSpots]));
    if (options.materials)
        osm.add(buildLocalMaterials(souq.buildings, options.materials, { detail: options.facades ?? "off", ...placeOf(souq.origin), route: souq.route, footLight: FOOT_LIGHT }));
    if (options.outlines === true) {
        const outlines = new LineSegments(buildOutlinesGeometry(souq.buildings, souq.route), new LineBasicMaterial({ color: OUTLINE_COLOR }));
        outlines.name = "contours";
        osm.add(outlines);
    }
    const caps = { vehicles: options.maxVehicles ?? DEFAULT_CAPS.vehicles, pedestrians: options.maxPedestrians ?? DEFAULT_CAPS.pedestrians };
    const traffic = options.traffic === true ? buildTraffic(doc, souq, { caps, heightAt, catalogue: bundledCatalogue, loadModels: options.trafficModels ?? skin().loadTraffic }) : undefined;
    if (traffic)
        osm.add(traffic.group);
    drape(osm, heightAt, [ground, traffic?.group]);
    if (souq.terrain)
        rockOnSlopes(greenery, heightAt, souq.terrain.stepM / 2);
    const passages = remember(options.memo, "passages", () => routePassages(souq.buildings, souq.route).map((v) => v.toArray())).map((a) => new Vector4().fromArray(a));
    for (const name of ["batiments", "reperes", LOCAL_MATERIALS_NAME])
        osm.getObjectByName(name)?.traverse((o) => { if (o instanceof Mesh) openPassages(o.material, passages); });
    city.add(osm);
    const label = createAttributionLabel(doc);
    const world = new Group();
    world.add(city, label.mesh);
    const scene = new Scene();
    scene.background = null;
    scene.add(new HemisphereLight(0xffffff, 0x444444, 1.2));
    // Sans lumière directionnelle, un matériau toon n'a pas de paliers : le soleil est fixe pour l'utilisateur.
    const sun = new DirectionalLight(0xffffff, 1.6);
    sun.position.set(0.4, 1, 0.3);
    scene.add(sun);
    scene.add(world);
    return { scene, camera: new PerspectiveCamera(70, 1, NEAR_M, 1000), world, city, osm, label, buildingCount: souq.buildings.length, furnitureSources: sources, trafficReady: traffic?.ready ?? Promise.resolve() };
}
/**
 * Applique l'opacité calculée par le module safety (APP-001) à tous les matériaux de la scène, et la découpe de la
 * zone tapis à ceux de la ville (pas aux mentions : leur lisibilité est exigée par APP-003).
 */
export function setCityOpacity(world, opacity, zonePlanes) {
    // Ville invisible : rien n'est rendu, le passthrough montre le réel sans aucun voile.
    world.visible = opacity > 0;
    world.traverse((object) => {
        if (!(object instanceof Mesh) && !(object instanceof Line))
            return;
        const mat = object.material;
        mat.transparent = opacity < 1;
        mat.opacity = opacity;
        if (object.userData["zoneExempt"] === true)
            return;
        mat.clippingPlanes = zonePlanes;
        mat.clipIntersection = true;
    });
}
/** Amène le point du parcours atteint à `distanceM` sous les pieds de l'utilisateur, le nez dans le sens de la marche (ou au cap `turned`, en radians). */
export function placeOnRoute(city, route, distanceM, turned) {
    const at = pointAt(route, distanceM);
    const heading = headingAt(route, distanceM);
    // Rotation autour de Y qui envoie la direction de marche sur -Z (devant l'utilisateur).
    const angle = turned ?? Math.atan2(heading.x, -heading.z);
    city.rotation.y = angle;
    // sur le relief, la ville descend de la hauteur du sol sous les pieds
    city.position.set(-(at.x * Math.cos(angle) + at.z * Math.sin(angle)), -(city.userData["heightAt"] ?? FLAT)(at.x, at.z), -(-at.x * Math.sin(angle) + at.z * Math.cos(angle)));
}
