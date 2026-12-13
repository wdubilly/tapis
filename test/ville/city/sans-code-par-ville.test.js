// gen-08, incrément 3 : le moteur de la ville ne décide d'aucun rendu par le nom d'une ville. Aucun texte (chaîne) du code de
// ville/js ne cite une ville du catalogue (identifiant, fichier, mot du nom) : tout passe par les données (recette, index des
// matériaux, catalogue). Les commentaires et les chemins d'import (le module « souq.js » garde son nom d'origine) ne comptent pas.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "../../helpers/vitest.js";
import catalog from "../../../ville/data/villes.json" with { type: "json" };

const ROOT = new URL("../../../ville/js/", import.meta.url).pathname;
const files = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : n.endsWith(".js") ? [join(dir, n)] : []));
/** Mots des étiquettes qui ne nomment pas un lieu (« Pune, vieille ville », « Rome, centre historique », « FC Road »). */
const GENERIC = new Set(["ville", "vieille", "road", "centre", "historique"]);
/** Les mots qui désignent une ville : identifiant, nom de fichier, mots propres de plus de trois lettres de l'étiquette. */
export const cityWords = (entries) => [...new Set(entries.flatMap((c) => [c.itinerary, c.file.replace(/^data\/|\.json$/g, ""), ...c.label.toLowerCase().split(/[^\p{L}-]+/u).filter((w) => w.length > 3 && !GENERIC.has(w))]))];
/** Les chaînes d'un source, sans les commentaires ni les chemins d'import. */
export function literals(source) {
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/^\s*(import|export) .* from ["'][^"']+["'];?$/gm, "").replace(/import\(["'`][^"'`]+["'`]/g, "");
    return [...code.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2]);
}
describe("aucun code propre à une ville (gen-08)", () => {
    it("APP-012: les mots des villes du catalogue sont relevés, ceux des étiquettes compris", () => {
        const words = cityWords(Object.values(catalog));
        for (const w of ["doha-souq-waqif", "souq-waqif", "pune", "rome", "doha", "corniche", "pune-fc-road"])
            expect(words).toContain(w);
        expect(words).not.toContain("ville");
    });
    it("APP-012: les chaînes d'un source excluent commentaires et imports", () => {
        const sample = '// "doha"\n/* "pune" */\nimport { a } from "./souq.js";\nconst x = import("./rome.js");\nconst y = "Rome" + `souk ${1}` + \'\\\'q\';';
        expect(literals(sample)).toEqual(["Rome", "souk ${1}", "\\'q"]);
    });
    it("APP-012: aucune chaîne du moteur (ville/js) ne nomme une ville du catalogue", () => {
        const words = cityWords(Object.values(catalog));
        const found = files(ROOT).flatMap((f) => literals(readFileSync(f, "utf8")).filter((s) => words.some((w) => s.toLowerCase().includes(w))).map((s) => `${f.slice(ROOT.length)} : ${s}`));
        expect(found).toEqual([]);
    });
});
