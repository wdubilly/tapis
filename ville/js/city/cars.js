// Les voitures faites par code (gen-14), à la place des modèles « jouets » du Car Kit : une carrosserie tirée d'un profil de côté,
// aux arêtes arrondies, un habitacle vitré plus étroit que la caisse, un toit, des roues et des feux. Même forme qu'un modèle
// du pack (géométrie à couleurs par sommet), tourné vers +z, posé au sol ; la taille réelle vient du gabarit du catalogue.
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape } from "three";
import { colored } from "./furniture.js";
const GLASS = 0x2a3542;
const TYRE = 0x1c1e21;
const HUB = 0xb4b9bf;
const FRONT_LIGHT = 0xfff0c2;
const REAR_LIGHT = 0xb0261d;
const SIGN = 0xfff6d2;
/** Un contour de profil : des points [z, y] et des virages [contrôle z, contrôle y, z, y] (courbes du second degré). */
export function profile(points) {
    const shape = new Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (const p of points.slice(1))
        if (p.length === 2)
            shape.lineTo(p[0], p[1]);
        else
            shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    return shape;
}
/** Le profil tiré sur la largeur `width` (arêtes arrondies de `round` m), centré sur l'axe : la longueur suit z, la largeur x. */
export function slab(points, width, round, hex) {
    const depth = Math.max(0.01, width - 2 * round);
    const geometry = new ExtrudeGeometry(profile(points), { depth, bevelEnabled: round > 0, bevelThickness: round, bevelSize: round, bevelSegments: 2, curveSegments: 5 });
    geometry.rotateY(-Math.PI / 2); // le z du profil devient la longueur, la profondeur devient la largeur (vers -x)
    return colored(geometry, hex, depth / 2);
}
const box = (w, h, d, hex, x, y, z) => colored(new BoxGeometry(w, h, d), hex, x, y, z);
/** Une roue : le pneu et l'enjoliveur, l'axe le long de x. */
const wheel = (x, z, r) => [
    colored(new CylinderGeometry(r, r, 0.24, 14).rotateZ(Math.PI / 2), TYRE, x, r, z),
    colored(new CylinderGeometry(r * 0.55, r * 0.55, 0.26, 10).rotateZ(Math.PI / 2), HUB, x, r, z),
];
/**
 * Une voiture d'après ses cotes (mètres) : `length`, `width`, `hood` (haut du capot), `belt` (bas des vitres), `deck` (haut du coffre),
 * `roof`, l'habitacle de `front` (pied du pare-brise) à `rear` (pied de la lunette), `frontTop` et `rearTop` (haut des montants),
 * `wheelR` ; `paint` la couleur, `cab` : vitres seulement à l'avant (fourgon), `sign` : enseigne de taxi sur le toit.
 */
export function car(c) {
    const a = c.length / 2;
    const r = 0.12;
    // la caisse : sous la ceinture de caisse pour une voiture, jusqu'au toit pour un fourgon (pare-brise compris)
    const upper = c.cab ? [[c.front, c.belt], [c.frontTop, c.roof], [-a + 0.3, c.roof], [-a, c.roof, -a, c.roof - 0.3]]
        : [[c.front, c.belt], [c.rear, c.belt], [-a + 0.3, c.deck], [-a, c.deck, -a, c.deck - 0.25]];
    const body = [[-a + 0.25, 0.3], [a - 0.25, 0.3], [a, 0.3, a, 0.5], [a, c.hood, a - 0.35, c.hood], ...upper, [-a, 0.3, -a + 0.25, 0.3]];
    const cabin = [
        [c.front, c.belt - 0.05], [c.frontTop, c.roof], [c.rearTop, c.roof], [c.rear, c.belt - 0.05], [c.front, c.belt - 0.05],
    ];
    const parts = [slab(body, c.width, r, c.paint)];
    if (c.cab) {
        // un fourgon : les vitres de la cabine, à l'avant, dépassent à peine de la tôle (pare-brise et vitres latérales)
        const glass = [[c.front + 0.3, c.belt + 0.05], [c.frontTop + 0.3, c.roof - 0.15], [c.frontTop - 0.6, c.roof - 0.15], [c.front - 0.6, c.belt + 0.05], [c.front + 0.3, c.belt + 0.05]];
        parts.push(slab(glass, c.width + 0.02, 0, GLASS));
    }
    else {
        // l'habitacle vitré, plus étroit que la caisse et plus arrondi ; le toit à la couleur de la caisse par-dessus
        const round = 0.1;
        parts.push(slab(cabin, c.width * 0.86, round, GLASS));
        const top = c.roof + round;
        parts.push(slab([[c.frontTop - 0.2, top - 0.05], [c.rearTop + 0.2, top - 0.05], [c.rearTop + 0.2, top + 0.02], [c.frontTop - 0.2, top + 0.02], [c.frontTop - 0.2, top - 0.05]], c.width * 0.8, 0.02, c.paint));
    }
    const wx = c.width / 2 - 0.1;
    const wz = a - 0.8;
    parts.push(...[-wx, wx].flatMap((x) => [...wheel(x, wz, c.wheelR), ...wheel(x, -wz, c.wheelR)]));
    for (const x of [-1, 1].map((s) => s * (c.width / 2 - 0.32))) {
        parts.push(box(0.32, 0.1, 0.06, FRONT_LIGHT, x, c.hood - 0.14, a + r - 0.02));
        parts.push(box(0.3, 0.1, 0.06, REAR_LIGHT, x, c.deck - 0.16, -a - r + 0.02));
    }
    if (c.sign)
        parts.push(box(0.55, 0.2, 0.28, SIGN, 0, c.roof + 0.22, (c.frontTop + c.rearTop) / 2));
    return parts;
}
const SEDAN = { length: 4.6, width: 1.8, hood: 0.72, belt: 0.84, deck: 0.82, roof: 1.36, front: 0.95, frontTop: 0.2, rearTop: -0.85, rear: -1.4, wheelR: 0.34 };
const SUV = { length: 4.8, width: 1.9, hood: 0.92, belt: 1.02, deck: 1.02, roof: 1.62, front: 1.05, frontTop: 0.45, rearTop: -1.8, rear: -2.0, wheelR: 0.4 };
const VAN = { length: 5.2, width: 2.0, hood: 0.95, belt: 1.15, deck: 2.0, roof: 2.0, front: 1.75, frontTop: 1.2, rearTop: -2.3, rear: -2.3, wheelR: 0.38, cab: true };
/** Les voitures, par nom de modèle (catalogue des figurants) : trois teintes de berline, un 4x4, un taxi, un fourgon. */
export const CARS = {
    "berline-bleue": () => car({ ...SEDAN, paint: 0x2f5d8a }),
    "berline-rouge": () => car({ ...SEDAN, paint: 0xa13a31 }),
    "berline-grise": () => car({ ...SEDAN, paint: 0xaab0b7 }),
    "4x4": () => car({ ...SUV, paint: 0x34383e }),
    "taxi-jaune": () => car({ ...SEDAN, paint: 0xf0bf2c, sign: true }),
    fourgon: () => car({ ...VAN, paint: 0xe7e7e2 }),
};
