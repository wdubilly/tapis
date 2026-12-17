import { describe, expect, it } from "../../helpers/vitest.js";
import { Group, Matrix4, Vector3 } from "three";
import { DEFAULT_FAUNA, FLIGHT_S, FLOCK_AHEAD_M, FLOCK_SIZE, GULLS_PER_UNIT, MAX_FAUNA, PIGEONS_PER_GROUP, TAKE_OFF_M, birdGeometry, flockAt, gullAt, pigeonAt, pigeonGroup, readFauna, stepPigeons, wingsAt } from "../../../ville/js/render/birds.js";
import { CROSSING_S, PIGEONS_NAME, PLANE_HEIGHT_M, PLANE_PERIOD_S, SKY_LIFE_NAME, createSkyLife, planeAt, planeMesh } from "../../../ville/js/render/sky-life.js";
import { styleOf } from "../../../ville/js/city/region-palette.js";
const counter = () => { let i = 0; return () => ((i++ * 0.37) % 1); };
const place = (d) => ({ at: { x: d, z: 0 }, across: { x: 0, z: 1 } });
const matrixOf = (mesh, i) => { const m = new Matrix4(); mesh.getMatrixAt(i, m); return new Vector3().setFromMatrixPosition(m); };
describe("la faune de la recette", () => {
    it("lit des nombres de 0 à 4 par espèce, complète les manquants, refuse le reste", () => {
        expect(readFauna({ mouettes: 2 })).toEqual({ ...DEFAULT_FAUNA, mouettes: 2 });
        for (const bad of [null, [], "x", { corbeaux: 1 }, { vols: -1 }, { vols: MAX_FAUNA + 1 }, { vols: 1.5 }]) expect(readFauna(bad)).toBe(undefined);
        expect(styleOf([-8.61, 41.15]).faune.mouettes).toBeGreaterThan(0);   // Porto : des mouettes
        expect(styleOf([2.35, 48.85]).faune.pigeons).toBe(3);                // Paris : des pigeons
    });
    it("un oiseau en V ; les ailes battent, ou restent levées pendant une glissade", () => {
        expect(birdGeometry().getAttribute("position").count).toBe(12);
        expect(wingsAt(0, 2, 2, 0)).toBeCloseTo(1); expect(wingsAt(1, 2, -2, 0)).toBe(0.45);
    });
    it("un vol tourne autour du marcheur, en V derrière son premier ; les mouettes planent plus bas", () => {
        const birds = flockAt(0, 3), lead = birds[0], ahead = { x: Math.sin(lead.yaw), z: Math.cos(lead.yaw) };
        expect(birds).toHaveLength(FLOCK_SIZE); expect(Math.hypot(lead.x, lead.z + FLOCK_AHEAD_M)).toBeCloseTo(70, 0); expect(gullAt(0, 1).z).toBeLessThan(0);   // devant le marcheur
        for (const b of birds.slice(1)) expect((b.x - lead.x) * ahead.x + (b.z - lead.z) * ahead.z).toBeLessThan(0);
        const later = flockAt(0, 3.1)[0];   // il avance dans le sens de son cap
        expect((later.x - lead.x) * ahead.x + (later.z - lead.z) * ahead.z).toBeGreaterThan(0);
        expect(flockAt(1, 3)[0].y).toBeGreaterThan(lead.y); expect(gullAt(2, 3).y).toBeLessThan(lead.y);
    });
    it("les pigeons picorent devant, s'envolent quand on approche, et reparaissent plus loin", () => {
        const random = counter(), g = pigeonGroup(0, 100, random);
        expect(g.spotM).toBeGreaterThan(100 + TAKE_OFF_M); expect(stepPigeons(g, 100, 1, random)).toBe(g);
        const up = stepPigeons(g, g.spotM - TAKE_OFF_M, 5, random), ground = () => 2;
        expect(up.lift).toBe(5); expect(stepPigeons(up, g.spotM, 5 + FLIGHT_S / 2, random)).toBe(up);
        expect(stepPigeons(up, g.spotM, 5 + FLIGHT_S + 1, random).spotM).toBeGreaterThan(g.spotM);
        const sitting = pigeonAt(g, 1, { x: 0, z: 0 }, { x: 0, z: 1 }, ground, 1), flying = pigeonAt(up, 1, { x: 0, z: 0 }, { x: 0, z: 1 }, ground, 8);
        expect(sitting.y).toBeLessThan(2.2); expect(sitting.wings).toBeGreaterThan(2); expect(Math.abs(sitting.z)).toBeGreaterThan(2);   // sur le côté du parcours
        expect(flying.y).toBeGreaterThan(sitting.y + 5); expect(Math.abs(flying.z)).toBeGreaterThan(Math.abs(sitting.z));
    });
});
describe("le ciel animé", () => {
    it("un avion passe très haut de temps en temps, chaque fois sur une autre ligne, à portée de la caméra", () => {
        expect(planeAt(10, 0)).toBe(null); expect(planeAt(CROSSING_S + 1, 1)).toBe(null);
        const a = planeAt(CROSSING_S / 2, 1), b = planeAt(PLANE_PERIOD_S + CROSSING_S / 2, 1);
        expect(a.y).toBe(PLANE_HEIGHT_M); expect(b.yaw).not.toBe(a.yaw);
        for (let t = 0; t < CROSSING_S; t += 4) { const p = planeAt(t, 1); expect(p.x ** 2 + p.y ** 2 + p.z ** 2).toBeLessThan(1000 ** 2); }
        expect(planeAt(PLANE_PERIOD_S / 2 + 1, 2)).not.toBe(null);   // deux avions : deux fois plus souvent
        expect(planeMesh().children).toHaveLength(2);                 // l'avion et sa traînée
    });
    it("pose oiseaux, pigeons et avion, les anime à chaque image, et les retire ; rien la nuit", () => {
        const scene = new Group(), city = new Group(), fauna = { vols: 1, mouettes: 1, pigeons: 1, avions: 1 };
        const life = createSkyLife({ scene, city, fauna, place, ground: () => 0, random: counter(), night: false });
        const sky = scene.getObjectByName(SKY_LIFE_NAME), pigeons = city.getObjectByName(PIGEONS_NAME), plane = scene.children.find((o) => o.type === "Group");
        expect(sky.count).toBe(FLOCK_SIZE + GULLS_PER_UNIT); expect(pigeons.count).toBe(3 * PIGEONS_PER_GROUP);
        life.frame(CROSSING_S / 2, 0);
        expect(matrixOf(sky, 0).y).toBeGreaterThan(25); expect(plane.visible).toBe(true); expect(plane.position.y).toBe(PLANE_HEIGHT_M);
        expect(Math.abs(matrixOf(pigeons, 0).z)).toBeGreaterThan(2);
        life.frame(CROSSING_S + 1, 500);
        expect(plane.visible).toBe(false);
        life.dispose();
        expect(scene.children).toHaveLength(0); expect(city.children).toHaveLength(0);
        const dark = new Group();
        createSkyLife({ scene: dark, city: new Group(), fauna, place, ground: () => 0, random: counter(), night: true }).frame(1, 0);
        expect(dark.children).toHaveLength(0);
    });
});
