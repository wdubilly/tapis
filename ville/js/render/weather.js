// La pluie (gen-13, APP-006) : gouttes, ciel couvert, voile plus proche et sol mouillé qui prend la couleur du ciel. Facultative,
// réglée par l'utilisateur, réduite par le profil graphique (`rainDrops`, `wetGround`) ; aucune texture, aucun rendu de reflet.
import { BufferGeometry, Color, Float32BufferAttribute, LineBasicMaterial, LineSegments } from "three";
import { seededRandom } from "../city/facade-seed.js";
/** Portée de vue sous la pluie : le voile atteint son plafond à cette distance. */
export const RAIN_RANGE_M = 260;
/** La pluie tombe dans cette boîte autour du marcheur, qui reste au centre de la scène. */
const BOX_M = 24;
const HEIGHT_M = 12;
const FALL_MS = 11;
const DROP_M = 0.45;
export const SHADOWED = ["batiments", "reperes", "arbres", "lampadaires", "jardinieres", "figurants"];
const GROUND = ["sol", "voies", "verdure"];
const GREY = new Color(0x8a949c);
/** Mélange vers le gris ; la nuit reste la nuit. */
const greyed = (hex, t) => { const c = new Color(hex); const dim = 0.04 + 0.96 * Math.min(1, (c.r + c.g + c.b) / 1.5); return c.lerp(GREY.clone().multiplyScalar(dim), t).getHex(); };
/** La lumière sous un ciel couvert : peu de soleil, un ciel et un voile gris. */
export const overcastOf = (daylight) => ({ ...daylight, sunIntensity: daylight.sunIntensity * 0.3, hemiIntensity: daylight.hemiIntensity * 0.9, skyColor: greyed(daylight.skyColor, 0.7), fogColor: greyed(daylight.fogColor, 0.7), zenithColor: greyed(daylight.zenithColor, 0.7), horizonColor: greyed(daylight.horizonColor, 0.7) });
/** Le rideau de pluie : `drops` traits qui tombent, animés par le shader ; `now` donne les secondes. */
export function createRain(drops, now = () => performance.now() / 1000) {
    const random = seededRandom(20261213);
    const positions = [], tails = [];
    for (let i = 0; i < drops; i++) {
        const [x, y, z] = [(random() - 0.5) * BOX_M, random() * HEIGHT_M, (random() - 0.5) * BOX_M];
        positions.push(x, y, z, x, y, z);
        tails.push(0, DROP_M);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("tail", new Float32BufferAttribute(tails, 1));
    const material = new LineBasicMaterial({ color: 0xcfdbe4, transparent: true, opacity: 0.45, depthWrite: false, fog: false });
    const fall = { value: 0 };
    material.onBeforeCompile = (shader) => {
        shader.uniforms.fall = fall;
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "attribute float tail;\nuniform float fall;\n#include <common>")
            .replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed.y = mod(transformed.y - fall, ${HEIGHT_M.toFixed(1)}) + tail;`);
    };
    const rain = new LineSegments(geometry, material);
    rain.name = "pluie";
    rain.frustumCulled = false;
    rain.onBeforeRender = () => { fall.value = (now() * FALL_MS) % HEIGHT_M; };
    return rain;
}
/** Le sol mouillé : plus sombre, et d'autant plus couleur de ciel qu'on le regarde en biais (flaques par taches). */
export function wetten(material, skyColor) {
    const before = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    const sky = { value: new Color(skyColor) };
    material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        shader.uniforms.wetSky = sky;
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "varying vec2 vWet;\n#include <common>").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWet = transformed.xy + transformed.yz;");
        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "uniform vec3 wetSky;\nvarying vec2 vWet;\n#include <common>")
            .replace("#include <opaque_fragment>", `float puddle = smoothstep(0.45, 0.6, sin(vWet.x * 1.1) * sin(vWet.y * 1.3 + 1.3) + 0.3 * sin(vWet.x * 3.1 + vWet.y * 1.7));
float glance = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normalize(vNormal))), 0.0, 1.0), 2.0);
outgoingLight = mix(outgoingLight * 0.66, wetSky, glance * (0.1 + 0.3 * puddle));
#include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => `${key}|mouille`;
}
/** Fait pleuvoir sur la scène, selon le profil ; rend le rideau de pluie ajouté. */
export function applyRain(scene, settings, skyColor, now) {
    if (settings.wetGround)
        for (const name of GROUND)
            scene.traverse((o) => { if (o.name === name && o.material) wetten(o.material, skyColor); });
    const rain = createRain(settings.rainDrops, now);
    scene.add(rain);
    return rain;
}
