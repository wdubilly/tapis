// Le plan d'une façade (APP-008) : tout ce qui la distingue d'une autre, tiré d'une graine et des balises du bâtiment, avec des
// valeurs de repli cohérentes quand OpenStreetMap ne dit ni les étages, ni le type, ni la hauteur.
import { familyFor, paletteIndexOf } from "./facade-family.js";
import { palettesOf } from "./facade-palettes.js";
import { buildingSeed, seededRandom } from "./facade-seed.js";
import { shopOf } from "./shop-rules.js";
import { buildingRecipeOf } from "./region-palette.js";
import { Color } from "three";
/** Le ciel clair que reflètent les vitres (recette `batiments.reflet`). */
export const SKY_GLASS = new Color(0xa9d2ee);
const glassMemo = new Map();
/** La vitre `glass` mêlée de la part `reflet` du ciel clair, calculée une fois par teinte (le plan est refait à chaque essai de variante). */
export function reflected(glass, reflet) {
    const key = glass * 2 + reflet;
    if (!glassMemo.has(key))
        glassMemo.set(key, new Color(glass).lerp(SKY_GLASS, reflet).getHex());
    return glassMemo.get(key);
}
/** Cinq choix à trois valeurs (fenêtres, volets, porte, balcons, corniche) : 243 façades différentes dans une famille. */
export const VARIANT_COUNT = 3 ** 5;
/** Hauteur d'un étage de repli, et bornes au-delà desquelles le nombre d'étages d'OpenStreetMap est jugé incohérent avec la hauteur. */
const FLOOR_M = 3.2;
const MIN_FLOOR_M = 2.2;
const MAX_FLOOR_M = 6;
export const MIN_DETAIL_HEIGHT_M = 2.5;
const MAX_FLOORS = 30;
/** Les étages : ceux d'OpenStreetMap s'ils tiennent dans la hauteur, sinon déduits de la hauteur (repli). */
export function resolveFloors(heightM, levels) {
    const fromHeight = Math.max(1, Math.min(MAX_FLOORS, Math.round(heightM / FLOOR_M)));
    const floors = levels !== undefined && heightM / levels >= MIN_FLOOR_M && heightM / levels <= MAX_FLOOR_M ? Math.min(levels, MAX_FLOORS) : fromHeight;
    return { floors, floorM: heightM / floors };
}
/** Le numéro de variante de départ d'un bâtiment, tiré de son identifiant. */
export const startVariant = (building) => Math.floor(seededRandom(buildingSeed(building))() * VARIANT_COUNT);
const BAY_M = { provencale: 3, village: 2.8, ancien: 3.4, recent: 3.2 };
export function planFacade(building, region, variant, district) {
    const { floors, floorM } = resolveFloors(building.heightM, building.levels);
    const family = familyFor(building, floors, region);
    const digit = (i) => Math.floor(variant / 3 ** i) % 3;
    const [windowStyle, shutterDigit, doorDigit, balconyDigit, corniceDigit] = [0, 1, 2, 3, 4].map(digit);
    const paletteIndex = paletteIndexOf(building);
    const palette = palettesOf(region, district)[family][paletteIndex];
    const shop = shopOf(building, region, floors);
    // Ce que portent les façades de la région (recette `batiments`, building-style.js) : volets, balcons, escaliers de secours, enseignes, varangue
    const recipe = buildingRecipeOf(region, district);
    const hasShutters = recipe.volets && (family === "provencale" || family === "village" || (family === "ancien" && shutterDigit !== 2));
    const cornice = family === "provencale" ? Math.max(corniceDigit, 1) : family === "recent" ? (corniceDigit === 2 ? 1 : 0) : corniceDigit;
    return {
        family,
        palette,
        // Les vitres reflètent le ciel clair, pour la part que la recette en donne (la palette reste celle de la région)
        glass: reflected(palette.glass, recipe.reflet),
        paletteIndex,
        variant,
        floors,
        floorM,
        bayM: BAY_M[family] + windowStyle * 0.2,
        windowStyle,
        shutters: hasShutters ? palette.shutters[shutterDigit] : undefined,
        door: palette.doors[doorDigit],
        balcony: !recipe.balcons || family === "village" ? 0 : balconyDigit,
        fireEscape: recipe.escalierSecours && family !== "recent" && floors >= 3,
        signs: recipe.enseignes,
        // La varangue : une maison basse sans commerce sur deux environ (part de la recette), toujours la même, tirée de sa graine.
        veranda: floors <= 3 && family !== "recent" && !shop.shop && seededRandom(buildingSeed(building) ^ 0x7a6e)() < recipe.varangue,
        azulejos: family !== "recent" && seededRandom(buildingSeed(building) ^ 0x42a1)() < recipe.azulejos,
        mashrabiya: floors >= 2 && seededRandom(buildingSeed(building) ^ 0x6d72)() < recipe.moucharabieh,
        cornice,
        shop: shop.shop,
        shopOrigin: shop.origin,
        awning: shop.awning,
        entryM: shop.entryM,
        chimney: variant % 2 === 0,
        doorSlot: seededRandom(buildingSeed(building) ^ 0x51ed)(),
    };
}
/** Ce qui se voit d'une façade : deux voisines ne portent jamais la même signature (les choix sans effet dans la famille n'y comptent pas). */
export const signatureOf = (plan) => [plan.family, plan.paletteIndex, plan.windowStyle, plan.shutters ?? "-", plan.door, plan.balcony, plan.cornice, plan.shop, plan.awning, plan.chimney].join(":");
