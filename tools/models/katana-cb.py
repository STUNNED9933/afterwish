# (1.74.26) Clint Bellanger's CC0 katana (opengameart.org/content/katana) to the game's w_katana_cb.glb and w_saya_cb.glb.
# Run with Blender's Python module (pip install bpy), scripts in the .blend kept off: python3 -I tools/models/katana-cb.py katana.blend outdir
# then: npx @gltf-transform/cli@4 optimize <out>/katana_cb.glb assets/models/w_katana_cb.glb --compress meshopt (and the saya)
import sys, json
sys.path.insert(0, __import__('os').environ.get('BPY_PATH', '/tmp/work/bpyenv'))
import bpy
from mathutils import Vector, Matrix
src, out_dir = sys.argv[1], sys.argv[2]
bpy.ops.wm.open_mainfile(filepath=src, load_ui=False, use_scripts=False)
K, S, G = bpy.data.objects['Katana'], bpy.data.objects['Sheath'], bpy.data.objects['GuardRound']
for name in [o.name for o in bpy.data.objects if o not in (K, S, G)]:
    bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
# the sheath was set 2 m aside for show (and turned to match the blade's curve): back round the blade
S.location.y -= 2.0
# the round tsuba between the grip and the habaki
G.location = Vector((-2.93, -0.15, 0.0))
bpy.context.view_layer.update()
# materials: plain PBR
def pbr(name, col, metal, rough):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*col, 1.0); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    nt.links.new(b.outputs['BSDF'], o.inputs['Surface'])
    return m
blade = pbr('Blade', (0.86, 0.89, 0.94), 0.35, 0.26)
gold = pbr('Gold', (0.90, 0.70, 0.32), 0.6, 0.34)
tsuka = pbr('Tsuka', (0.07, 0.075, 0.12), 0.0, 0.7)
saya = pbr('Saya', (0.05, 0.06, 0.13), 0.05, 0.2)
iron = pbr('Tsuba', (0.16, 0.15, 0.15), 0.5, 0.45)
def remap(o, table):
    for i, m in enumerate(o.data.materials):
        o.data.materials[i] = table.get(m.name, m)
remap(K, {'Metal_SilverShiny': blade, 'Metal_GoldDull': gold, 'LaquerWood': tsuka})
remap(S, {'Metal_GoldDull': gold, 'LaquerWood': saya})
remap(G, {'Metal_Black': iron})
for o in (K, S, G):
    for p in o.data.polygons: p.use_smooth = True
# one frame for both: the katana one unit long, centred on its length
pts = [K.matrix_world @ v.co for v in K.data.vertices]
x0, x1 = min(p.x for p in pts), max(p.x for p in pts)
s = 1.0 / (x1 - x0); cx = (x0 + x1) / 2
T = Matrix.Scale(s, 4) @ Matrix.Translation((-cx, 0, 0))
for o in (K, S, G):
    o.matrix_world = T @ o.matrix_world
bpy.context.view_layer.update()
def end(pts, at, k=0.02):
    near = [p for p in pts if abs(p.x - at) < k]
    return Vector((at, sum(p.y for p in near) / len(near), sum(p.z for p in near) / len(near)))
pts = [K.matrix_world @ v.co for v in K.data.vertices]
xs = [p.x for p in pts]
tip, butt = end(pts, max(xs)), end(pts, min(xs))
# glTF is y-up: blender (x, y, z) -> (x, z, -y)
g = lambda v: [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]
info = {'tip': g(tip), 'butt': g(butt), 'side': [0, 0, 1], 'scale': s}
def export(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
export([K, G], out_dir + '/katana_cb.glb')
export([S], out_dir + '/saya_cb.glb')
print('INFO', json.dumps(info))
