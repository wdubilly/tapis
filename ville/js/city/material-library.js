// Les bibliothèques de matériaux locaux : préparées sur le PC (`tools/ville/materials-run.ts`), qui les inscrit dans l'index
// `ville/assets/materials/index.json` (données : aucune ville n'est nommée dans ce code, gen-08). Chargées à la demande avec la
// ville, textures en base64 (JPEG décodés par three.js, KTX2 transcodés par `material-ktx2.js`). Sans bibliothèque : la palette.
import { RepeatWrapping, SRGBColorSpace, TextureLoader, Texture } from "three";
import index from "../../assets/materials/index.json" with { type: "json" };
/** Un matériau = un maillage de plus dans la ville : le plafond reste petit (budget de maillages de la scène). */
export const MAX_LOCAL_MATERIALS = 3;
/** Le budget de mémoire GPU des textures d'une bibliothèque (couleur et normale, mipmaps comprises), en octets. */
export const MAX_TEXTURE_BYTES = 4 * 1024 * 1024;
const FAMILIES = ["provencale", "village", "ancien", "recent"];
const JPEG = "data:image/jpeg;base64,";
/** Une texture KTX2 (Basis) embarquée : transcodée au chargement dans le format que le GPU lit (`app/src/city/material-ktx2.ts`). */
export const KTX2 = "data:image/ktx2;base64,";
/**
 * La mémoire GPU des textures d'une bibliothèque, mipmaps comprises (un tiers de plus). Un JPEG est décompressé en RGBA 8 bits
 * (4 octets par pixel) ; un KTX2 reste compressé par le GPU (ASTC, ETC2 ou BC7 : 1 octet par pixel).
 */
export const textureBytes = (library) => {
    const pixels = library.textureSizePx ** 2;
    const bytes = library.materials.flatMap((m) => [m.albedo, m.normal]).reduce((sum, url) => sum + pixels * (url.startsWith(KTX2) ? 1 : 4), 0);
    return Math.ceil((bytes * 4) / 3);
};
const fail = (why) => {
    throw new Error(`bibliothèque de matériaux illisible : ${why}`);
};
const hex = (value) => (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? Number.parseInt(value.slice(1), 16) : fail(`couleur ${String(value)}`));
const image = (value) => (typeof value === "string" && (value.startsWith(JPEG) || value.startsWith(KTX2)) ? value : fail("texture hors du dépôt"));
function material(value) {
    const sizeM = value["sizeM"];
    if (typeof sizeM !== "number" || sizeM <= 0)
        fail(`taille de ${String(value["id"])}`);
    return {
        id: String(value["id"]),
        label: String(value["label"]),
        asset: String(value["asset"]),
        sizeM: sizeM,
        colour: hex(value["colour"]),
        tints: value["tints"].map(hex),
        albedo: image(value["albedo"]),
        normal: image(value["normal"]),
    };
}
/** Lit et vérifie une bibliothèque : textures embarquées seulement, familles qui citent des matériaux connus, budgets tenus. */
export function parseLibrary(json) {
    const root = json;
    if (root["schema"] !== 1)
        fail("schéma inconnu");
    const materials = root["materials"].map(material);
    if (materials.length === 0 || materials.length > MAX_LOCAL_MATERIALS)
        fail(`${String(materials.length)} matériau(x)`);
    const known = new Set(materials.map((m) => m.id));
    const families = {};
    for (const f of FAMILIES) {
        const list = (root["families"][f] ?? []);
        if (list.length === 0 || list.some((id) => !known.has(id)))
            fail(`famille ${f}`);
        families[f] = list;
    }
    const library = { itinerary: String(root["itinerary"]), provisional: root["colours"]["source"] !== "photos", textureSizePx: Number(root["textureSizePx"]), materials, families };
    if (textureBytes(library) > MAX_TEXTURE_BYTES)
        fail("budget de mémoire des textures dépassé");
    return library;
}
/** Les quartiers qui ont une bibliothèque, lus de l'index. */
export const LIBRARY_INDEX = index;
export const hasLocalMaterials = (itineraryId) => LIBRARY_INDEX.includes(itineraryId);
/** Le fichier de la bibliothèque d'un quartier de l'index (chargé à la demande). */
export const readLibrary = async (itineraryId) => (await import(`../../assets/materials/${itineraryId}.json`, { with: { type: "json" } })).default;
/** Le document injecté possède les images : aucun DOM global n'est requis par la scène. */
export function documentTexture(doc, url) {
    const image = doc.createElement("img");
    const texture = new Texture(image);
    image.addEventListener("load", () => { texture.needsUpdate = true; });
    image.src = url;
    return texture;
}
/** Les matériaux d'un quartier de l'index (bibliothèque lue et validée, textures créées une fois), sinon undefined. */
export async function localMaterialsFor(itineraryId, load = (url) => new TextureLoader().load(url), read = readLibrary) {
    if (!hasLocalMaterials(itineraryId))
        return undefined;
    const library = parseLibrary(await read(itineraryId));
    const cache = new Map();
    return {
        library,
        texture: (url, colour) => {
            const known = cache.get(url);
            if (known)
                return known;
            const texture = load(url);
            texture.wrapS = RepeatWrapping;
            texture.wrapT = RepeatWrapping;
            if (colour)
                texture.colorSpace = SRGBColorSpace;
            cache.set(url, texture);
            return texture;
        },
    };
}
