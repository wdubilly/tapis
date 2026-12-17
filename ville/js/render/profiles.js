/** Le repli : le profil qui garde le rendu d'avant les profils, utilisé quand rien ne permet de choisir. */
export const FALLBACK_PROFILE = "equilibre";
export const PROFILES = [
    { id: "performance", label: "Performance", settings: { outlines: false, facades: "reduced", richCity: false, markings: false, fog: false, maxTrees: 100, maxFurniture: 120, maxGeneratedLamps: 100, maxVehicles: 8, maxPedestrians: 16, pixelRatio: 1, xrScale: 0.8, rainDrops: 150, wetGround: false, shadows: false, shadowPx: 1024, glow: false } },
    { id: "equilibre", label: "Équilibré", settings: { outlines: false, facades: "full", richCity: true, markings: true, fog: true, maxTrees: 200, maxFurniture: 250, maxGeneratedLamps: 150, maxVehicles: 14, maxPedestrians: 24, pixelRatio: 1.25, xrScale: 1, rainDrops: 500, wetGround: true, shadows: true, shadowPx: 1024, glow: false } },
    { id: "qualite", label: "Qualité", settings: { outlines: true, facades: "full", richCity: true, markings: true, fog: true, maxTrees: 300, maxFurniture: 400, maxGeneratedLamps: 300, maxVehicles: 30, maxPedestrians: 60, pixelRatio: 2, xrScale: 1.2, rainDrops: 900, wetGround: true, shadows: true, shadowPx: 2048, glow: true } },
];
export function isProfileId(value) {
    return PROFILES.some((profile) => profile.id === value);
}
/** Les réglages d'un profil ; un identifiant inconnu retombe sur le repli. */
export function settingsOf(id) {
    const found = PROFILES.find((profile) => profile.id === id) ?? PROFILES.find((profile) => profile.id === FALLBACK_PROFILE);
    return found.settings;
}
/** Le ratio de pixels appliqué : celui du profil, sans dépasser celui de l'écran (ni descendre sous 0,5). */
export function appliedPixelRatio(settings, devicePixelRatio) {
    const screen = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
    return Math.max(0.5, Math.min(settings.pixelRatio, screen));
}
/** Les options de la scène de la ville réglées par un profil (`createSouqScene`). */
export function sceneOptionsOf(settings) {
    const { outlines, facades, richCity, markings, maxTrees, maxFurniture, maxGeneratedLamps, maxVehicles, maxPedestrians } = settings;
    return { outlines, facades, richCity, markings, maxTrees, maxFurniture, maxGeneratedLamps, maxVehicles, maxPedestrians };
}
