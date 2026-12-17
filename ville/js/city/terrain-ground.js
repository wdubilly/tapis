// Le sol de la ville sur son relief (gen-16) : maillé au pas de la grille de hauteurs, posé un peu sous les voies (elles suivent
// la grille de plus près). Où la pente est raide, la roche affleure : la teinte du sol passe à celle de la pierre, même quand
// OpenStreetMap n'en note pas (il note rarement la roche nue d'un flanc de colline).
import { Color, Float32BufferAttribute, Mesh, PlaneGeometry } from "three";
import { raised } from "./drape.js";
import { FLAT } from "./terrain.js";
import { toonMaterial } from "./toon.js";
export const GROUND_SIZE_M = 3000;
const GROUND_SINK_M = 0.05;
/** La roche commence à 25 % de pente et couvre tout à 45 %. */
export const ROCK_FROM = 0.25;
export const ROCK_FULL = 0.45;
export const ROCK_COLOUR = 0xa39b8b;
/** La pente (sans unité) en (x, z), lue sur ±`d` mètres. */
export const slopeAt = (heightAt, x, z, d) => Math.hypot(heightAt(x + d, z) - heightAt(x - d, z), heightAt(x, z + d) - heightAt(x, z - d)) / (2 * d);
/** La part de roche (0 à 1) en (x, z), selon la pente. */
const rockShare = (heightAt, x, z, d) => Math.min(1, Math.max(0, (slopeAt(heightAt, x, z, d) - ROCK_FROM) / (ROCK_FULL - ROCK_FROM)));
/** Un bois sur un flanc raide : la roche y perce, jusqu'à `most` de la teinte (couleurs par sommet de la verdure). */
export const ROCK_IN_WOODS = 0.6;
export function rockOnSlopes(mesh, heightAt, d, most = ROCK_IN_WOODS) {
    const position = mesh.geometry.getAttribute("position"), colour = mesh.geometry.getAttribute("color");
    const [rock, mix] = [new Color(ROCK_COLOUR), new Color()];
    for (let i = 0; i < (colour === undefined ? 0 : position.count); i++) {
        mix.fromBufferAttribute(colour, i).lerp(rock, most * rockShare(heightAt, position.getX(i), position.getZ(i), d));
        colour.setXYZ(i, mix.r, mix.g, mix.b);
    }
    if (colour)
        colour.needsUpdate = true;
    return mesh;
}
/** Le sol : un plan à plat sans relief ; avec relief, un maillage de la grille, teinté de roche sur les pentes raides. */
export function buildGround(terrain, heightAt, colour) {
    if (terrain === undefined || heightAt === FLAT) {
        const ground = new Mesh(new PlaneGeometry(GROUND_SIZE_M, GROUND_SIZE_M).rotateX(-Math.PI / 2), toonMaterial({ color: new Color(colour) }));
        ground.name = "sol";
        return ground;
    }
    const cells = Math.ceil(GROUND_SIZE_M / terrain.stepM);
    const geometry = raised(new PlaneGeometry(GROUND_SIZE_M, GROUND_SIZE_M, cells, cells).rotateX(-Math.PI / 2), (x, z) => heightAt(x, z) - GROUND_SINK_M);
    const [soil, rock, mix] = [new Color(colour), new Color(ROCK_COLOUR), new Color()];
    const position = geometry.getAttribute("position"), colours = [];
    for (let i = 0; i < position.count; i++) {
        colours.push(...mix.copy(soil).lerp(rock, rockShare(heightAt, position.getX(i), position.getZ(i), terrain.stepM / 2)).toArray());
    }
    geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
    const ground = new Mesh(geometry, toonMaterial({ vertexColors: true }));
    ground.name = "sol";
    return ground;
}
