// Le haut des bâtiments proches du parcours (gen-14) : une corniche qui dépasse du mur (ou un acrotère, dans les pays chauds)
// et, à Paris et en Italie, un toit en pente (mansarde en zinc, tuiles) au lieu du toit plat. Des triangles ajoutés au maillage
// des bâtiments, jamais un maillage de plus : le bâtiment n'est plus une simple boîte, même vu de loin.
import { Color, ShapeUtils, Vector2 } from "three";
import { addQuad, addTriangle } from "./soup.js";
/** Plafond : les plus proches du parcours d'abord. */
export const MAX_TOPS = 260;
/** Au-delà de ces sommets, un contour est laissé tel quel (le contrôle des croisements coûte le carré du nombre de côtés). */
export const MAX_TOP_VERTICES = 48;
/** Au-dessus, un bâtiment garde son toit plat : une tour n'a pas de mansarde. */
export const MAX_SLOPED_HEIGHT_M = 32;
/** Ce que porte le haut des bâtiments de chaque région ; « ailleurs » sert aux autres. Corniche : saillie, hauteur sous le toit,
 *  hauteur au-dessus (un acrotère monte plus haut) ; toit : montée, retrait du faîte, couleur quand OpenStreetMap n'en donne pas. */
export const TOPS = {
    "france-nord": { cornice: { out: 0.3, depth: 0.45, up: 0 }, roof: { rise: 3, inset: 1.8, colour: 0x66717c } },
    italie: { cornice: { out: 0.35, depth: 0.4, up: 0 }, roof: { rise: 1.5, inset: 3.2, colour: 0xa45a3b } },
    "amerique-nord": { cornice: { out: 0.45, depth: 0.7, up: 0.2 } },
    golfe: { cornice: { out: 0.08, depth: 0.25, up: 0.9 } },
    inde: { cornice: { out: 0.1, depth: 0.3, up: 0.8 } },
    balkans: { cornice: { out: 0.25, depth: 0.35, up: 0 }, roof: { rise: 1.6, inset: 3, colour: 0xa4553a } },
    provence: { cornice: { out: 0.35, depth: 0.35, up: 0 }, roof: { rise: 1.5, inset: 3, colour: 0xb8643f } },
    portugal: { cornice: { out: 0.3, depth: 0.35, up: 0 }, roof: { rise: 1.6, inset: 3, colour: 0xb05a3c } },
    "ocean-indien": { cornice: { out: 0.25, depth: 0.3, up: 0 }, roof: { rise: 2, inset: 2.4, colour: 0x8e3b2e } },
    "royaume-uni": { cornice: { out: 0.25, depth: 0.35, up: 0.1 }, roof: { rise: 2.2, inset: 2.4, colour: 0x4e5258 } },
    espagne: { cornice: { out: 0.35, depth: 0.4, up: 0 }, roof: { rise: 1.4, inset: 3.2, colour: 0xb0603e } },
    japon: { cornice: { out: 0.15, depth: 0.25, up: 0.3 }, roof: { rise: 1.6, inset: 2.6, colour: 0x4b4f55 } },
    "pays-bas": { cornice: { out: 0.2, depth: 0.3, up: 0.3 }, roof: { rise: 3.2, inset: 1.6, colour: 0x3e3a38 } },
    maghreb: { cornice: { out: 0.08, depth: 0.25, up: 0.9 } },
    floride: { cornice: { out: 0.15, depth: 0.3, up: 0.7 } },
    ailleurs: { cornice: { out: 0.3, depth: 0.4, up: 0 } },
};
const CORNICE_LIGHT = 1.12;
const FLAT_TOP_SHADE = 0.8;
const UP = [0, 1, 0];
const DOWN = [0, -1, 0];
const lift = (p, y) => [p.x, y, p.z];
const cross = (a, b, c, d) => {
    const side = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};
/** Deux côtés non voisins d'un contour se coupent. */
export function selfCrosses(ring) {
    const n = ring.length;
    for (let i = 0; i < n; i++)
        for (let j = i + 2; j < n; j++)
            if ((i !== 0 || j !== n - 1) && cross(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n]))
                return true;
    return false;
}
/** La normale d'un côté tournée vers l'intérieur du contour (`sign` : son sens). */
const inward = (a, b, sign) => {
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    return { x: (-(b.z - a.z) / len) * sign, z: ((b.x - a.x) / len) * sign };
};
/**
 * Le contour fermé (le dernier sommet répète le premier) décalé de `d` m vers l'intérieur, ou vers l'extérieur si `d` est négatif,
 * angles en onglet. `null` s'il se retourne, se croise ou a un angle trop aigu : on garde alors le bâtiment tel quel.
 */
