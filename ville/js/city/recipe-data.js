// Les jeux de palettes de détails des façades (APP-008), lus de `ville/assets/jeux-facades.json` (séparés de la recette
// des régions pour rester sous 200 lignes) ; chaque entrée de la recette nomme le jeu qu'elle utilise.
import facadeData from "../../assets/jeux-facades.json" with { type: "json" };
import { PALETTES_PER_FAMILY } from "./facade-family.js";
import { RECIPE } from "./region-palette.js";
const FAMILIES = ["provencale", "village", "ancien", "recent"];
const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const isColour = (v) => Number.isInteger(v) && v >= 0 && v <= 0xffffff;
const isColours = (v) => Array.isArray(v) && v.length > 0 && v.every(isColour);
function readDetail(raw, where) {
    if (!isObject(raw) || ![raw.trim, raw.glass, raw.accent].every(isColour) || !isColours(raw.shutters) || !isColours(raw.doors)) {
        throw new Error(`${where} : palette de détails illisible`);
    }
    return { trim: raw.trim, glass: raw.glass, accent: raw.accent, shutters: raw.shutters, doors: raw.doors };
}
/** Lit les jeux de façade et refuse un jeu sans ses quatre familles ou un jeu que la recette nomme sans qu'il existe. */
export function readFacadeSets(raw, used) {
    if (!isObject(raw) || !isObject(raw.base))
        throw new Error("recette : jeu de façade « base » absent");
    const sets = {};
    for (const [name, set] of Object.entries(raw)) {
        const families = {};
        for (const family of FAMILIES) {
            const list = isObject(set) ? set[family] : undefined;
            if (!Array.isArray(list) || list.length !== PALETTES_PER_FAMILY)
                throw new Error(`jeu ${name}.${family} : ${String(PALETTES_PER_FAMILY)} palettes attendues`);
            families[family] = list.map((p, i) => readDetail(p, `jeu ${name}.${family}[${String(i)}]`));
        }
        sets[name] = families;
    }
    const missing = used.find((name) => !(name in sets));
    if (missing !== undefined)
        throw new Error(`recette : jeu de façade « ${missing} » inconnu`);
    return sets;
}
/** Les noms de jeux que la recette utilise (une entrée peut n'en porter aucun : elle prend alors celui de sa région). */
export const usedSetsOf = (file) => [...Object.values(file.regions), ...Object.values(file.districts)].flatMap((e) => (e.facadeSet ? [e.facadeSet.value] : []));
export const FACADE_SETS = readFacadeSets(facadeData, usedSetsOf(RECIPE));
