// Les boutiques du rez-de-chaussée, décidées par règle de région (APP-008) : un usage relevé dans OpenStreetMap (`shop`, `amenity`,
// `building=retail`) donne une boutique « relevée » ; sans usage, une part de la région est ajoutée par règle (APP-013).
import { SHOP_KINDS } from "./facade-family.js";
import { buildingSeed, seededRandom } from "./facade-seed.js";
const SHOP_RULES = {
    provence: { share: 0.15, awnings: ["striped", "flat", "none"], entryM: 1.1 },
    italie: { share: 0.2, awnings: ["striped", "none", "flat"], entryM: 1.1 },
    caucase: { share: 0.2, awnings: ["flat", "none"], entryM: 1.2 },
    "france-nord": { share: 0.15, awnings: ["striped", "none"], entryM: 1.1 },
    inde: { share: 0.5, awnings: ["striped", "striped", "flat"], entryM: 1.6 },
    golfe: { share: 0.35, awnings: ["arcade", "flat", "arcade"], entryM: 1.3 },
    "amerique-nord": { share: 0.7, awnings: ["flat", "none", "flat"], entryM: 1.4, maxFloors: 80 },
    balkans: { share: 0.3, awnings: ["flat", "none", "striped"], entryM: 1.2 },
    portugal: { share: 0.3, awnings: ["none", "flat", "none"], entryM: 1.1 },
    "ocean-indien": { share: 0.4, awnings: ["arcade", "flat", "arcade"], entryM: 1.3 },
    "royaume-uni": { share: 0.25, awnings: ["flat", "none", "striped"], entryM: 1.1 },
    espagne: { share: 0.3, awnings: ["striped", "flat", "none"], entryM: 1.2 },
    japon: { share: 0.45, awnings: ["flat", "none", "flat"], entryM: 1.3 },
    "pays-bas": { share: 0.2, awnings: ["none", "striped", "flat"], entryM: 1.1 },
    maghreb: { share: 0.45, awnings: ["striped", "arcade", "flat"], entryM: 1.3 },
    floride: { share: 0.4, awnings: ["flat", "striped", "none"], entryM: 1.3 },
    ailleurs: { share: 0.2, awnings: ["flat", "none", "striped"], entryM: 1.1 },
};
/** Les balises sans usage précis : seules elles peuvent recevoir une boutique par règle (jamais une église ni une maison). */
const UNDECIDED_KINDS = new Set(["", "yes", "apartments"]);
/** Au-delà, un immeuble n'a pas de boutique de plain-pied par règle. */
const MAX_SHOP_FLOORS = 5;
export function shopOf(building, region, floors) {
    const rule = SHOP_RULES[region] ?? SHOP_RULES.ailleurs;   // une région sans règle propre prend celle d'« ailleurs »
    const draw = seededRandom(buildingSeed(building) ^ 0x5409);
    const [share, pick] = [draw(), draw()];
    const relevé = building.usage !== undefined || SHOP_KINDS.has(building.kind ?? "");
    const origin = relevé
        ? "releve"
        : UNDECIDED_KINDS.has(building.kind ?? "") && floors <= (rule.maxFloors ?? MAX_SHOP_FLOORS) && share < rule.share
            ? "regle"
            : undefined;
    const awning = origin === undefined ? "none" : rule.awnings[Math.floor(pick * rule.awnings.length)];
    return { shop: origin !== undefined, origin, awning, entryM: rule.entryM };
}
