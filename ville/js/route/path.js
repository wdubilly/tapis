/** Demi-fenêtre qui lisse la direction : le monde tourne autour de l'utilisateur, jamais d'un coup sec. */
export const HEADING_WINDOW_M = 8;
export function createPath(points, loop = true) {
    if (points.length < 2)
        throw new Error("Un parcours demande au moins deux points.");
    const cumulativeM = [0];
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        cumulativeM.push(cumulativeM[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
    }
    const lengthM = cumulativeM[cumulativeM.length - 1];
    if (lengthM === 0)
        throw new Error("Un parcours demande des points distincts.");
    return { points, cumulativeM, lengthM, loop };
}
/** Position après `distanceM` de marche ; la boucle reprend au départ, un aller simple reste à ses extrémités. */
export function pointAt(path, distanceM) {
    if (!path.loop && distanceM >= path.lengthM)
        return path.points[path.points.length - 1];
    const d = path.loop ? ((distanceM % path.lengthM) + path.lengthM) % path.lengthM : Math.max(0, distanceM);
    // Premier point plus loin que d (recherche dichotomique : les trajets enchaînés des figurants sont longs) ; le segment
    // qui le précède est de longueur non nulle.
    let [lo, hi] = [0, path.cumulativeM.length - 1];
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (path.cumulativeM[mid] > d)
            hi = mid;
        else
            lo = mid + 1;
    }
    const next = lo;
    const a = path.points[next - 1];
    const b = path.points[next];
    const start = path.cumulativeM[next - 1];
    const t = (d - start) / (path.cumulativeM[next] - start);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
/** Direction de marche (vecteur unitaire), lissée sur une fenêtre de part et d'autre. */
export function headingAt(path, distanceM) {
    const before = pointAt(path, distanceM - HEADING_WINDOW_M);
    const after = pointAt(path, distanceM + HEADING_WINDOW_M);
    const length = Math.hypot(after.x - before.x, after.z - before.z);
    // Demi-tour exact (aller-retour) : pas de direction, on garde le nord.
    if (length === 0)
        return { x: 0, z: -1 };
    return { x: (after.x - before.x) / length, z: (after.z - before.z) / length };
}
/** Un tronçon droit qui part de `at` dans la direction `heading` : `placeOnRoute` y pose la ville, à la distance 0, hors du tracé d'origine. */
export function lookingAt(at, heading) {
    return createPath([at, { x: at.x + heading.x * 2 * HEADING_WINDOW_M, z: at.z + heading.z * 2 * HEADING_WINDOW_M }], false);
}
