import { regionOf } from "./facade-family.js";
import { recipeMaterials } from "./material-recipe.js";
import base from "../../assets/recette-regions.json" with { type: "json" };
import suite from "../../assets/recette-regions-suite.json" with { type: "json" };
import { DEFAULT_VEGETATION, readVegetation } from "./vegetation-region.js";
import { readSounds } from "../xr/ambience-voices.js";
import { DEFAULT_HEIGHT, DEFAULT_REPERES, DEFAULT_WATER, readHeight, readReperes, readWater } from "./region-style.js";
import { DEFAULT_DECOR, readDecor } from "./decor-style.js";
import { DEFAULT_BUILDINGS, readBuildings } from "./building-style.js";
import { DEFAULT_AMBIANCE, readAmbiance } from "../render/ambiance-style.js";
import { DEFAULT_FAUNA, readFauna } from "../render/birds.js";
const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const isColour = (v) => Number.isInteger(v) && v >= 0 && v <= 0xffffff;
/** Les teintes facultatives d'une palette : dalles piétonnes, arête des bordures, herbe des pelouses. */
const OPTIONAL_COLOURS = ["pieton", "lisere", "herbe"];
function readElement(raw, where, readValue) {
    if (!isObject(raw))
        throw new Error(`${where} : élément attendu`);
    if (raw.origin !== "releve" && raw.origin !== "regle")
        throw new Error(`${where} : origine absente ou inconnue`);
    const value = readValue(raw.value);
    if (value === undefined)
        throw new Error(`${where} : valeur invalide`);
    const source = typeof raw.source === "string" && raw.source !== "" ? raw.source : undefined;
    if (raw.origin === "releve" && source === undefined)
        throw new Error(`${where} : un élément relevé nomme sa source`);
    return source === undefined ? { value, origin: raw.origin } : { value, origin: raw.origin, source };
}
/** La palette d'un lieu : sol, route, bâtiments, et, facultatives, la teinte des dalles piétonnes (`pieton`) de l'arête des bordures (`lisere`) et de l'herbe (`herbe`). */
const readPalette = (v) => isObject(v) && isColour(v.ground) && isColour(v.road) && Array.isArray(v.buildings) && v.buildings.length > 0 && v.buildings.every(isColour) && OPTIONAL_COLOURS.every((k) => v[k] === undefined || isColour(v[k]))
    ? { ground: v.ground, road: v.road, buildings: v.buildings, ...Object.fromEntries(OPTIONAL_COLOURS.filter((k) => v[k] !== undefined).map((k) => [k, v[k]])) }
    : undefined;
