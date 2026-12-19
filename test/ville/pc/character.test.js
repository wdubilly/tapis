import { describe, expect, it } from "../../helpers/vitest.js";
import { CHOICES, KINDS, NAMES, characterFor, rigOf } from "../../../ville/js/pc/character.js";
describe("choix du personnage", () => {
    it("un choix précis est respecté, quel que soit le sexe du profil", () => {
        for (const k of KINDS) for (const sex of ["h", "f", ""]) expect(characterFor(k, sex)).toBe(k);
    });
    it("« auto » suit le sexe du profil : drwil pour un homme, Ley pour une femme, un chien sans sexe renseigné", () => {
        expect(characterFor("avatar", "")).toBe("avatar"); expect(characterFor("auto", "h")).toBe("drwil"); expect(characterFor("auto", "f")).toBe("ley");
        expect(characterFor("auto", "")).toBe("chien"); expect(characterFor("auto", undefined)).toBe("chien"); expect(characterFor("inconnu", "f")).toBe("ley");
        expect(CHOICES).toEqual(["auto", "drwil", "ley", "chien"]);
    });
    it("les noms écrits sur le sac, et la caméra plus près d'un chien", () => {
        expect(NAMES).toEqual({ drwil: "drwil", ley: "Ley" });
        expect(rigOf("chien")).toBe("chien"); expect(rigOf("ley")).toBe("humain"); expect(rigOf("drwil")).toBe("humain");
    });
});
