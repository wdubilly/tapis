// Promenade en ville 3D dans Treadtrek : la ville choisie, vue à hauteur d'yeux dans le cadre de la séance (#citybox), avancée de
// la distance marchée sur le tapis. Glisser le doigt (ou la souris) tourne le regard ; un double appui le remet droit devant.
// Dessin seulement (WebGL, boucle d'images) : hors couverture, comme décidé à l'import ; les règles appelées sont testées.
import { WebGLRenderer } from "three";
import { loadCity } from "./city/cities.js";
import { openMemo } from "./city/memo.js";
import { createLiveCity } from "./city/live-city.js";
import { styleOf, wallMaterialsAt } from "./city/region-palette.js";
import { placeOnRoute } from "./city/souq.js";
import { cityMap } from "./city/minimap.js";
import { applySkinRendering, skin } from "./city/skin.js";
import { besideYaw, createGlance, wallInView } from "./pc/glance.js";
import { footprintOf, nearBuilding } from "./city/lamp-rule.js";
import { pointAt } from "./route/path.js";
import { createGlide } from "./pc/glide.js";
import { EYE_HEIGHT_M, NO_LOOK, lookOrientation, turn } from "./pc/look.js";
import { frameFor } from "./pc/frame.js";
import { advance, followRig, smoothSpeed } from "./pc/gait.js";
import { createGestures, stepGestures } from "./pc/gesture.js";
import { labelTexture } from "./pc/label.js";
import { NAMES, characterFor, rigOf } from "./pc/character.js";
import { buildDog } from "./pc/dog.js";
import { buildWalker } from "./pc/walker.js";
import { clockFor } from "./render/daylight.js";
import { FALLBACK_PROFILE, appliedPixelRatio, isProfileId, settingsOf } from "./render/profiles.js";
import { createAdaptive } from "./render/adaptive.js";
import { onScreen } from "./render/onscreen.js";
import { aimSun, castShadows } from "./render/shadows.js";
import { applyRain } from "./render/weather.js";
import { glowComposer, wantsGlow } from "./render/glow.js";
import { gradeAt, tiltFor } from "./route/profile.js";
import { DEFAULT_PREFERENCES } from "./ui/preferences.js";
import { startAmbience } from "./xr/ambience.js";
import { createSkyLife } from "./render/sky-life.js";
import { seededRandom } from "./city/facade-seed.js";
import { FLAT } from "./city/terrain.js";
import { preloadTrees } from "./xr/trees-load.js";

/**
 * Ouvre la ville dans `box` ; rend `{ lengthM, walk(distanceM), stop() }`. `sound` : volume des sons du lieu, 0 à 100 ;
 * `light` : « reel » (l'heure du téléphone), « jour » ou « nuit » ; `rain` : pluie ; `view` : « moi » (seul, à hauteur d'yeux) ou un personnage vu de derrière : « auto » (selon `sex` : drwil, Ley, ou un chien sans sexe renseigné), « drwil », « ley » ou « chien » ; `quality` : un profil de `profiles.js`.
 */