export function insetRing(footprint, d) {
    const ring = footprint.slice(0, -1);
    const n = ring.length;
    if (n < 3 || n > MAX_TOP_VERTICES)
        return null;
    const area = ring.reduce((s, p, i) => s + p.x * ring[(i + 1) % n].z - ring[(i + 1) % n].x * p.z, 0);
    // un contour plat, ou qui répète un sommet (côté de longueur nulle) : pas de normale, on n'y touche pas
    if (Math.abs(area) < 1e-6 || ring.some((p, i) => Math.hypot(ring[(i + 1) % n].x - p.x, ring[(i + 1) % n].z - p.z) < 1e-6))
        return null;
    const sign = Math.sign(area);
    const out = [];
    for (let i = 0; i < n; i++) {
        const [p, c, q] = [ring[(i - 1 + n) % n], ring[i], ring[(i + 1) % n]];
        const [n1, n2] = [inward(p, c, sign), inward(c, q, sign)];
        const len = Math.hypot(n1.x + n2.x, n1.z + n2.z);
        const cos = len / 2; // l'onglet : cos de la moitié de l'angle entre les deux normales
        if (cos < 0.25)
            return null;
        const k = d / cos;
        out.push({ x: c.x + ((n1.x + n2.x) / len) * k, z: c.z + ((n1.z + n2.z) / len) * k });
    }
    for (let i = 0; i < n; i++) {
        const [a, b, A, B] = [ring[i], ring[(i + 1) % n], out[i], out[(i + 1) % n]];
        if ((b.x - a.x) * (B.x - A.x) + (b.z - a.z) * (B.z - A.z) <= 0)
            return null;
    }
    return selfCrosses(out) ? null : [...out, out[0]];
}
/** La direction qui sort du bâtiment par le côté i (pour orienter les faces). */
const outwardOf = (ring, i, sign) => {
    const n = inward(ring[i], ring[i + 1], sign);
    return [-n.x, 0, -n.z];
};
const signOf = (ring) => Math.sign(ring.slice(0, -1).reduce((s, p, i) => s + p.x * ring[i + 1].z - ring[i + 1].x * p.z, 0));
/** La corniche (ou l'acrotère) : une bande qui dépasse du mur de `out` m, de `depth` sous le toit à `up` au-dessus. */
export function addCornice(soup, building, wall, { out, depth, up }) {
    const ring = building.footprint;
    const outer = insetRing(ring, -out);
    if (outer === null)
        return false;
    const [h, sign, colour] = [building.heightM, signOf(ring), wall.clone().multiplyScalar(CORNICE_LIGHT)];
    const [y0, y1] = [h - depth, h + up];
    for (let i = 0; i < ring.length - 1; i++) {
        const [a, b, A, B] = [ring[i], ring[i + 1], outer[i], outer[i + 1]];
        const away = outwardOf(ring, i, sign);
        addQuad(soup, lift(A, y0), lift(B, y0), lift(B, y1), lift(A, y1), colour, away);
        addQuad(soup, lift(a, y0), lift(b, y0), lift(B, y0), lift(A, y0), colour, DOWN);
        addQuad(soup, lift(a, y1), lift(b, y1), lift(B, y1), lift(A, y1), colour, UP);
        if (up > 0)
            addQuad(soup, lift(a, h), lift(b, h), lift(b, y1), lift(a, y1), wall, away.map((v) => -v));
    }
    return true;
}
/** Un toit en pente sur tout le contour : des pans du bord du toit jusqu'au faîte en retrait, puis un dessus plat. */
export function addSlopedRoof(soup, building, roof, { rise, inset }) {
    if ((building.holes?.length ?? 0) > 0 || building.heightM > MAX_SLOPED_HEIGHT_M)
        return false;
    const ring = building.footprint;
    const d = [inset, inset * 0.6, inset * 0.35].find((x) => insetRing(ring, x) !== null);
    if (d === undefined)
        return false;
    const top = insetRing(ring, d);
    const [h, sign, y] = [building.heightM, signOf(ring), building.heightM + (rise * d) / inset];
    for (let i = 0; i < ring.length - 1; i++) {
        const [ox, , oz] = outwardOf(ring, i, sign);
        addQuad(soup, lift(ring[i], h), lift(ring[i + 1], h), lift(top[i + 1], y), lift(top[i], y), roof, [ox, 1, oz]);
    }
    const cap = top.slice(0, -1);
    const flat = roof.clone().multiplyScalar(FLAT_TOP_SHADE);
    for (const [i, j, k] of ShapeUtils.triangulateShape(cap.map((p) => new Vector2(p.x, p.z)), []))
        addTriangle(soup, lift(cap[i], y), lift(cap[j], y), lift(cap[k], y), flat, UP);
    return true;
}
/**
 * Le haut d'un bâtiment selon sa région : la corniche, puis, s'il y en a un dans la région, le toit en pente, de la couleur de
 * toit d'OpenStreetMap (`roof`, null sinon) ou de celle de la région.
 */
export function addTop(soup, building, wall, roof, region) {
    const style = TOPS[region] ?? TOPS["ailleurs"];
    const corniced = addCornice(soup, building, wall, style.cornice);
    const sloped = style.roof !== undefined && addSlopedRoof(soup, building, roof ?? new Color(style.roof.colour), style.roof);
    return { corniced, sloped };
}
