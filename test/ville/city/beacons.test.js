import { describe, expect, it } from "../../helpers/vitest.js";
import { BoxGeometry, Color } from "three";
import { BLINK_HZ, DIM, beaconsOf, blinker, leftOn } from "../../../ville/js/city/beacons.js";
import { AMBER_LIGHT, BLUE_LIGHT, RED_LIGHT } from "../../../ville/js/city/service-cars.js";
import { codeModels } from "../../../ville/js/city/traffic-shapes.js";
const at = (g, i) => { const c = g.getAttribute("color"); return [c.getX(i), c.getY(i), c.getZ(i)]; };
describe("les gyrophares", () => {
    it("chaque véhicule de service a ses feux, à gauche et à droite de sa rampe ; les autres véhicules, aucun", () => {
        const models = codeModels();
        for (const name of ["police-europe", "police-us", "ambulance", "camion-pompiers"]) {
            const b = beaconsOf(models.get(name).geometry);
            expect(b.some((x) => x.left)).toBe(true);
            expect(b.some((x) => !x.left)).toBe(true);
        }
        expect(beaconsOf(models.get("benne-ordures").geometry).length).toBeGreaterThan(0);
        expect(beaconsOf(models.get("rickshaw").geometry).length).toBe(0);
        expect(beaconsOf(new BoxGeometry(1, 1, 1)).length).toBe(0); // sans couleurs par sommet
        const us = beaconsOf(models.get("police-us").geometry);
        expect(us.filter((x) => x.left).every((x) => x.lit.equals(new Color(RED_LIGHT)))).toBe(true); // rouge à gauche, bleu à droite
        expect(us.filter((x) => !x.left).every((x) => x.lit.equals(new Color(BLUE_LIGHT)))).toBe(true);
        expect(new Color(AMBER_LIGHT).getHex()).toBe(0xf29a1f);
    });
    it("clignotent tour à tour, BLINK_HZ fois par seconde de chaque côté ; la couleur ne change qu'à la bascule", () => {
        expect([leftOn(0), leftOn(0.24), leftOn(0.26), leftOn(0.5)]).toEqual([true, true, false, true]);
        expect(BLINK_HZ).toBe(2);
        const g = codeModels().get("police-europe").geometry, b = beaconsOf(g), l = b.find((x) => x.left), r = b.find((x) => !x.left);
        const blink = blinker(g), color = g.getAttribute("color");
        blink(0);
        expect(at(g, l.i)[2]).toBeCloseTo(l.lit.b, 6);
        expect(at(g, r.i)[2]).toBeCloseTo(r.lit.b * DIM, 6);
        const v = color.version;
        blink(0.1);
        expect(color.version).toBe(v); // même côté : rien à refaire
        blink(0.3);
        expect(at(g, r.i)[2]).toBeCloseTo(r.lit.b, 6);
        expect(at(g, l.i)[2]).toBeCloseTo(l.lit.b * DIM, 6);
        expect(color.version).toBeGreaterThan(v);
        const none = new BoxGeometry(1, 1, 1);
        blinker(none)(0); // aucun feu : rien
        expect(none.getAttribute("color")).toBeUndefined();
    });
});
