import { buildingSeed, hash32, seededRandom } from "./facade-seed.js";
/** Part des bâtiments d'une famille qui portent son premier matériau, le plus fréquent du quartier. */
export const MAIN_MATERIAL_SHARE = 0.6;
export const SCALE_RANGE = [0.85, 1.15];
export const WEAR_RANGE = [0.08, 0.22];
const NEIGHBOUR_CELL_M = 40;
/** Les matériaux ont leur propre suite : changer les matériaux ne change pas les façades. */
const MATERIAL_SALT = 0x4d415445;
const between = (range, r) => range[0] + (range[1] - range[0]) * r;
/** Le tirage d'un bâtiment ; `shift` décale le matériau et la teinte (un voisin porte déjà ce tirage). */
export function pickMaterial(building, plan, library, shift = 0) {
    const random = seededRandom(hash32(buildingSeed(building) ^ MATERIAL_SALT));
    const ids = library.families[plan.family];
    const first = random() < MAIN_MATERIAL_SHARE || ids.length === 1 ? 0 : 1 + Math.floor(random() * (ids.length - 1));
    const tintDraw = Math.floor(random() * 1024);
    const tintSteps = Math.floor(shift / ids.length);
    const material = library.materials.find((m) => m.id === ids[(first + shift) % ids.length]);
    return {
        material,
        tint: material.tints[(tintDraw + tintSteps) % material.tints.length],
        sizeM: material.sizeM * between(SCALE_RANGE, random()),
        offset: [random(), random()],
        wear: between(WEAR_RANGE, random()),
    };
}
const cellOf = (p) => [Math.floor(p.x / NEIGHBOUR_CELL_M), Math.floor(p.z / NEIGHBOUR_CELL_M)];
const signature = (pick) => `${pick.material.id}:${String(pick.tint)}`;
/** Le matériau de chaque bâtiment détaillé, dans l'ordre des plans (le plus proche du parcours d'abord). */
export function pickAll(plans, library) {
    const seen = new Map();
    const picks = new Map();
    for (const [b, plan] of plans) {
        const [cx, cz] = cellOf(b.footprint[0]);
        const near = new Set();
        for (const dx of [-1, 0, 1])
            for (const dz of [-1, 0, 1])
                for (const s of seen.get(`${String(cx + dx)},${String(cz + dz)}`) ?? [])
                    near.add(s);
        const options = library.families[plan.family].length * Math.max(...library.materials.map((m) => m.tints.length));
        let pick = pickMaterial(b, plan, library);
        for (let shift = 1; near.has(signature(pick)) && shift < options; shift++)
            pick = pickMaterial(b, plan, library, shift);
        picks.set(b, pick);
        const key = `${String(cx)},${String(cz)}`;
        seen.set(key, (seen.get(key) ?? new Set()).add(signature(pick)));
    }
    return picks;
}
