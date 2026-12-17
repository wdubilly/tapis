// La lumière de la ville suit l'heure réelle de l'utilisateur (APP-011) : fonctions pures, sans three.js, pour que
// les tests mesurent la courbe du jour sans rendu. Une heure illisible retombe sur midi : jamais une ville noire.
// Les couleurs du plein jour viennent de l'ambiance de la région (render/ambiance-style.js).
import { DEFAULT_AMBIANCE } from "./ambiance-style.js";
export const FALLBACK_HOUR = 12;
const DAY_START_H = 6;
const DAY_END_H = 18;
/** Hauteur minimale du soleil : la nuit, la lumière reste au-dessus de la ville, jamais sous le sol. */
const MIN_SUN_Y = 0.2;
const NIGHT_SKY = 0x101a2c;
const LOW_SUN = 0xffb07a;
/** Le ciel en dégradé : plus profond au zénith, plus clair et voilé à l'horizon (le brouillard en prend la teinte). */
const NIGHT_ZENITH = 0x050a18;
const NIGHT_HORIZON = 0x1c2840;
/** La lumière renvoyée par le sol (hémisphère) : un sable chaud le jour, qui réchauffe les murs à l'ombre ; presque éteinte la nuit. */
const NIGHT_GROUND = 0x14120f;
const DAY_GROUND = 0xd6bf98;
/** Lever et coucher : l'horizon rougeoie quand le soleil est bas, un peu avant comme un peu après qu'il passe l'horizon. */
const DUSK = 0xf2a066;
const DUSK_PEAK = 0.05;
const DUSK_SPAN = 0.25;
const DUSK_STRENGTH = 0.7;
/** Part de l'orangé que garde le brouillard : le ciel rougeoie, la ville garde ses couleurs. */
export const DUSK_FOG_SHARE = 0.25;
/** La part d'orangé à l'horizon (0 à DUSK_STRENGTH) selon la hauteur du soleil : nulle en plein jour et en pleine nuit. */
export const duskGlow = (elevation) => DUSK_STRENGTH * Math.max(0, 1 - Math.abs(elevation - DUSK_PEAK) / DUSK_SPAN);
/** La nuit, la lumière directe est celle de la lune : froide, jamais l'orangé du coucher. */
const MOON = 0x8fa4d0;
const HIGH_SUN = 0xffffff;
/** Heure décimale locale (0 à 24) ; une date illisible retombe sur l'heure de repli. */
export function hourOfDay(date) {
    if (!Number.isFinite(date.getTime()))
        return FALLBACK_HOUR;
    return date.getHours() + date.getMinutes() / 60;
}
/** Hauteur du soleil : 1 à midi, 0 au lever et au coucher, négative la nuit. */
export function sunElevation(hour) {
    return Math.sin((Math.PI * (hour - DAY_START_H)) / (DAY_END_H - DAY_START_H));
}
/** Mélange deux couleurs hexadécimales, canal par canal (`t` de 0 à 1). */
function mix(from, to, t) {
    const channel = (shift) => {
        const a = (from >> shift) & 0xff;
        return Math.round(a + (((to >> shift) & 0xff) - a) * t);
    };
    return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
/** Les nuages : blancs le jour, bleu nuit la nuit. */
const NIGHT_CLOUD = 0x2a3550;
const DAY_CLOUD = 0xffffff;
/** La lumière à une heure donnée : le soleil monte du lever au zénith, la nuit garde une lueur froide. */
export function daylightAt(hour, ambiance = DEFAULT_AMBIANCE) {
    const elevation = sunElevation(hour);
    const day = Math.min(1, Math.max(0, elevation));
    // La lumière monte vite dès que le soleil passe l'horizon (racine) : l'heure dorée est claire, pas un demi-jour terne.
    const lit = Math.sqrt(day);
    const azimuth = (Math.PI * (hour - DAY_START_H)) / (DAY_END_H - DAY_START_H);
    const sky = mix(NIGHT_SKY, ambiance.ombre, lit);
    const clear = mix(NIGHT_HORIZON, ambiance.horizon, lit);
    const horizon = mix(clear, DUSK, duskGlow(elevation));
    return {
        sun: { x: Math.cos(azimuth), y: Math.max(MIN_SUN_Y, elevation), z: 0.3 },
        sunIntensity: 0.25 + 1.35 * lit,
        sunColor: elevation < 0 ? MOON : mix(LOW_SUN, HIGH_SUN, day),
        hemiIntensity: 0.35 + 1.0 * lit,
        skyColor: sky,
        zenithColor: mix(NIGHT_ZENITH, ambiance.zenith, lit),
        cloudColor: mix(mix(NIGHT_CLOUD, DAY_CLOUD, lit), DUSK, duskGlow(elevation) * 0.5),
        clouds: ambiance.nuages,
        horizonColor: horizon,
        groundColor: mix(NIGHT_GROUND, DAY_GROUND, lit),
        fogColor: mix(clear, DUSK, duskGlow(elevation) * DUSK_FOG_SHARE),
        night: elevation < 0,
    };
}
/** La lumière de l'heure réelle ; l'horloge est injectée pour que les tests fixent l'heure. */
export function daylightNow(now, ambiance) {
    return daylightAt(hourOfDay(now()), ambiance);
}
/** L'heure qui éclaire la ville : celle du téléphone (« reel »), ou un plein jour ou une nuit choisis par l'utilisateur. */
export function clockFor(light, date) {
    const hour = { jour: 10, nuit: 22 }[light];
    return hour === undefined ? date : new Date(2000, 0, 1, hour);
}
