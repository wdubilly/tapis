// Les figurants produits par code (gen-11, gen-14), en plus du pack : le rickshaw à moteur de l'Inde, les voitures (cars.js), les véhicules de service (service-cars.js) et les motos avec leur pilote (moto.js). Même forme qu'un modèle du pack
// (géométrie à couleurs par sommet, taille), tourné vers +z. Son type et son poids par région sont des données (catalogue, recette).
import { BoxGeometry, CylinderGeometry } from "three";
import { CARS } from "./cars.js";
import { MOTOS } from "./moto.js";
import { SERVICE_CARS } from "./service-cars.js";
import { colored, mergeParts } from "./furniture.js";
const GREEN = 0x2f7d46;
const YELLOW = 0xf0c02c;
const BLACK = 0x23262b;
const wheel = (x, z) => colored(new CylinderGeometry(0.2, 0.2, 0.1, 10).rotateZ(Math.PI / 2), BLACK, x, 0.2, z);
const rickshaw = () => [
    colored(new BoxGeometry(1.25, 0.5, 1.5), GREEN, 0, 0.55, -0.45), // caisse et banquette
    colored(new BoxGeometry(0.75, 0.75, 0.5), GREEN, 0, 0.6, 0.85), // nez, plus étroit
    colored(new BoxGeometry(0.7, 0.45, 0.05), 0x9fc6d6, 0, 1.25, 0.95), // pare-brise
    colored(new BoxGeometry(1.3, 0.12, 2.1), YELLOW, 0, 1.68, -0.15), // capote
    colored(new BoxGeometry(1.25, 0.95, 0.06), YELLOW, 0, 1.2, -1.2),
    ...[-0.6, 0.6].map((x) => colored(new BoxGeometry(0.06, 0.95, 0.06), BLACK, x, 1.2, 0.3)),
    colored(new BoxGeometry(0.45, 0.5, 0.3), 0x8a6a4a, 0, 1.05, 0.35), // conducteur
    wheel(0, 0.95), wheel(-0.6, -0.8), wheel(0.6, -0.8),
];
const SHAPES = { rickshaw, ...CARS, ...SERVICE_CARS, ...MOTOS };
/** Les modèles faits par code, par nom, comme ceux que rend `readTrafficPack`. */
export const codeModels = () => new Map(Object.entries(SHAPES).map(([name, parts]) => {
    const geometry = mergeParts(parts());
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    return [name, { geometry, size: { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z }, triangles: geometry.getAttribute("position").count / 3 }];
}));
