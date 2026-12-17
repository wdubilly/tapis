// L'ambiance de la scène (APP-011) : la lumière de l'heure réelle, le ciel et le brouillard, les sons facultatifs.
// Au casque, le ciel reste le réel (aucun fond n'est jamais posé) et le brouillard reste sous son plafond (APP-001).
import { Color, DirectionalLight, Fog, HemisphereLight } from "three";
import { STREET_LIGHTS_NAME } from "../city/street-lights.js";
import { NIGHT } from "../city/toon.js";
import { daylightNow } from "../render/daylight.js";
import { SKY_NAME, buildSky, paintSky } from "../render/sky.js";
import { CLOUDS_NAME, buildClouds, paintClouds } from "../render/clouds.js";
import { fogFor, fogSummary } from "../render/fog.js";
import { RAIN_RANGE_M, overcastOf } from "../render/weather.js";
import { soundGain, startAmbienceSound } from "./ambience-sound.js";
/** Règle les lumières déjà posées dans la scène sur la lumière du moment, et allume les lanternes la nuit. */
function applyLights(scene, daylight) {
    let lanterns = "absentes";
    // Les fenêtres des façades s'allument la nuit (toon.js).
    NIGHT.value = daylight.night ? 1 : 0;
    scene.traverse((object) => {
        if (object.name === STREET_LIGHTS_NAME) {
            object.visible = daylight.night;
            lanterns = daylight.night ? "allumées" : "éteintes";
        }
        if (object instanceof HemisphereLight) {
            object.intensity = daylight.hemiIntensity;
            object.color.set(daylight.skyColor);
            object.groundColor.set(daylight.groundColor);
        }
        if (object instanceof DirectionalLight) {
            object.intensity = daylight.sunIntensity;
            object.color.set(daylight.sunColor);
            object.position.set(daylight.sun.x, daylight.sun.y, daylight.sun.z);
        }
    });
    return lanterns;
}
/** Applique l'ambiance à la scène et démarre le son choisi ; `stop` coupe le son. */
export function startAmbience(options) {
    const clear = daylightNow(options.now, options.ambiance);
    const daylight = options.overcast ? overcastOf(clear) : clear;
    const lanterns = applyLights(options.scene, daylight);
    // Au casque, aucun ciel n'est posé : le fond est le passthrough, donc le réel (APP-001). Sur écran, la voûte en dégradé.
    options.scene.background = options.target === "ecran" ? new Color(daylight.horizonColor) : null;
    if (options.target === "ecran") {
        const sky = options.scene.getObjectByName(SKY_NAME);
        if (sky)
            paintSky(sky, daylight);
        else
            options.scene.add(buildSky(daylight));
        // les nuages de l'ambiance de la région, par-dessus la voûte : un seul maillage, recoloré à chaque lumière
        const clouds = options.scene.getObjectByName(CLOUDS_NAME);
        if (clouds)
            paintClouds(clouds, daylight);
        else {
            const built = buildClouds(daylight);
            if (built)
                options.scene.add(built);
        }
    }
    let sound = startAmbienceSound(options.window, options.soundPct, options.sounds);
    let volume = options.soundPct;
    const ambience = {
        daylight, fog: null, lanterns, summary: "",
        stop: () => { sound.stop(); },
        update: (enabled, soundPct) => {
            ambience.fog = enabled ? fogFor(options.target, daylight.fogColor, options.overcast ? RAIN_RANGE_M : undefined) : null;
            options.scene.fog = ambience.fog ? new Fog(ambience.fog.color, ambience.fog.near, ambience.fog.far) : null;
            if (volume !== soundPct) {
                sound.stop();
                sound = startAmbienceSound(options.window, soundPct, options.sounds);
                volume = soundPct;
            }
            ambience.summary = `${fogSummary(ambience.fog)} · sons ${String(Math.round(soundGain(soundPct) * 100))} %`;
        },
    };
    ambience.update(options.fog, options.soundPct);
    return ambience;
}
