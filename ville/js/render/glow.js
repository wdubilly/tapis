// Le halo des lumières la nuit (profil Qualité) : vitres allumées, lampadaires, phares baignent d'une lueur douce. Une passe de
// plus sur l'image entière : réservée aux téléphones qui la tiennent, et inutile le jour où rien ne dépasse le seuil.
import { Vector2 } from "three";
/** Force, étendue et seuil de luminosité du halo : seules les sources vives (vitres, lampes) en reçoivent un. */
export const GLOW = { strength: 0.45, radius: 0.15, threshold: 0.85 };
/** Le halo n'est dessiné que la nuit, et seulement si le profil le demande. */
export const wantsGlow = (settings, night) => settings.glow === true && night === true;
/**
 * La chaîne de rendu avec halo : la scène, la lueur, puis la sortie (couleurs de l'écran). `passes` fournit les classes de
 * three/addons (EffectComposer, RenderPass, UnrealBloomPass, OutputPass), chargées seulement quand le halo est voulu.
 */
export function glowComposer(renderer, scene, camera, passes) {
    const composer = new passes.EffectComposer(renderer);
    composer.addPass(new passes.RenderPass(scene, camera));
    composer.addPass(new passes.UnrealBloomPass(new Vector2(1, 1), GLOW.strength, GLOW.radius, GLOW.threshold));
    composer.addPass(new passes.OutputPass());
    return composer;
}
