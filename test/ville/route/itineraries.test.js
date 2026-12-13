import { describe, expect, it } from "../../helpers/vitest.js";
import { CATALOG } from "../../../ville/js/city/cities.js";
import { DEFAULT_ITINERARY_ID, ITINERARIES } from "../../../ville/js/route/itineraries.js";
describe("itinéraires", () => {
    it("propose les quatre balades de la mission, dans l'ordre de MISSION.md, puis les villes créées par la commande", () => {
        expect(ITINERARIES.map((i) => i.name)).toEqual([
            "Pune Vieille ville",
            "Pune FC Road",
            "Doha Corniche",
            "Doha Souq Waqif",
            "Rome centro storico",
        ]);
        expect(ITINERARIES.find((i) => i.id === DEFAULT_ITINERARY_ID)?.available).toBe(true);
    });
    it("tous peuvent démarrer : toutes ont leur ville dans le dépôt", () => {
        expect(ITINERARIES.filter((i) => i.available).map((i) => i.id)).toEqual(["pune-vieille-ville", "pune-fc-road", "doha-corniche", DEFAULT_ITINERARY_ID, "rome"]);
    });
    it("APP-003: la liste est lue dans le catalogue des villes, dans son ordre, sans autre source", () => {
        expect(ITINERARIES.map((i) => i.id)).toEqual(CATALOG.map((c) => c.itinerary));
    });
    it("chaque itinéraire a un identifiant unique", () => {
        expect(new Set(ITINERARIES.map((i) => i.id)).size).toBe(ITINERARIES.length);
    });
});