const readSetting = (v) => (isObject(v) && (v.conduite === "droite" || v.conduite === "gauche") ? v : undefined);
const SURFACES = new Set(["asphalt", "pave", "terre"]);
const readSols = (v) => isObject(v) && Object.values(v).length > 0 && Object.values(v).every((s) => typeof s === "string" && SURFACES.has(s)) ? v : undefined;
const readName = (v) => (typeof v === "string" && v !== "" ? v : undefined);
function readBounds(raw, where) {
    if (!isObject(raw) || ![raw.south, raw.west, raw.north, raw.east].every((n) => typeof n === "number" && Number.isFinite(n)))
        throw new Error(`${where} : emprise invalide`);
    const b = raw;
    if (b.south > b.north || b.west > b.east)
        throw new Error(`${where} : emprise invalide`);
    return { south: b.south, west: b.west, north: b.north, east: b.east };
}
function readEntry(raw, where) {
    if (!isObject(raw))
        throw new Error(`${where} : entrée attendue`);
    const entry = {};
    if (raw.palette !== undefined)
        entry.palette = readElement(raw.palette, `${where}.palette`, readPalette);
    if (raw.facadeSet !== undefined)
        entry.facadeSet = readElement(raw.facadeSet, `${where}.facadeSet`, readName);
    if (raw.figurants !== undefined)
        entry.figurants = readElement(raw.figurants, `${where}.figurants`, readSetting);
    if (raw.sols !== undefined)
        entry.sols = readElement(raw.sols, `${where}.sols`, readSols);
    if (raw.vegetation !== undefined)
        entry.vegetation = readElement(raw.vegetation, `${where}.vegetation`, readVegetation);
    if (raw.reperes !== undefined)
        entry.reperes = readElement(raw.reperes, `${where}.reperes`, readReperes);
    if (raw.sons !== undefined)
        entry.sons = readElement(raw.sons, `${where}.sons`, readSounds);
    if (raw.hauteur !== undefined)
        entry.hauteur = readElement(raw.hauteur, `${where}.hauteur`, readHeight);
    if (raw.eau !== undefined)
        entry.eau = readElement(raw.eau, `${where}.eau`, readWater);
    if (raw.ambiance !== undefined)
        entry.ambiance = readElement(raw.ambiance, `${where}.ambiance`, readAmbiance);
    if (raw.decor !== undefined)
        entry.decor = readElement(raw.decor, `${where}.decor`, readDecor);
    if (raw.rivage !== undefined)
        entry.rivage = readElement(raw.rivage, `${where}.rivage`, readWater);
    if (raw.batiments !== undefined)
        entry.batiments = readElement(raw.batiments, `${where}.batiments`, readBuildings);
    if (raw.faune !== undefined)
        entry.faune = readElement(raw.faune, `${where}.faune`, readFauna);
    return entry;
}
/** Lit et valide une recette : refuse un champ mal formé, une origine inconnue ou une région « ailleurs » incomplète. */
export function readRecipe(raw) {
    if (!isObject(raw) || !isObject(raw.regions))
        throw new Error("recette : regions attendu");
    const regions = {};
    for (const [name, entry] of Object.entries(raw.regions))
        regions[name] = readEntry(entry, `regions.${name}`);
    const fallback = regions.ailleurs;
    if (!fallback?.palette || !fallback.facadeSet || !fallback.figurants)
        throw new Error("recette : « ailleurs » doit porter tous les champs");
    const districts = {};
    for (const [name, entry] of Object.entries(isObject(raw.districts) ? raw.districts : {})) {
        const region = isObject(entry) ? entry.region : undefined;
        if (region !== undefined && typeof region !== "string")
            throw new Error(`districts.${name} : région invalide`);
        const bounds = isObject(entry) && entry.bounds !== undefined ? readBounds(entry.bounds, `districts.${name}.bounds`) : undefined;
        districts[name] = { ...readEntry(entry, `districts.${name}`), ...(region === undefined ? {} : { region }), ...(bounds === undefined ? {} : { bounds }) };
    }
    return { regions: regions, districts };
}
/** La recette d'un lieu : chaque champ vient du quartier s'il le porte, sinon de sa région, sinon d'« ailleurs » (sans erreur). */
export function recipeFor(file, region, district) {
    const hood = district === undefined ? undefined : file.districts[district];
    const own = file.regions[hood?.region ?? region];
    const pick = (key) => (hood?.[key] ?? own?.[key] ?? file.regions.ailleurs[key]);
    const sols = hood?.sols ?? own?.sols ?? file.regions.ailleurs.sols;
    const orElse = (key, value) => pick(key) ?? { value, origin: "regle" };
    return { palette: pick("palette"), facadeSet: pick("facadeSet"), figurants: pick("figurants"), ...(sols ? { sols } : {}), vegetation: orElse("vegetation", DEFAULT_VEGETATION), reperes: orElse("reperes", DEFAULT_REPERES), eau: orElse("eau", DEFAULT_WATER), sons: orElse("sons", {}), hauteur: orElse("hauteur", DEFAULT_HEIGHT), ambiance: orElse("ambiance", DEFAULT_AMBIANCE), decor: orElse("decor", DEFAULT_DECOR), batiments: orElse("batiments", DEFAULT_BUILDINGS), rivage: orElse("rivage", null), faune: orElse("faune", DEFAULT_FAUNA) };
}
/** Le quartier dont l'emprise contient l'origine (le premier du fichier), s'il y en a un : aucun nom de quartier n'est dans le code. */
export function districtAt(file, origin) {
    const [lon, lat] = origin;
    return Object.entries(file.districts).find(([, d]) => d.bounds && lat >= d.bounds.south && lat <= d.bounds.north && lon >= d.bounds.west && lon <= d.bounds.east)?.[0];
}
const works = (read) => {
    try {
        read();
        return true;
    }
    catch {
        return false;
    }
};
/**
 * Lecture tolérante de la recette embarquée : un champ, une emprise ou une entrée de région ou de quartier illisible est écarté et
 * la ville retombe sur le niveau au-dessus, jusqu'à « ailleurs » (APP-012) ; « ailleurs » reste exigé, son absence fait échouer.
 */
