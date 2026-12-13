import { Mesh, Line } from "three";
import { PROFILES, sceneOptionsOf } from "../render/profiles.js";
import { createSouqScene } from "./souq.js";
/**
 * Prépare les variantes avant la marche : changer un profil ne fabrique aucune géométrie et conserve la ville et son parcours.
 * `options.only` (téléphone) : un seul profil est construit, trois fois moins de mémoire et d'attente.
 */
export function createLiveCity(doc, souq, options = {}) {
    const variants = PROFILES.filter((p) => options.only === undefined || p.id === options.only).map((profile) => ({
        profile,
        view: createSouqScene(doc, souq, { ...options, ...sceneOptionsOf(profile.settings), traffic: true, liveLamps: true }),
    }));
    const main = variants[0].view;
    main.city.clear();
    for (const { view } of variants)
        main.city.add(view.osm);
    return {
        ...main,
        trafficReady: Promise.all(variants.map(({ view }) => view.trafficReady)).then(() => undefined),
        apply: (prefs, night) => {
            for (const { profile, view } of variants) {
                view.osm.visible = profile.id === prefs.profile;
                for (const [name, on] of [["arbres", prefs.trees], ["lampadaires", prefs.lamps], ["lanternes", prefs.lamps && night], ["figurants", prefs.traffic]]) {
                    const group = view.osm.getObjectByName(name);
                    if (group)
                        group.visible = on;
                }
            }
        },
        dispose: () => {
            const geometries = new Set();
            const materials = new Set();
            for (const { view } of variants)
                view.world.traverse((object) => {
                    if (!(object instanceof Mesh) && !(object instanceof Line))
                        return;
                    geometries.add(object.geometry);
                    const mat = object.material;
                    const list = Array.isArray(mat) ? mat : [mat];
                    for (const material of list)
                        materials.add(material);
                });
            for (const geometry of geometries)
                geometry.dispose();
            for (const material of materials)
                material.dispose();
        },
    };
}
