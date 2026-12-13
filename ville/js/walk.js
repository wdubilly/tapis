// Promenade en ville 3D dans Treadtrek : la ville choisie, vue à hauteur d'yeux dans le cadre de la séance (#citybox), avancée de
// la distance marchée sur le tapis. Glisser le doigt (ou la souris) tourne le regard ; un double appui le remet droit devant.
// Dessin seulement (WebGL, boucle d'images) : hors couverture, comme décidé à l'import ; les règles appelées sont testées.
import { WebGLRenderer } from "three";
import { loadCity } from "./city/cities.js";
import { createLiveCity } from "./city/live-city.js";
import { localMaterialsFor } from "./city/material-library.js";
import { textureLoader } from "./city/material-ktx2.js";
import { placeOnRoute } from "./city/souq.js";
import { loadBundledTreePack } from "./city/tree-assets.js";
import { EYE_HEIGHT_M, NO_LOOK, lookOrientation, turn } from "./pc/look.js";
import { appliedPixelRatio, settingsOf } from "./render/profiles.js";
import { DEFAULT_PREFERENCES } from "./ui/preferences.js";
import { startAmbience } from "./xr/ambience.js";
import { preloadTrees } from "./xr/trees-load.js";

/** Ouvre la ville dans `box` ; rend `{ lengthM, walk(distanceM), stop() }`. */
export async function startWalk(box, itinerary) {
    const doc = box.ownerDocument, win = doc.defaultView;
    const [souq, trees] = await Promise.all([loadCity(itinerary), preloadTrees(loadBundledTreePack)]);
    const live = createLiveCity(doc, souq, { ...(trees.pack && { trees: trees.pack }), materials: await localMaterialsFor(itinerary, textureLoader(doc)) });
    const { scene, camera, city } = live;
    live.label.mesh.visible = false; // la mention © OpenStreetMap est déjà écrite dans le cadre (views/run.html), pas sur le chemin
    const ambience = startAmbience({ scene, target: "ecran", fog: true, soundPct: 0, now: () => new Date(), window: win });
    live.apply({ ...DEFAULT_PREFERENCES, traffic: true }, ambience.daylight.night);
    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(appliedPixelRatio(settingsOf(DEFAULT_PREFERENCES.profile), win.devicePixelRatio));
    renderer.domElement.className = "citycv";
    box.append(renderer.domElement);
    const resize = () => {
        const w = box.clientWidth || 1, h = box.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(box);
    resize();
    camera.position.set(0, EYE_HEIGHT_M, 0);
    let look = NO_LOOK, drag = null, distanceM = 0;
    const cv = renderer.domElement;
    cv.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (!drag) return; look = turn(look, e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    cv.ondblclick = () => { look = NO_LOOK; };
    renderer.setAnimationLoop(() => {
        const q = lookOrientation(look);
        camera.quaternion.set(q.x, q.y, q.z, q.w);
        placeOnRoute(city, souq.route, distanceM);
        renderer.render(scene, camera);
    });
    return {
        lengthM: souq.route.lengthM,
        walk: (d) => { distanceM = d; },
        stop: () => {
            renderer.setAnimationLoop(null);
            sizes.disconnect();
            ambience.stop();
            cv.remove();
            renderer.dispose();
            live.dispose();
        },
    };
}