export function loadRecipe(raw) {
    if (!isObject(raw) || !isObject(raw.regions))
        return readRecipe(raw);
    const clean = (entries, where) => {
        const out = {};
        for (const [name, entry] of Object.entries(isObject(entries) ? entries : {})) {
            if (name === "ailleurs" && where === "regions") {
                out[name] = entry;
                continue;
            }
            if (!isObject(entry))
                continue;
            const kept = {};
            for (const [key, value] of Object.entries(entry)) {
                const ok = key === "region" ? typeof value === "string" : key === "bounds" ? works(() => readBounds(value, key)) : works(() => readEntry({ [key]: value }, key));
                if (ok)
                    kept[key] = value;
            }
            out[name] = kept;
        }
        return out;
    };
    return readRecipe({ regions: clean(raw.regions, "regions"), districts: clean(raw.districts, "districts") });
}
/** La recette livrée : `recette-regions.json` et sa suite (les régions de plus, un fichier pour rester sous 200 lignes), réunies. */
export const RECIPE_DATA = { ...base, regions: { ...base.regions, ...suite.regions } };
/** La recette des régions, lue une fois de `ville/assets/recette-regions*.json`, avec écart des éléments illisibles (`loadRecipe`). */
export const RECIPE = loadRecipe(RECIPE_DATA);
/** La palette du sol, des voies et des bâtiments du quartier de l'origine, sinon de sa région, lue de la recette ; « ailleurs » en repli. */
export const paletteOf = (origin) => recipeFor(RECIPE, regionOf(origin), districtAt(RECIPE, origin)).palette.value;
/** La végétation du lieu (essences, jardinières, buissons, gen-07) : quartier, région, « ailleurs », sinon le repli du moteur. */
export const vegetationOf = (origin) => recipeFor(RECIPE, regionOf(origin), districtAt(RECIPE, origin)).vegetation.value;
/** La forme des repères, la teinte de l'eau, les sons, la hauteur des maisons, l'ambiance, le décor, les hauts-fonds (`rivage`, null sans) et la faune du lieu (gen-09 à gen-12), au même repli. */
export function styleOf(origin) {
    const { reperes, eau, sons, hauteur, ambiance, decor, rivage, faune } = recipeFor(RECIPE, regionOf(origin), districtAt(RECIPE, origin));
    return { reperes: reperes.value, eau: eau.value, sons: sons.value, hauteur: hauteur.value, ambiance: ambiance.value, decor: decor.value, rivage: rivage.value, faune: faune.value };
}
/** La région d'un lieu et, s'il tombe dans l'emprise d'un quartier de la recette, ce quartier : façades et matériaux en lisent la surcharge. */
export function placeOf(origin) {
    const district = districtAt(RECIPE, origin);
    return district === undefined ? { region: regionOf(origin) } : { region: regionOf(origin), district };
}
/** La clé du réglage des figurants d'un lieu : son quartier s'il en a un, sinon sa région (la table ci-dessous porte les deux). */
export const figurantsKeyOf = (origin) => districtAt(RECIPE, origin) ?? regionOf(origin);
/** La table des figurants lue de la recette, une entrée par région et par quartier, repli de champ comme pour les palettes. */
export function figurantsTable(file) {
    const table = {};
    for (const name of Object.keys(file.regions))
        table[name] = recipeFor(file, name).figurants.value;
    for (const [name, d] of Object.entries(file.districts))
        table[name] = recipeFor(file, d.region ?? "ailleurs", name).figurants.value;
    return table;
}
/** Ce que portent les façades d'une région, ou de son quartier (building-style.js) : lue une fois par lieu, le plan de façade la demande à chaque essai de variante. */
const buildingRecipes = new Map();
export function buildingRecipeOf(region, district) {
    const key = `${region}/${district ?? ""}`;
    if (!buildingRecipes.has(key))
        buildingRecipes.set(key, recipeFor(RECIPE, region, district).batiments.value);
    return buildingRecipes.get(key);
}
/** La recette des bâtiments du lieu d'origine `origin` (sa région, ou son quartier). */
export const buildingsAt = (origin) => buildingRecipeOf(regionOf(origin), districtAt(RECIPE, origin));
/** Les matières calculées des murs du lieu, teintes des couleurs de murs `tints` (material-recipe.js). */
export const wallMaterialsAt = (origin, tints) => recipeMaterials(buildingsAt(origin).matieres, tints, regionOf(origin), buildingsAt(origin).briques);
