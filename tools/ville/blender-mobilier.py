# Extrait des modèles en triangles (Y vers le haut, base à y = 0, centrés en x/z), couleur par face lue dans la texture de base.
# Lancer avec Blender, scripts du fichier désactivés : blender --factory-startup --disable-autoexec -b <fichier.blend> --python tools/ville/blender-mobilier.py -- ville/assets/mobilier-loafbrr.json
import bpy, sys, json, bmesh
out = sys.argv[sys.argv.index("--")+1]
WANT = {"bench": ["Bench"], "bin": ["TrashCan", "TrashCanLid"]}
cache = {}
def pixels(img):
    if img.name not in cache:
        cache[img.name] = (img.size[0], img.size[1], img.pixels[:])
    return cache[img.name]
def base_image(mat):
    for n in mat.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and "Base" in n.image.name:
            return n.image
def sample(img, u, v):
    w, h, px = pixels(img)
    x = int((u % 1.0) * (w - 1)); y = int((v % 1.0) * (h - 1))
    i = (y * w + x) * 4
    return px[i:i+3]
deps = bpy.context.evaluated_depsgraph_get()
result = {}
for key, names in WANT.items():
    root = bpy.data.objects[names[0]]
    origin = root.matrix_world.translation.copy()
    tris = []
    for name in names:
        o = bpy.data.objects[name].evaluated_get(deps)
        me = o.to_mesh()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:])
        uv = bm.loops.layers.uv.active
        for f in bm.faces:
            mat = o.material_slots[f.material_index].material
            img = base_image(mat)
            us = [l[uv].uv for l in f.loops]
            c = sample(img, sum(p.x for p in us)/3, sum(p.y for p in us)/3) if img else (0.5, 0.5, 0.5)
            pts = [o.matrix_world @ l.vert.co - origin for l in f.loops]
            tris.append(([(p.x, p.z, -p.y) for p in pts], c))
        bm.free(); o.to_mesh_clear()
    ys = [p[1] for t, _ in tris for p in t]; xs = [p[0] for t, _ in tris for p in t]; zs = [p[2] for t, _ in tris for p in t]
    dx, dz, dy = (max(xs)+min(xs))/2, (max(zs)+min(zs))/2, min(ys)
    pos, col = [], []
    for t, c in tris:
        for p in t:
            pos += [round(p[0]-dx, 3), round(p[1]-dy, 3), round(p[2]-dz, 3)]
            col += [round(c[0], 3), round(c[1], 3), round(c[2], 3)]
    result[key] = {"positions": pos, "colors": col}
    print("OUT", key, len(pos)//9, "triangles", "taille", round(max(xs)-min(xs),2), round(max(ys)-min(ys),2), round(max(zs)-min(zs),2))
json.dump(result, open(out, "w"), separators=(",", ":"))
