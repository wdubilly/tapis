// La végétation d'une région (gen-07, APP-003) : essences d'arbres pondérées, densité des jardinières et des buissons, lues de la
// recette en données (`ville/assets/recette-regions.json`, champ `vegetation`) ; aucune essence n'est écrite par ville.
// Repli, si ni le quartier, ni la région, ni « ailleurs » n'en disent rien : un feuillu seul, sans jardinière ni buisson.
/** Les essences connues du moteur : les feuillus du pack (ou l'arbre simple), les palmiers produits par code (`palm.js`), les cyprès du pack Kenney. */
export const ESSENCES = ["feuillu", "palmier", "cypres"];
export const DEFAULT_VEGETATION = { essences: { feuillu: 1 }, jardinieres: 0, buissons: 0 };
/** Densité relative (0 : aucune, 1 : densité de base, 4 au plus). */
export const MAX_DENSITY = 4;
const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const isDensity = (v) => typeof v === "number" && v >= 0 && v <= MAX_DENSITY;
const isWeight = (w) => typeof w === "number" && w > 0 && Number.isFinite(w);
/** La valeur `vegetation` d'une recette, ou undefined si elle est mal formée (essence inconnue, poids ou densité hors bornes). */
export function readVegetation(v) {
    if (!isRecord(v) || !isRecord(v.essences))
        return undefined;
    const entries = Object.entries(v.essences);
    if (entries.length === 0 || !entries.every(([name, w]) => ESSENCES.includes(name) && isWeight(w)))
        return undefined;
    if (!isDensity(v.jardinieres) || !isDensity(v.buissons))
        return undefined;
    return { essences: Object.fromEntries(entries), jardinieres: v.jardinieres, buissons: v.buissons };
}
/**
 * L'essence d'un arbre, tirée d'une graine (entier positif) selon les poids, parmi les essences dont le moteur a des modèles
 * (`available`, jamais vide) ; si aucune essence voulue n'a de modèle, la première disponible.
 */
export function essenceOf(seed, essences, available) {
    const kept = Object.entries(essences).filter(([name]) => available.includes(name));
    if (kept.length === 0)
        return available[0];
    const total = kept.reduce((sum, [, w]) => sum + w, 0);
    const r = ((seed % 10007) / 10007) * total;
    let acc = 0;
    const i = kept.findIndex(([, w]) => r < (acc += w));
    return kept[Math.max(0, i)][0];
}
