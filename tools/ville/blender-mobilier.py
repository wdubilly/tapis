# Extrait des modèles de mobilier en triangles colorés pour la ville (Y vers le haut, base à y = 0), couleur par face lue dans la
# texture de base (ou la couleur du matériau). Lancer avec Blender, scripts des fichiers désactivés :
#   blender --factory-startup --disable-autoexec -b --python tools/ville/blender-mobilier.py -- <recette.json> <sortie.json>
# La recette : { "<type>": { "file": "<.blend ou .glb>", "objects": ["<nom>", …] (pour un .blend), "height": <m> (facultatif),
#   "centre": "boite" (défaut, centre de la boîte en x/z) ou "origine" (le pied du mât reste à l'origine), "turn": <degrés>,
#   "only": "vert" (facultatif : ne garder que les faces vertes, les buissons d'une jardinière par exemple) } }.
import bpy, sys, json, bmesh, math
recipe_path, out = sys.argv[sys.argv.index("--") + 1:][:2]
recipe = json.load(open(recipe_path))
cache = {}
def pixels(img):
    if img.name not in cache:
        cache[img.name] = (img.size[0], img.size[1], img.pixels[:])
    return cache[img.name]
def base_of(mat):
    """L'image (ou la couleur) branchée sur la couleur de base du matériau."""
    if mat is None or not mat.use_nodes:
        return None, (0.5, 0.5, 0.5)
    for n in mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            socket = n.inputs["Base Color"]
            if socket.is_linked and socket.links[0].from_node.type == "TEX_IMAGE":
                return socket.links[0].from_node.image, None
            return None, tuple(socket.default_value[:3])
    for n in mat.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image:
            return n.image, None
    return None, (0.5, 0.5, 0.5)
def sample(img, u, v):
    w, h, px = pixels(img)
    i = (int((v % 1.0) * (h - 1)) * w + int((u % 1.0) * (w - 1))) * 4
    return px[i:i + 3]
def load(spec):
    # Les packs nomment tous leur palette « colormap » : la mémoire des textures ne vaut que pour un fichier.
    cache.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if spec["file"].endswith(".glb"):
        bpy.ops.import_scene.gltf(filepath=spec["file"])
        return [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.wm.open_mainfile(filepath=spec["file"], load_ui=False, use_scripts=False)
    return [bpy.data.objects[n] for n in spec["objects"]]
result = {}
for key, spec in recipe.items():
    objects = load(spec)
    deps = bpy.context.evaluated_depsgraph_get()
    origin = objects[0].matrix_world.translation.copy() if spec.get("centre") == "origine" else None
    tris = []
    for o in objects:
        e = o.evaluated_get(deps)
        me = e.to_mesh()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:])
        uv = bm.loops.layers.uv.active
        for f in bm.faces:
            img, flat = base_of(o.material_slots[f.material_index].material if o.material_slots else None)
            if img is not None and uv is not None:
                us = [l[uv].uv for l in f.loops]
                c = sample(img, sum(p.x for p in us) / 3, sum(p.y for p in us) / 3)
            else:
                c = flat
            if spec.get("only") == "vert" and not (c[1] > c[0] * 1.1 and c[1] > c[2] * 0.9):
                continue
            pts = [o.matrix_world @ l.vert.co for l in f.loops]
            tris.append(([(p.x, p.z, -p.y) for p in pts], c))
        bm.free(); e.to_mesh_clear()
    allp = [p for t, _ in tris for p in t]
    lo = [min(p[i] for p in allp) for i in range(3)]; hi = [max(p[i] for p in allp) for i in range(3)]
    if origin is None:
        cx, cz = (lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2
    else:
        cx, cz = origin.x, -origin.y
    k = spec.get("height", hi[1] - lo[1]) / (hi[1] - lo[1])
    a = math.radians(spec.get("turn", 0)); ca, sa = math.cos(a), math.sin(a)
    pos, col = [], []
    for t, c in tris:
        for p in t:
            x, z = (p[0] - cx) * k, (p[2] - cz) * k
            pos += [round(x * ca + z * sa, 3), round((p[1] - lo[1]) * k, 3), round(-x * sa + z * ca, 3)]
            col += [round(v, 3) for v in c]
    result[key] = {"positions": pos, "colors": col}
    print("OUT", key, len(pos) // 9, "triangles, hauteur", round((hi[1] - lo[1]) * k, 2))
json.dump(result, open(out, "w"), separators=(",", ":"))
