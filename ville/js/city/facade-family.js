import { hash32 } from "./facade-seed.js";
/** Trois palettes par famille : le quartier en choisit une, ses voisins la partagent. */
export const PALETTES_PER_FAMILY = 3;
/**
 * Les régions, en fenêtres de latitude et de longitude volontairement larges : la première qui contient l'origine l'emporte
 * (la Provence avant l'Italie, qui la borde). Hors de toute fenêtre, « ailleurs » garde les palettes de base.
 */
const REGION_WINDOWS = [
    // De la Camargue aux Alpes-Maritimes : seule région où la famille provençale existe.
    { region: "provence", south: 43, north: 44.4, west: 4.2, east: 7.7 },
    // Les îles Britanniques (Irlande comprise) : brique, pierre de Portland, ardoise ; la côte sud dans une fenêtre à part, sans la Picardie.
    { region: "royaume-uni", south: 51, north: 60.9, west: -10.7, east: 1.8 },
    { region: "royaume-uni", south: 49.9, north: 51, west: -6.4, east: 1 },
    // Les Pays-Bas, au nord de la Belgique (rangée avec la France du Nord) : brique sombre, encadrements blancs, canaux.
    { region: "pays-bas", south: 51.25, north: 53.6, west: 3.3, east: 7.3 },
    { region: "france-nord", south: 46, north: 51.2, west: -5.2, east: 8.3 },
    // Le centre de la France (Lyon, Clermont, Limousin), sous la fenêtre du nord, sans la Savoie ni l'Italie.
    { region: "france-nord", south: 44.4, north: 46, west: -1.8, east: 6.1 },
    // Le Maghreb (Maroc ; Algérie et Tunisie, avant l'Italie qui déborde sur Tunis) : enduit ocre-rouge, palmiers ; sans l'Andalousie.
    { region: "maghreb", south: 27, north: 35.95, west: -13.2, east: -1 },
    { region: "maghreb", south: 30, north: 37.4, west: -1, east: 11.7 },
    { region: "italie", south: 36.5, north: 46.6, west: 6.6, east: 18.6 },
    { region: "caucase", south: 38.8, north: 43.6, west: 40, east: 50.9 },
    { region: "inde", south: 6.5, north: 35.7, west: 68, east: 97.5 },
    { region: "golfe", south: 16, north: 30.5, west: 46, east: 60 },
    // Les Balkans de l'intérieur, à l'est de la côte croate (rangée avec l'Italie) : Monténégro, Serbie, Kosovo, Macédoine du Nord.
    { region: "balkans", south: 40.8, north: 46.2, west: 18.6, east: 23 },
    // Le Portugal continental : façades d'azulejos, encadrements de granit, toits de tuiles.
    { region: "portugal", south: 36.9, north: 42.2, west: -9.6, east: -6.2 },
    // Les îles de l'océan Indien, des Comores et de Madagascar à Rodrigues (Maurice, La Réunion, Seychelles) : cases créoles.
    { region: "ocean-indien", south: -26, north: -4, west: 39, east: 64 },
    // L'Espagne, après le Portugal : la péninsule sous les Pyrénées, Baléares comprises, et la côte cantabrique jusqu'à la Bidassoa.
    { region: "espagne", south: 35.9, north: 42.4, west: -9.4, east: 4.4 },
    { region: "espagne", south: 42.4, north: 43.8, west: -9.4, east: -1.8 },
    // Le Japon, en quatre fenêtres pour laisser la Corée à part : Kyushu, Honshu et Shikoku, Hokkaido, Okinawa.
    { region: "japon", south: 30, north: 34.8, west: 128.5, east: 132.2 },
    { region: "japon", south: 32.5, north: 41.6, west: 132.2, east: 142.2 },
    { region: "japon", south: 41.3, north: 45.6, west: 139.3, east: 146 },
    { region: "japon", south: 24, north: 28.5, west: 122.9, east: 131.4 },
    // La Floride, avant l'Amérique du Nord qui la contient : enduits pastel Art déco de Miami, palmiers.
    { region: "floride", south: 24.4, north: 31, west: -87.7, east: -79.8 },
    // Des États-Unis et du Canada urbains : brique, pierre brune, verre et acier, taxis.
    { region: "amerique-nord", south: 24, north: 50, west: -125, east: -66 },
];
export function regionOf(origin) {
    const [lon, lat] = origin;
    return REGION_WINDOWS.find((w) => lat >= w.south && lat <= w.north && lon >= w.west && lon <= w.east)?.region ?? "ailleurs";
}
const OLD_KINDS = new Set(["church", "cathedral", "chapel", "mosque", "temple", "shrine", "monastery", "castle", "palace", "ruins", "historic", "synagogue"]);
const HOUSE_KINDS = new Set(["house", "detached", "semidetached_house", "terrace", "residential", "farm", "cabin", "bungalow", "hut"]);
const MODERN_KINDS = new Set(["apartments", "commercial", "retail", "office", "industrial", "hotel", "supermarket", "warehouse", "university", "school", "hospital", "public", "civic", "dormitory", "kindergarten"]);
export const SHOP_KINDS = new Set(["commercial", "retail", "supermarket", "kiosk", "shop"]);
/** Au-delà, un immeuble est une construction récente, quelle que soit sa balise. */
const TALL_FLOORS = 6;
/** Amérique du Nord : jusque-là, un immeuble peut être en brique. */
const AMERICAN_BRICK_FLOORS = 16;
/** Le côté d'un quartier, en mètres : les bâtiments d'une même case partagent famille (balise inconnue) et palette. */
export const NEIGHBOURHOOD_M = 60;
export function neighbourhoodOf(building) {
    const p = building.footprint[0];
    return hash32(Math.floor(p.x / NEIGHBOURHOOD_M) * 73856093) ^ hash32(Math.floor(p.z / NEIGHBOURHOOD_M) * 19349663 + 1);
}
/** La famille : la balise la décide quand elle est claire, sinon le quartier ; la provençale n'existe qu'en Provence. */
export function familyFor(building, floors, region) {
    const kind = building.kind ?? "";
    const hood = neighbourhoodOf(building) % 100;
    // New York : la brique d'avant-guerre monte jusqu'à une quinzaine d'étages, le verre et l'acier au-delà
    if (region === "amerique-nord")
        return floors > AMERICAN_BRICK_FLOORS || hood >= 70 ? "recent" : "ancien";
    const village = region === "provence" && hood % 2 === 0 ? "provencale" : "village";
    if (floors >= TALL_FLOORS || MODERN_KINDS.has(kind))
        return "recent";
    if (OLD_KINDS.has(kind))
        return "ancien";
    if (HOUSE_KINDS.has(kind))
        return village;
    if (hood < 40)
        return "ancien";
    return hood < 75 ? village : "recent";
}
/** Le numéro de la palette du quartier ; il entre dans la signature d'une façade (voisins jamais identiques). */
export const paletteIndexOf = (building) => (neighbourhoodOf(building) >>> 8) % PALETTES_PER_FAMILY;
