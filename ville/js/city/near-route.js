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
