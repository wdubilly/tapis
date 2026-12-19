// Les villes connues, lues dans le catalogue `ville/data/villes.json` (seule source, APP-003) : chacune est un extrait
// OpenStreetMap et une boucle (APP-002) dans ville/data/. Aucun import écrit par ville : la commande du générateur en ajoute une,
// elle apparaît. Sur téléphone, seule la ville choisie est chargée (`loadCity`), pas tout le catalogue.
import catalog from "../../data/villes.json" with { type: "json" };
import { paletteOf } from "./region-palette.js";
import { loadSouq } from "./souq-data.js";
import { fingerprint } from "./fingerprint.js";
import { remember } from "./memo.js";
export const CATALOG = Object.values(catalog);
const stemOf = (file) => file.replace(/^data\//, "").replace(/\.json$/, "");
async function read(entry) {
    const stem = stemOf(entry.file);
    const [extract, loop] = await Promise.all([
        import(`../../data/${stem}.json`, { with: { type: "json" } }),
        // une autre boucle de la ville (courte…) a son fichier à elle, sur le même extrait
        import(`../../data/${entry.loop ? stemOf(entry.loop) : stem + "-boucle"}.json`, { with: { type: "json" } }),
    ]);
    const start = loop.default.geometry.coordinates[0];
    let print; // l'empreinte des données, calculée une fois, seulement si une mémoire est là (memo.js)
    return (memo) => {
        memo?.use(() => (print ??= fingerprint([extract.default, loop.default])));
        return remember(memo, "souq", () => loadSouq(extract.default, loop.default, paletteOf([start[0], start[1]])));
    };
}
const CITIES = new Map();
const unknown = (id) => new Error(`Itinéraire « ${id} » : aucune ville dans le dépôt.`);
/** Charge l'extrait et la boucle d'une ville (une seule fois), puis la rend comme `cityFor`. */
export async function loadCity(itineraryId, memo) {
    if (!CITIES.has(itineraryId)) {
        const entry = CATALOG.find((e) => e.itinerary === itineraryId);
        if (!entry)
            throw unknown(itineraryId);
        CITIES.set(itineraryId, await read(entry));
    }
    return cityFor(itineraryId, memo);
}
/**
 * La ville et la boucle d'un itinéraire déjà chargé ; un identifiant inconnu ou pas chargé est une erreur, pas un repli muet (QUA-002).
 * `memo` (memo.js) : la ville convertie est relue de l'appareil si elle y est gardée pour ces données, sinon calculée et gardée.
 */
export function cityFor(itineraryId, memo) {
    const load = CITIES.get(itineraryId);
    if (!load)
        throw CATALOG.some((e) => e.itinerary === itineraryId) ? new Error(`Ville « ${itineraryId} » pas encore chargée (loadCity).`) : unknown(itineraryId);
    return load(memo);
}
