// L'aperçu de mon avatar (Réglages › Ville en 3D) : le personnage seul, qui marche sur place et tourne lentement, dans un petit canevas.
// Il ne dessine que quand on le voit : arrêté (stop) en quittant la page, il rend aussitôt la mémoire graphique.
import { AmbientLight, CircleGeometry, Color, DirectionalLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { labelTexture } from "./label.js";
import { buildWalker } from "./walker.js";
/** Un tour complet en tant de secondes ; le pas d'une marche tranquille (m/s). */
export const TURN_S = 9, PACE_MS = 1.3;
/** Le moteur de rendu ; remplacé dans les tests (pas de WebGL hors navigateur). */
export const PREVIEW = { make: (canvas) => new WebGLRenderer({ canvas, antialias: true, alpha: true }) };
/** L'aperçu dans `canvas`, pour la silhouette `style` et le nom `name` ; `set` le refait, `stop` l'arrête. */
export function avatarPreview(canvas, style, name) {
    const renderer = PREVIEW.make(canvas), doc = canvas.ownerDocument;
    renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1));
    const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.set(0, 1.25, 3.6);
    camera.lookAt(0, 0.95, 0);
    const sun = new DirectionalLight(0xffffff, 2.2);
    sun.position.set(2, 4, 3);
    scene.add(new AmbientLight(0xffffff, 1.1), sun);
    const ground = new Mesh(new CircleGeometry(0.7, 40).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: new Color(0x000000), transparent: true, opacity: 0.12 }));
    scene.add(ground);
    let walker = null;
    const dispose = () => walker?.root.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    const make = (st, nm) => {
        if (walker) { scene.remove(walker.root); dispose(); }
        walker = buildWalker(nm ? labelTexture(doc, nm) : undefined, "drwil", st);
        scene.add(walker.root);
    };
    make(style, name);
    const t0 = performance.now();
    renderer.setAnimationLoop((now) => {
        const s = (now - t0) / 1000, w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
        if (canvas.width !== Math.round(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        walker.root.rotation.y = (s / TURN_S) * Math.PI * 2;
        walker.pose((s * 0.9) % 1, PACE_MS, 0);   // un peu moins d'un pas double par seconde
        renderer.render(scene, camera);
    });
    return {
        set: make,
        stop: () => { renderer.setAnimationLoop(null); dispose(); renderer.dispose(); renderer.forceContextLoss(); },
    };
}