export async function startWalk(box, itinerary, { sound = 0, light = "reel", rain = false, quality = FALLBACK_PROFILE, view = "moi", sex = "", avatar = null } = {}) {
    const doc = box.ownerDocument, win = doc.defaultView;
    const profile = isProfileId(quality) ? quality : FALLBACK_PROFILE, settings = settingsOf(profile);
    // les calculs déjà faits pour cette ville sont relus de l'appareil (city/memo.js) : la ville ne se recalcule que si elle a changé
    const memo = await openMemo(itinerary);
    const [souq, trees] = await Promise.all([loadCity(itinerary, memo), preloadTrees(skin().loadTrees)]);
    const live = createLiveCity(doc, souq, { only: profile, memo, ...(trees.pack && { trees: trees.pack }), materials: wallMaterialsAt(souq.origin, souq.palette.buildings) });
    const { scene, camera, city } = live;
    live.label.mesh.visible = false; // la mention © OpenStreetMap est déjà écrite dans le cadre (views/run.html), pas sur le chemin
    const ambience = startAmbience({ scene, target: "ecran", fog: true, soundPct: sound, sounds: styleOf(souq.origin).sons, ambiance: styleOf(souq.origin).ambiance, overcast: rain, now: () => clockFor(light, new Date()), window: win });
    live.apply({ ...DEFAULT_PREFERENCES, profile, traffic: true }, ambience.daylight.night);
    // les oiseaux, les pigeons le long du parcours et les avions de la recette de la région (render/sky-life.js)
    const along = (d) => { const at = pointAt(souq.route, d), next = pointAt(souq.route, d + 1), n = Math.hypot(next.x - at.x, next.z - at.z) || 1; return { at, across: { x: (next.z - at.z) / n, z: -(next.x - at.x) / n } }; };
    const skyLife = createSkyLife({ scene, city, fauna: styleOf(souq.origin).faune, place: along, ground: city.userData["heightAt"] ?? FLAT, random: seededRandom(7), night: ambience.daylight.night });
    const renderer = new WebGLRenderer({ antialias: true });
    applySkinRendering(renderer);
    renderer.setPixelRatio(appliedPixelRatio(settings, win.devicePixelRatio));
    if (rain)
        applyRain(scene, settings, ambience.daylight.skyColor);
    if (settings.shadows && !rain && !ambience.daylight.night)
        castShadows(scene, renderer, settings.shadowPx);
    // la nuit, profil Qualité : halo des vitres et des lampes (render/glow.js), modules chargés seulement alors
    const composer = wantsGlow(settings, ambience.daylight.night) ? glowComposer(renderer, scene, camera, await glowPasses()) : null;
    renderer.domElement.className = "citycv";
    // alternative textuelle (RGAA 1.1) : distance, vitesse et carte sont données à côté, en texte
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute("aria-label", document.documentElement.lang === "en" ? "3D street view, moving at the pace of the treadmill" : "Vue de la ville en 3D, à hauteur d'yeux, qui avance au rythme du tapis");
    box.append(renderer.domElement);
    const resize = () => {
        const w = box.clientWidth || 1, h = box.clientHeight || 1;
        renderer.setSize(w, h, false);
        const f = frameFor(w, h);   // champ horizontal constant, horizon abaissé (pc/frame.js)
        camera.fov = f.fov;
        camera.aspect = f.aspect;
        camera.setViewOffset(w, f.fullH, 0, f.offY, w, h);
        composer?.setPixelRatio(renderer.getPixelRatio());
        composer?.setSize(w, h);
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(box);
    resize();
    camera.position.set(0, EYE_HEIGHT_M, 0);
    let look = NO_LOOK, drag = null;
    const glide = createGlide(souq.route), seconds = () => performance.now() / 1000;
    const cv = renderer.domElement;
    cv.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (!drag) return; look = turn(look, e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    cv.ondblclick = () => { look = NO_LOOK; };
    const adaptive = createAdaptive(renderer.getPixelRatio());
    let tilt = 0;   // le regard suit la pente, sans à-coup (route/profile.js)
    // vue de derrière : un personnage au point de marche, qui marche au rythme du tapis ; la caméra tourne autour de lui (pc/gait.js)
    // les personnages se construisent à la demande : seul celui qu'on voit existe
    const made = new Map();
    const walkerOf = (kind) => {
        if (!made.has(kind)) {
            const name = kind === "avatar" ? avatar?.name : NAMES[kind];   // mon avatar : { style, name } (src/avatar.js), le nom seulement s'il en a un
            const w = kind === "chien" ? buildDog() : buildWalker(name ? labelTexture(doc, name) : undefined, kind, kind === "avatar" ? avatar?.style : undefined);
            scene.add(w.root);
            made.set(kind, w);
        }
        return made.get(kind);
    };
    let behind = view !== "moi", kind = characterFor(view, sex), walker = walkerOf(kind), phase = 0, speed = 0, lastD = 0, lastT;
    const show = () => { for (const w of made.values()) w.root.visible = behind && w === walker; };
    // de temps en temps, un coup d'œil sur le côté, et vers les repères qu'on longe (pc/glance.js), sauf si l'on a tourné la vue
    const glance = createGlance();
    const centre = (ring) => ({ x: ring.reduce((a, p) => a + p.x, 0) / ring.length, z: ring.reduce((a, p) => a + p.z, 0) / ring.length });
    const spots = [...(souq.landmarks ?? []).map((l) => l.at), ...souq.buildings.filter((b) => b.landmark !== undefined).map((b) => centre(b.footprint))];
    const walls = souq.buildings.map(footprintOf), inBuilding = (p) => nearBuilding(p, walls, 0);
    const gestures = createGestures();   // il te regarde, te fait signe, t'invite à repartir quand tu t'arrêtes (pc/gesture.js)
    show();
    renderer.setAnimationLoop(() => {
        if (!onScreen(cv))
            return; // autre écran de l'appli : rien à dessiner, le téléphone garde ses forces pour les menus
        // téléphone à la peine : moins de pixels, pour garder une marche fluide
        const ratio = adaptive.frame(seconds());
        if (ratio !== null) {
            renderer.setPixelRatio(ratio);
            resize();
        }
        const { distanceM, angle } = glide.at(seconds());
        tilt += (tiltFor(gradeAt(souq.profile, souq.route.lengthM, distanceM)) - tilt) * 0.03;
        const now = seconds(), dt = Math.min(0.25, now - (lastT ?? now));
        speed = smoothSpeed(speed, distanceM - lastD, dt);
        lastT = now;
        lastD = distanceM;
        const here = pointAt(souq.route, distanceM);
        const aside = glance.at(dt, speed, besideYaw(spots, here, angle), (yaw) => wallInView(inBuilding, here, angle, yaw)), seen = look === NO_LOOK && !drag ? { ...look, yawRad: aside } : look;
        const rig = behind ? followRig(seen.yawRad, rigOf(kind)) : { x: 0, y: EYE_HEIGHT_M, z: 0, pitchRad: 0 };
        if (behind) {
            phase = advance(phase, speed, dt);
            walker.pose(phase, speed, gradeAt(souq.profile, souq.route.lengthM, distanceM), stepGestures(gestures, now, dt, speed), now);
        }
        camera.position.set(rig.x, rig.y, rig.z);
        const q = lookOrientation({ ...seen, pitchRad: seen.pitchRad + tilt + rig.pitchRad });
        camera.quaternion.set(q.x, q.y, q.z, q.w);
        placeOnRoute(city, souq.route, distanceM, angle);
        aimSun(scene, ambience.daylight.sun, angle);
        skyLife.frame(now, distanceM);
        if (composer)
            composer.render();
        else
            renderer.render(scene, camera);
    });
    return {
        lengthM: souq.route.lengthM,
        map: cityMap(souq),
        // la pente (%) à d mètres du départ, et si la ville a un relief : le tapis la suit (src/terrain.js)
        gradeAt: (d) => gradeAt(souq.profile, souq.route.lengthM, d),
        hasRelief: souq.profile !== undefined,
        // d mètres depuis le départ ; kmh : vitesse du tapis (la ville avance à cette allure entre deux paliers de distance)
        // « moi » ou « perso » : change de vue sans recharger la ville
        // `av` : mon avatar retouché pendant la marche, refait tout de suite
        view: (v, s = sex, av = avatar) => {
            if (av !== avatar && made.has("avatar")) { scene.remove(made.get("avatar").root); made.delete("avatar"); }
            avatar = av; behind = v !== "moi"; kind = characterFor(v, s); walker = walkerOf(kind); show();
        },
        walk: (d, kmh) => { glide.target(d, seconds(), kmh === undefined ? undefined : kmh / 3.6); },
        stop: () => {
            renderer.setAnimationLoop(null);
            sizes.disconnect();
            ambience.stop();
            skyLife.dispose();
            cv.remove();
            renderer.dispose();
            renderer.forceContextLoss(); // la mémoire graphique est rendue tout de suite
            for (const w of made.values()) {
                scene.remove(w.root);
                w.root.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
            }
            live.dispose();
        },
    };
}
/** Les passes du halo, chargées à la demande : les autres profils n'en paient pas le poids. */
async function glowPasses() {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
        import("three/addons/postprocessing/EffectComposer.js"), import("three/addons/postprocessing/RenderPass.js"),
        import("three/addons/postprocessing/UnrealBloomPass.js"), import("three/addons/postprocessing/OutputPass.js"),
    ]);
    return { EffectComposer, RenderPass, UnrealBloomPass, OutputPass };
}
