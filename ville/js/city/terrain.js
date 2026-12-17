// Le relief de la ville (gen-16) : une grille de hauteurs calculée par le générateur (tools/ville/terrain-grid.ts) et rangée dans le
// tracé (`properties.terrain`), en décimètres au-dessus du départ. Le sol, les bâtiments, les arbres et la marche s'y posent.
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
/** La hauteur en (x, z), lue entre les quatre nœuds voisins de la grille ; hors de la grille, celle du bord le plus proche. */
export function heightSampler(grid, heights) {
    const { x0, z0, stepM, cols, rows } = grid;
    return (x, z) => {
        const fx = clamp((x - x0) / stepM, 0, cols - 1), fz = clamp((z - z0) / stepM, 0, rows - 1);
        const i = Math.min(Math.floor(fx), cols - 2), j = Math.min(Math.floor(fz), rows - 2);
        const [u, v] = [fx - i, fz - j], at = (a, b) => heights[(j + b) * cols + i + a];
        return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
    };
}
/** Une ville sans relief : tout est à plat. */
export const FLAT = () => 0;
/** La hauteur du sol (m) en tout point du repère de la ville. */
export function heightAtOf(terrain) {
    return terrain === undefined ? FLAT : heightSampler(terrain, terrain.h.map((d) => d / 10));
}
/** Les shaders qui lisent la hauteur au-dessus du sol retranchent la montée de chaque sommet (attribut `ground` de drape.js ;
 *  0 sur une géométrie sans relief). Plusieurs retouches d'un même shader la déclarent : une seule fois. */
export const GROUND_DECL = "#ifndef GROUND_DECL\n#define GROUND_DECL\nattribute float ground;\n#endif\n";
