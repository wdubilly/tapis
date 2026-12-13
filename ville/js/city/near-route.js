/** Distance d'un point au sommet du parcours le plus proche, en mètres. */
export const distanceToRoute = (at, route) => Math.min(...route.points.map((p) => Math.hypot(p.x - at.x, p.z - at.z)));
/** Les `max` éléments les plus proches du parcours, `anchor` donnant le point qui représente chacun. */
export function closest(items, route, max, anchor) {
    return items
        .map((item) => ({ item, d: distanceToRoute(anchor(item), route) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, max)
        .map((e) => e.item);
}
/** Largeur laissée libre de part et d'autre du chemin suivi : on ne traverse ni un banc, ni une poubelle, ni un tronc. */
export const PATH_CLEAR_M = 0.8;
/** Le point le plus proche du parcours, sur ses segments, et sa distance. */
export function nearestOnRoute(at, route) {
    let best = { x: route.points[0].x, z: route.points[0].z, d: Infinity };
    for (let i = 1; i < route.points.length; i += 1) {
        const [a, b] = [route.points[i - 1], route.points[i]];
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        // Un segment de longueur nulle (point répété) n'a pas de direction : ses voisins le couvrent.
        if (dx === 0 && dz === 0)
            continue;
        const t = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / (dx * dx + dz * dz)));
        const q = { x: a.x + dx * t, z: a.z + dz * t };
        const d = Math.hypot(q.x - at.x, q.z - at.z);
        if (d < best.d)
            best = { ...q, d, ux: dx, uz: dz };
    }
    return best;
}
/** L'objet écarté du chemin s'il le gêne : poussé en travers, jusqu'à PATH_CLEAR_M de l'axe, du côté où il était. */
export function clearOfRoute(prop, route) {
    const q = nearestOnRoute(prop.at, route);
    if (q.d >= PATH_CLEAR_M)
        return prop;
    const len = Math.hypot(q.ux, q.uz);
    // La droite de la marche est (-uz, ux) ; un objet pile sur l'axe part à droite.
    const side = Math.sign((prop.at.x - q.x) * -q.uz + (prop.at.z - q.z) * q.ux) || 1;
    return { ...prop, at: { x: q.x + (-q.uz / len) * side * PATH_CLEAR_M, z: q.z + (q.ux / len) * side * PATH_CLEAR_M } };
}
