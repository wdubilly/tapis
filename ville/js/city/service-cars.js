// Les véhicules de service, faits par code comme les voitures (cars.js) : police, ambulance, pompiers et benne à ordures.
// Une carrosserie de berline, de fourgon ou de camion, un bandeau sur les flancs, une rampe de gyrophares sur le toit, l'échelle
// des pompiers et la trémie de la benne. Ce que chaque région en voit passer, et combien, vient de sa recette (poids des figurants).
import { BoxGeometry } from "three";
import { colored } from "./furniture.js";
import { car } from "./cars.js";
const box = (w, h, d, hex, x, y, z) => colored(new BoxGeometry(w, h, d), hex, x, y, z);
export const BLUE_LIGHT = 0x2f6bff;
export const RED_LIGHT = 0xe8342a;
export const AMBER_LIGHT = 0xf29a1f;
/** Les couleurs des gyrophares : beacons.js les reconnaît pour les faire clignoter. */
export const BEACON_COLORS = [BLUE_LIGHT, RED_LIGHT, AMBER_LIGHT];
const WHITE = 0xf1f1ec;
const LADDER = 0xc9ccd0;
const SEDAN = { length: 4.7, width: 1.82, hood: 0.74, belt: 0.86, deck: 0.84, roof: 1.38, front: 0.95, frontTop: 0.2, rearTop: -0.85, rear: -1.4, wheelR: 0.34 };
const VAN = { length: 5.6, width: 2.05, hood: 0.98, belt: 1.18, deck: 2.3, roof: 2.3, front: 2.0, frontTop: 1.45, rearTop: -2.5, rear: -2.5, wheelR: 0.38, cab: true };
const TRUCK = { length: 7.6, width: 2.4, hood: 1.25, belt: 1.5, deck: 2.9, roof: 2.9, front: 3.2, frontTop: 2.7, rearTop: -3.4, rear: -3.4, wheelR: 0.5, cab: true };
/** Le bandeau peint sur les flancs, de l'avant à l'arrière, à la hauteur `y`. */
const band = (c, hex, y, height) => box(c.width + 0.03, height, c.length * 0.82, hex, 0, y, 0);
/** La rampe de gyrophares posée sur le toit en `z`, deux couleurs côte à côte (bleu seul en Europe, rouge et bleu aux États-Unis). */
export const lightBar = (y, z, left, right = left) => [box(0.45, 0.13, 0.26, left, -0.24, y, z), box(0.45, 0.13, 0.26, right, 0.24, y, z)];
/** Une voiture de police : la caisse, le bandeau et la rampe. */
export const police = (paint, stripe, left, right) => [
    ...car({ ...SEDAN, paint }), band(SEDAN, stripe, SEDAN.belt - 0.2, 0.2), ...lightBar(SEDAN.roof + 0.2, (SEDAN.frontTop + SEDAN.rearTop) / 2, left, right),
];
/** L'ambulance : un fourgon blanc, un bandeau de couleur, la rampe au-dessus du pare-brise et un feu à l'arrière. */
export const ambulance = (stripe) => [
    ...car({ ...VAN, paint: WHITE }), band(VAN, stripe, VAN.belt - 0.1, 0.3),
    ...lightBar(VAN.roof + 0.07, VAN.frontTop - 0.3, BLUE_LIGHT), box(0.4, 0.12, 0.2, BLUE_LIGHT, 0, VAN.roof + 0.06, -VAN.length / 2 + 0.3),
];
/** Les montants et barreaux d'une échelle couchée sur le toit, de `from` à `to` le long de la longueur. */
export function ladder(y, from, to) {
    const length = from - to, middle = (from + to) / 2, rungs = Math.round(length / 0.45);
    return [
        box(0.08, 0.08, length, LADDER, -0.4, y, middle), box(0.08, 0.08, length, LADDER, 0.4, y, middle),
        ...Array.from({ length: rungs }, (_, i) => box(0.8, 0.05, 0.05, LADDER, 0, y, to + (i + 0.5) * (length / rungs))),
    ];
}
/** Le camion de pompiers : rouge, bandeau blanc, échelle sur le toit, gyrophares. */
export const fireTruck = () => [
    ...car({ ...TRUCK, paint: 0xb3201b }), band(TRUCK, WHITE, TRUCK.belt - 0.2, 0.18),
    ...ladder(TRUCK.roof + 0.12, TRUCK.frontTop - 0.6, -TRUCK.length / 2 + 0.2), ...lightBar(TRUCK.roof + 0.07, TRUCK.frontTop - 0.25, BLUE_LIGHT),
];
/** La benne à ordures : cabine et caisse vertes, trémie arrière plus sombre, feu orange sur la cabine. */
export const garbageTruck = () => [
    ...car({ ...TRUCK, paint: 0x3f7f4a }), band(TRUCK, WHITE, TRUCK.belt + 0.3, 0.35),
    box(TRUCK.width - 0.1, 1.6, 1.2, 0x2a3b2f, 0, 1.5, -TRUCK.length / 2 + 0.5), box(0.5, 0.13, 0.26, AMBER_LIGHT, 0, TRUCK.roof + 0.07, TRUCK.frontTop - 0.25),
];
/** Les modèles par nom (catalogue des figurants) : police d'Europe (blanche, bandeau bleu) et des États-Unis (noire, bandeau blanc). */
export const SERVICE_CARS = {
    "police-europe": () => police(WHITE, 0x2a4f9e, BLUE_LIGHT),
    "police-us": () => police(0x1f2226, WHITE, RED_LIGHT, BLUE_LIGHT),
    ambulance: () => ambulance(0xc8281f),
    "camion-pompiers": fireTruck,
    "benne-ordures": garbageTruck,
};
