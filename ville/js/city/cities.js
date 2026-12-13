// Les villes que le casque sait afficher, lues dans le catalogue `app/data/villes.json` (seule source, APP-003) : chacune est un
// extrait OpenStreetMap et une boucle versionnés dans app/data/ (APP-002). Aucun import écrit par ville : la commande
// `npm run city` en ajoute une, elle apparaît. Les fichiers sont chargés à l'évaluation du module (await de tête), car les tests
// tournent sans la transformation de Vite : pas d'`import.meta.glob`.
import catalog from "../../data/villes.json" with { type: "json" };
import { paletteOf } from "./region-palette.js";
import { loadSouq } from "./souq-data.js";
export const CATALOG = Object.values(catalog);
const stemOf = (file) => file.replace(/^data\//, "").replace(/\.json$/, "");
async function read(entry) {
    const stem = stemOf(entry.file);
    const [extract, loop] = await Promise.all([
        import(`../../data/${stem}.json`, { with: { type: "json" } }),
        import(`../../data/${stem}-boucle.json`, { with: { type: "json" } }),
    ]);
    const start = loop.default.geometry.coordinates[0];
    return () => loadSouq(extract.default, loop.default, paletteOf([start[0], start[1]]));
}
const CITIES = new Map(await Promise.all(CATALOG.map(async (entry) => [entry.itinerary, await read(entry)])));
/** La ville et la boucle de l'itinéraire ; un identifiant sans ville dans le catalogue est une erreur, pas un repli muet (QUA-002). */
export function cityFor(itineraryId) {
    const load = CITIES.get(itineraryId);
    if (!load)
        throw new Error(`Itinéraire « ${itineraryId} » : aucune ville dans le dépôt.`);
    return load();
}
